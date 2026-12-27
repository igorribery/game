// Tela Heróis: a lista, um herói por vez com as 8 peças, as habilidades e as peças guardadas da vocação dele.
import { xpShare } from "../../../shared/balance.js";
import { CLASS_IDS, CLASSES, MAX_TEAM, placeName, type ClassId, type Kind, type Place, type Tier } from "../../../shared/catalog.js";
import { huntById } from "../../../shared/dungeons.js";
import { isInDungeon } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { abilityList, useAbility } from "./abilities.js";
import { arrivalNote, canCall, classRow, heroIn } from "./classes.js";
import { paintParts } from "./dom.js";
import { equipBest, equipPiece, takeOff } from "./gear.js";
import { absentNumbers, callButton, dollBody, dollColumn, heroNumbers, heroXp, pickedPiece, teamButtons, type Picked } from "./hero-sheet.js";
import { reachIn } from "./hunts.js";
import { statSheet } from "./piece-info.js";
import { placeIn, placesOf, stacksOf } from "./pieces.js";
import { stackKey, stackSlot } from "./slots.js";
import type { Store } from "./store.js";
import { askSwap } from "./swap.js";
import { say, screenTitle, send, TITLE, toggle, type After, type Tab } from "./ui.js";

/** Último herói visto. Nulo: o primeiro do time. */
let seen: ClassId | null = null;
const WEAPON: Picked = { place: "weapon" };
let picked: Picked = WEAPON;
/** Aba da grade. Nulo: todas. */
let tab: Place | null = null;

export function lookAt(cls: ClassId): void {
  if (seen === cls) return;
  seen = cls;
  picked = WEAPON;
  tab = null;
}
/** Outra conta começa do primeiro herói do time dela. */
export function forgetHeroes(): void {
  seen = tab = null;
  picked = WEAPON;
}

const FRAME = `<section class="box roster"><header>${screenTitle("Heróis")}<small data-part="size"></small></header><div class="list" role="group" aria-label="Escolher herói" data-part="list"></div><footer data-part="reach"></footer></section>
  <section class="box hero"><header data-part="name"></header><div class="in"><div data-part="xp"></div>
    <div class="doll"><div class="col left" data-part="left"></div><div class="body" data-part="body"></div><div class="col right" data-part="right"></div></div>
    <div class="nums" data-part="nums"></div><div class="piece" data-part="piece"></div><div class="row" data-part="team"></div></div></section>
  <section class="box powers"><header><h2>Habilidades</h2><small class="mut">1 passiva, e leva 2 das 4</small></header><div class="in" data-part="abilities"></div></section>
  <section class="box sums"><header><h2>Atributos</h2><small class="mut">agora / máximo</small></header><div class="in"><ul class="stats" tabindex="0" aria-label="Soma dos atributos, com o teto de cada um" data-part="stats"></ul></div></section>
  <section class="box bagbox"><header data-part="bag-head"></header><div class="in"><div class="tabs" role="group" aria-label="Tipo de peça" data-part="tabs"></div><div class="fill" data-part="grid"></div></div></section>`;

function listRow(view: GameView, cls: ClassId, current: boolean): string {
  const hero = heroIn(view, cls);
  if (hero) return classRow(cls, { action: "hero", current, note: `Nível ${hero.level}`, tag: view.team.includes(cls) ? '<span class="tag on">Time</span>' : "" });
  if (canCall(view)) return classRow(cls, { action: "hero", current, tag: '<span class="tag call">Chamar</span>' });
  return classRow(cls, { action: "hero", current, note: arrivalNote(view), look: "absent" });
}

/** Valem para o time e a masmorra de agora. */
function reachNote(view: GameView): string {
  const best = reachIn(view, huntById(view.hunt.id));
  return `<span>${best ? `Vence até o andar <b>${best}</b>` : "Ainda não vence aqui"}</span><span>Cada um recebe <b>${Math.round(xpShare(view.team.length) * 100)}%</b> da XP</span>`;
}

function pieceGrid(view: GameView, cls: ClassId): string {
  const stacks = stacksOf(view.bag, { cls, place: tab });
  if (!stacks.length) return `<p class="mut">${tab ? "Nenhuma peça deste tipo." : "Nenhuma peça guardada. Faça na Forja ou cace nas masmorras."}</p>`;
  const isPicked = (kind: Kind, tier: Tier): boolean => "kind" in picked && picked.kind === kind && picked.tier === tier;
  return `<div class="grid" data-scroll="pieces-${cls}-${tab}">${stacks.map(({ kind, tier, owned }) => stackSlot(kind, tier, owned, isPicked(kind, tier), "pick")).join("")}</div>`;
}

