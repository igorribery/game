// Aba Chefes: os 8 chefes em cartões e a ficha do escolhido, com a dificuldade, os elementos e o que ele paga.
import { bossFoe, BOSSES, BOSS_IDS, DIFFICULTIES, DIFFICULTY_IDS, ELEMENT_BOSSES, FIRST_WANDS, LORD, oddsOf, paysInFull, prizeOf, type BossId, type Difficulty } from "../../../shared/bosses.js";
import { ELEMENTS, TIERS, type Element } from "../../../shared/catalog.js";
import { countsForBosses, HUNTS, MONSTERS, type HuntId } from "../../../shared/dungeons.js";
import { MATERIALS } from "../../../shared/materials.js";
import { bestLevel } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { firstWand } from "./boss-chest.js";
import { elementBlock } from "./creatures.js";
import { paintParts } from "./dom.js";
import { spotRow } from "./elixir-info.js";
import { backdrop, miniBackdrop } from "./foes.js";
import { odds, whole } from "./format.js";
import { openGate } from "./gate.js";
import { art, figure, gemIcon } from "./icons.js";
import { goTo } from "./nav.js";
import { bar, elementIcon, materialIcon, screenTitle, send, toggle, type Tab, tags, button } from "./ui.js";

let viewed: BossId = BOSS_IDS[0];
let difficulty: Difficulty = "easy";
/** Deixa a aba no chefe e na dificuldade de uma luta. */
export function showChief(id: BossId, level: Difficulty): void {
  viewed = id;
  difficulty = level;
}

/** O que há e o que pede: abates do elemento, ou vitórias sobre os 7 para o Lord. */
function progress(view: GameView, id: BossId): { have: number; need: number; ready: boolean; text: string } {
  if (id === LORD) {
    const calls = view.lordCalls[difficulty] ?? 0, beaten = view.beaten[difficulty]?.length ?? 0;
    const have = calls ? ELEMENT_BOSSES.length : beaten;
    return { have, need: ELEMENT_BOSSES.length, ready: calls > 0, text: calls ? `${whole(calls)} ${calls === 1 ? "invocação" : "invocações"}` : `${beaten} de ${ELEMENT_BOSSES.length} chefes` };
  }
  const have = view.souls[BOSSES[id].element] ?? 0, { cost } = DIFFICULTIES[difficulty];
  return { have, need: cost, ready: have >= cost, text: `${whole(have)} de ${whole(cost)} abates` };
}

const meter = ({ have, need, text }: ReturnType<typeof progress>): string => `<span class="meter">${bar(have / need, "--skill")}<small>${text}</small></span>`;

/** O Celestial é a última raridade, e só o baú do Lord no Inferno o solta. */
const CELESTIAL = TIERS.length - 1;
const share = (weights: readonly number[], tier: number): number => (weights[tier] ?? 0) / weights.reduce((sum, weight) => sum + weight, 0);

/** No Lord, as carinhas já contam as vitórias: a barra do topo só aparece quando há invocação guardada. */
const bannerMeter = (view: GameView): string => (viewed === LORD && !view.lordCalls[difficulty] ? "" : meter(progress(view, viewed)));

function card(view: GameView, id: BossId): string {
  const state = progress(view, id), on = id === viewed;
  const elements = id === LORD ? (["fisico"] as Element[]) : [BOSSES[id].element];
  return `<button class="card${state.ready ? " ready" : ""}${id === LORD ? " lord" : ""}" data-key="boss-${id}" data-do="view" data-id="${id}" aria-pressed="${on}" aria-label="${MONSTERS[id]}, ${state.text}" style="${miniBackdrop(BOSSES[id].arena)}">
    ${figure(id, null, on ? "idle" : "still")}<span class="what"><b>${MONSTERS[id]}</b><span>${elements.map(elementIcon).join(" ")}</span>${meter(state)}</span></button>`;
}

const loot = (icon: string, name: string, amount: string, more = ""): string => `<li${more}>${icon}<b>${name}</b><small>${amount}</small></li>`;
/** O baú abre a janelinha com as chances; o texto embaixo é a raridade de destaque da dificuldade. */
function prizes(view: GameView, id: BossId): string {
  const wand = firstWand(view.firstWins, id, difficulty);
  const { essence, hearts } = prizeOf(id, difficulty);
  const weights = oddsOf(id, difficulty), { star } = DIFFICULTIES[difficulty];
  const tier = share(weights, CELESTIAL) ? CELESTIAL : star;
  const chest = `<li class="chest-loot${tier === CELESTIAL ? " celestial" : ""}" data-chest="${id}:${difficulty}" tabindex="0">${art("chest")}<b>1 peça</b><small>${TIERS[tier].name} ${odds(share(weights, tier))}</small></li>`;
  const full = paysInFull(view.firstWins, id, difficulty);
  const rest = full ? `${chest}${hearts ? loot(materialIcon("heart"), MATERIALS.heart.name, whole(hearts), ' data-material="heart" tabindex="0"') : ""}` : "";
  const title = full && id !== LORD ? "Primeira vitória · depois, só essência" : "Paga a cada vitória";
  return `<h3>${title}</h3><ul class="mob-loot">${loot(art("essence"), "Essência", whole(essence))}${rest}${wand ? loot(wand.icon, "Baú de varinhas", `Escolha ${FIRST_WANDS}, ${wand.size}`, ' title="Só na primeira vitória nesta dificuldade"') : ""}</ul>`;
}