const tabRow = (cls: ClassId): string => [null, ...placesOf(cls)].map((place) =>
  toggle(tab === place, place ? placeName(cls, place) : "Todas", `tab-${place}`, "tab", `data-place="${place ?? ""}"`)).join("");

function partsFor(view: GameView, cls: ClassId): Record<string, string> {
  const hero = heroIn(view, cls);
  const { name } = CLASSES[cls];
  const kinds = stacksOf(view.bag, { cls, place: null }).length;
  return {
    size: `<b>${view.team.length} de ${MAX_TEAM}</b> no time`,
    list: CLASS_IDS.map((id) => listRow(view, id, id === cls)).join(""),
    reach: reachNote(view),
    name: `<h2>${name}</h2>${hero ? `<span>Nível <b>${hero.level}</b></span>` : ""}`,
    xp: hero ? heroXp(hero) : "",
    left: hero ? dollColumn(hero, "left", picked) : "",
    right: hero ? dollColumn(hero, "right", picked) : "",
    body: dollBody(cls, hero !== undefined),
    nums: hero ? heroNumbers(hero, view) : absentNumbers(cls),
    piece: pickedPiece(view, hero, picked),
    team: hero ? teamButtons(view, hero) : callButton(view, cls),
    abilities: abilityList(cls, hero, isInDungeon(view, cls)),
    stats: (hero && statSheet(hero)) || '<li class="mut">Nenhuma peça com atributos.</li>',
    "bag-head": `<h2>Peças de ${name}</h2><small class="mut">${kinds} ${kinds === 1 ? "tipo" : "tipos"}</small>`,
    tabs: tabRow(cls),
    grid: pieceGrid(view, cls),
  };
}

async function changeTeam(store: Store, cls: ClassId): Promise<void> {
  const view = store.view!;
  const { team } = view;
  let next: ClassId[];
  if (team.includes(cls)) next = team.filter((one) => one !== cls);
  else if (team.length < MAX_TEAM) next = [...team, cls];
  else {
    const out = await askSwap(view, cls);
    if (!out) return;
    next = team.map((one) => (one === out ? cls : one));
  }
  if (await send(store, "/team", { team: next })) say("");
}

async function unlock(store: Store, cls: ClassId): Promise<void> {
  if (await send(store, "/unlock", { cls })) say(`${CLASSES[cls].name} chegou e está treinando. Use Levar para entrar no time.`, "good");
}

const PIECE_BOX = '[data-part="piece"]';
const PICKED: After = { focus: ["[data-main]"], reveal: PIECE_BOX };
const toGrid = (key = ""): After => ({ focus: [...(key ? [`[data-key="${key}"]`] : []), ".bagbox .grid .slot", '[data-key="tab-null"]'] });

async function handlePiece(action: string, data: DOMStringMap, store: Store): Promise<void | After> {
  if (action === "worn") {
    picked = { place: data.place as Place };
    return PICKED;
  }
  if (action === "pick") {
    picked = { kind: Number(data.kind), tier: Number(data.tier) as Tier };
    return PICKED;
  }
  if (action === "equip") {
    if (!(await equipPiece(store, data))) return;
    const kind = Number(data.kind);
    picked = { place: placeIn(kind) };
    return toGrid(stackKey("pick", kind, Number(data.tier) as Tier));
  }
  if (await takeOff(store, data)) return toGrid();
}

export const heroesTab: Tab = {
  layout: "heroes",
  render(root, store) {
    const view = store.view!;
    // A pilha escolhida acabou: volta para a peça vestida no mesmo lugar.
    if ("kind" in picked && !view.bag[picked.kind][picked.tier]) picked = { place: placeIn(picked.kind) };
    paintParts(root, FRAME, partsFor(view, seen ?? view.team[0]));
  },
  async handle(action, data, store) {
    if (["worn", "pick", "equip", "takeoff"].includes(action)) return handlePiece(action, data, store);
    const cls = data.cls as ClassId;
    if (action === "hero") lookAt(cls);
    else if (action === "tab") tab = (data.place || null) as Place | null;
    else if (action === "see") {
      tab = data.place as Place;
      return { ...toGrid(), reveal: ".bagbox" };
    } else if (action === "team") await changeTeam(store, cls);
    else if (action === "unlock") await unlock(store, cls);
    else if (action === "ability") await useAbility(store, data);
    else if (action === "best") await equipBest(store);
  },
};