const difficulties = (): string => DIFFICULTY_IDS.map((id) => {
  const gem = viewed === LORD && share(oddsOf(LORD, id), CELESTIAL) ? ` ${gemIcon()}` : "";
  return toggle(id === difficulty, `${DIFFICULTIES[id].name}${gem}`, `difficulty-${id}`, "difficulty", `data-difficulty="${id}"`);
}).join("");

const celestialWarning = (): string => `<p class="celestial-drop">${gemIcon()}<b>Dropa Celestial</b><span class="tag">só no Inferno · ${odds(share(oddsOf(LORD, "inferno"), CELESTIAL))}</span></p>`;

/** As carinhas dos 7, em verde as vencidas. Com a invocação na mão e a volta nova sem vitórias, as 7 seguem verdes. */
function faces(view: GameView): string {
  const beaten = view.beaten[difficulty] ?? [];
  const done = view.lordCalls[difficulty] && !beaten.length ? ELEMENT_BOSSES : beaten;
  const face = (id: BossId) => `<li><button class="face${done.includes(id) ? " done" : ""}" data-key="face-${id}" data-do="view" data-id="${id}" aria-label="${MONSTERS[id]}, ${done.includes(id) ? "vencido" : "falta vencer"}">
    <span class="portrait">${figure(id, null, "still")}</span><span>${MONSTERS[id]}</span></button></li>`;
  return `<h3>Chefes vencidos no ${DIFFICULTIES[difficulty].name}: ${done.length} de ${ELEMENT_BOSSES.length}</h3><ul class="faces">${ELEMENT_BOSSES.map(face).join("")}</ul>`;
}

/** As masmorras em que o abate conta para o chefe. Antes de abrir uma do elemento, mostra a primeira dele. */
function hunting(view: GameView, id: BossId): string {
  if (id === LORD) return "";
  const level = bestLevel(view), own = HUNTS.filter(({ wings }) => wings[0][1] === BOSSES[id].element);
  const open = own.filter((hunt) => hunt.level <= level && countsForBosses(hunt, level));
  const spots = (open.length ? open : own.slice(0, 1)).map((hunt) => ({ id: hunt.id, name: hunt.name, note: `nível ${hunt.level}` }));
  return `<h3>Onde caçar</h3><div class="where">${spotRow(spots, { opens: true })}</div>`;
}

function sheet(view: GameView): string {
  const id = viewed, foe = bossFoe(id, difficulty);
  return `<div class="row apart"><h3>${MONSTERS[id]}${id === LORD ? ", Final Lord of the Elements" : `, chefe de ${ELEMENTS[BOSSES[id].element].name}`}</h3><span class="tag">Defesa ${Math.round(foe.defense * 100)}%</span></div>
    <div class="rail" role="group" aria-label="Dificuldade">${difficulties()}</div>${id === LORD ? celestialWarning() + faces(view) : ""}${prizes(view, id)}${hunting(view, id)}${elementBlock(foe)}`;
}

const fighting = (view: GameView): boolean => view.activity === "dungeon" && !!view.hunt.summon;

function goButton(view: GameView): string {
  const enter = (action: string, label: string, off = false) => `<span class="go-wrap">${button(label, "enter-go", action, { kind: "main", size: "big", off, attrs: "data-main" })}</span>`;
  if (fighting(view)) return enter("watch", "Ver a luta");
  if (view.activity === "dungeon" && view.hunt.challenge) return enter("summon", "O time está no boss da masmorra", true);
  const { ready } = progress(view, viewed);
  const cost = viewed === LORD ? "1 invocação" : `${whole(DIFFICULTIES[difficulty].cost)} abates`;
  return enter("summon", `Invocar (${cost})`, !ready) + tags("Só gasta se vencer");
}

const FRAME = `<section class="box">${screenTitle("Chefes")}<div class="bosses" data-part="cards"></div></section>
  <section class="box sheet"><div data-part="banner"></div><div class="fill" data-part="body"></div><div class="enter" data-part="enter"></div></section>`;

export const bossTab: Tab = {
  layout: "gate",
  render(root, store) {
    const view = store.view!;
    paintParts(root, FRAME, {
      cards: BOSS_IDS.map((id) => card(view, id)).join(""),
      banner: `<div class="banner boss-banner" style="${backdrop(BOSSES[viewed].arena)}">${figure(viewed, null, "idle")}<div class="t"><h2>${MONSTERS[viewed]}</h2>${bannerMeter(view)}</div></div>`,
      body: `<div class="in" tabindex="0" role="group" aria-label="Elementos e prêmios" data-key="sheet" data-scroll="sheet-${viewed}">${sheet(view)}</div>`,
      enter: goButton(view),
    });
  },
  async handle(action, data, store) {
    if (action === "view") {
      viewed = data.id as BossId;
      return { focus: ["[data-main]"], reveal: ".sheet" };
    }
    if (action === "hunt") return openGate(data.id as HuntId);
    if (action === "difficulty") difficulty = data.difficulty as Difficulty;
    else if (action === "watch" || (action === "summon" && (await send(store, "/summon", { boss: viewed, difficulty })) !== null)) goTo("battle");
  },
};
