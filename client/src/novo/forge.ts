// Forja: fazer peças com material das masmorras, fundir cinco iguais em uma da raridade seguinte, ou refinar a que está em uso.
import { CLASS_IDS, CLASSES, ITEM_LEVELS, kindOf, PIECES, placeName, placeOf, rankOf, slotAt, TIERS, type ClassId, type Kind, type Place, type Rank, type Tier } from "../../../shared/catalog.js";
import { boostCost, boostPoints, FUSE_PIECES, fuseChance, fuseCost, MAX_BOOST, PITY_POINTS, type FuseResult } from "../../../shared/items.js";
import { bestLevel } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { PIECE_RECIPES } from "../../../shared/work.js";
import { heroIn } from "./classes.js";
import { paintParts } from "./dom.js";
import { showFused } from "./fuse-result.js";
import { decimal, whole } from "./format.js";
import { art } from "./icons.js";
import { goTo } from "./nav.js";
import { pieceHead, pieceStats } from "./piece-info.js";
import { DOLL, placesOf } from "./pieces.js";
import { pickRefine, refineAction, refineParts, REFINE_FRAME, resetRefine } from "./refine.js";
import { itemIcon, itemName, stackSlot, stillSlot } from "./slots.js";
import type { Store } from "./store.js";
import { materialIcon, portrait, say, screenTitle, sendItem, toggle, type Tab } from "./ui.js";
import { boardTitle, costTile, goldTile, handleWork, recipeSheet, resetCount, typeCount, workBoard } from "./workshop.js";

let mode: "make" | "fuse" | "refine" = "make";
/** Nulo: ainda na peça sugerida, a primeira do time. */
let picked: Kind | null = null;
let tier: Tier = 0;
let boost = 0;
let effect: "" | "ok" | "no" = "";
/** A última raridade não se faz na forja: só sai da fusão. */
const CELESTIAL = (TIERS.length - 1) as Tier;

/** Outra conta começa na peça sugerida. */
export function resetForge(): void {
  mode = "make";
  resetRefine();
  picked = null;
  tier = 0;
  boost = 0;
}

/** Abre a Forja em Criar, já com esta peça. */
export function openRecipe(nextKind: Kind, nextTier: Tier): void {
  picked = nextKind;
  mode = "make";
  tier = nextTier;
  boost = 0;
  resetCount();
  goTo("forge");
}

export function openForgeWith(nextKind: Kind, nextTier: Tier): void {
  picked = nextKind;
  mode = "fuse";
  tier = nextTier;
  boost = 0;
  goTo("forge");
}

export function openRefine(cls: ClassId, place: Place): void {
  mode = "refine";
  pickRefine(cls, place);
  goTo("forge");
}

const FRAME = `<section class="box pieces"><header>${screenTitle("Peça", "Forja: peça")}<div class="row" role="group" aria-label="O que fazer" data-part="modes"></div></header>
    <div class="in"><div class="tile"><h3>Herói</h3><div class="classes" role="group" aria-label="Vocação" data-part="classes"></div></div>
      <div class="tile"><h3>Peça</h3><div class="places" role="group" aria-label="Espaço" data-part="places"></div></div>
      <div class="tile"><h3>Nível</h3><div class="row ranks" role="group" aria-label="Nível do item" data-part="ranks"></div></div>
      <div class="tile"><h3>Raridade</h3><div class="row tiers" role="group" aria-label="Raridade" data-part="tiers"></div></div>
      <div class="tile fill" data-part="about"></div></div></section>
  <section class="box recipe"><header><h2 data-part="title"></h2></header><div class="in" data-part="recipe"></div></section>
  <section class="box work"><header><h2 data-part="board-title"></h2></header><div class="in" data-part="board"></div></section>`;

/** O maior nível de item que o herói da classe já usa. */
const rankFor = (view: GameView, cls: ClassId): Rank => {
  const level = heroIn(view, cls)?.level ?? 1;
  return ITEM_LEVELS.findLastIndex((needed) => needed <= level);
};
const firstOf = (view: GameView, cls: ClassId): Kind => kindOf(slotAt(cls, "weapon")!, rankFor(view, cls));
const kindNow = (view: GameView): Kind => picked ?? firstOf(view, view.team[0]);
const tierNow = (): Tier => (mode === "make" && tier !== CELESTIAL ? (Math.min(tier, PIECE_RECIPES.length - 1) as Tier) : tier);

/** Quem ainda não foi recrutado aparece apagado, mas dá para fazer peças para ele. */
const classRow = (view: GameView, cls: ClassId): string => CLASS_IDS.map((id) =>
  `<button class="${heroIn(view, id) ? "" : "absent"}" data-key="class-${id}" data-do="class" data-cls="${id}" aria-pressed="${id === cls}">${portrait(id)}<span>${CLASSES[id].name}</span></button>`).join("");

const placeRow = (view: GameView, kind: Kind, shown: Tier): string => placesOf(PIECES[kind].cls, [...DOLL.left, ...DOLL.right]).map((place) => {
  const one = kindOf(slotAt(PIECES[kind].cls, place)!, rankOf(kind));
  return stackSlot(one, shown, view.bag[one][shown], one === kind, "kind");
}).join("");

const rankRow = (view: GameView, kind: Kind): string => {
  const { cls, slot } = PIECES[kind];
  return `${ITEM_LEVELS.map((level, i) => `<button class="btn sm ${i === rankOf(kind) ? "go" : level > bestLevel(view) ? "far" : ""}" data-key="level-${level}" data-do="kind" data-kind="${kindOf(slot, i)}"
    aria-label="${placeName(cls, placeOf(slot))} de nível ${level}" aria-pressed="${i === rankOf(kind)}">${level}</button>`).join("")}`;
};

/** A Celestial aparece tracejada: escolher só mostra como chegar nela. */
const tierRow = (shown: Tier): string => TIERS.map((t, i) =>
  `<button class="btn sm ${i === shown ? "go" : "tint"}${i === CELESTIAL ? " fused-only" : ""}" style="--c:${t.color}" data-key="tier-${i}" data-do="tier" data-tier="${i}" aria-pressed="${i === shown}">${t.name}</button>`).join("");

/** A ficha da peça, comparada com a que o herói usa. */
function aboutPiece(view: GameView, kind: Kind, shown: Tier): string {
  const { cls, slot } = PIECES[kind];
  const { name } = CLASSES[cls];
  const hero = heroIn(view, cls);
  const worn = hero?.gear[slot];
  const now = !hero ? `${name} ainda não foi recrutado.` : `${name} usa agora: ${worn ? itemName(worn.kind, worn.tier, worn.plus) : "nada"}.`;
  return `${pieceHead(kind, shown, `<br><small class="mut">${now}</small>`)}${pieceStats({ kind, tier: shown }, hero)}`;
}

// ---------- fusão ----------
const emptySlots = (of: Tier, filled = 0, kind?: Kind): string => Array.from({ length: FUSE_PIECES }, (_, i) =>
  `<span class="slot" ${filled > i ? `data-item="${kind}:${of}"` : ""} style="--c:${TIERS[of].color}">${filled > i ? itemIcon(kind!, of) : ""}</span>`).join("");
const fuseRow = (kind: Kind, from: Tier, owned: number): string =>
  `${emptySlots(from, owned, kind)}<span class="arrow" aria-hidden="true">›</span>${stillSlot(kind, (from + 1) as Tier)}`;

/** Quem está em Criar é mandado para a fusão; quem já está nela, para a raridade anterior. */
function celestialPanel(kind: Kind): string {
  const before = (CELESTIAL - 1) as Tier;
  const name = `<b style="color:${TIERS[CELESTIAL].color}">Celestiais</b>`;
  const pieces = `${FUSE_PIECES} peças iguais de raridade ${TIERS[before].name}`;
  const fusing = mode === "fuse";
  const about = fusing
    ? `<p>Para criar uma peça <b style="color:${TIERS[CELESTIAL].color}">${TIERS[CELESTIAL].name}</b>, funda <b>${pieces}</b>.</p>`
    : `<p>Peças ${name} não se fazem na forja: <b>só fundindo</b>.</p>
    <small class="mut">Funda ${pieces} para tentar uma ${TIERS[CELESTIAL].name}.</small>`;
  return `<div class="tile"><div class="fuse">${fuseRow(kind, before, 0)}</div>${about}</div>
    <div class="tile"><div class="row"><button class="btn go" data-key="to-fuse" data-do="to-fuse">${art("forge", true)}${fusing ? `Ver a fusão de ${TIERS[before].name}` : "Ir para a fusão"}</button></div></div>`;
}

function missingToFuse(view: GameView, kind: Kind): string {
  const owned = view.bag[kind][tier];
  if (owned < FUSE_PIECES) return ""; // o botão apagado já diz
  if (view.gold < fuseCost(kind, tier)) return "Falta ouro.";
  if (view.materials.scale < TIERS[tier].fuseScales) return "Falta escama.";
  return view.essence < boostCost(tier, boost) ? "Falta essência para este reforço." : "";
}

const boostRow = (): string => Array.from({ length: MAX_BOOST + 1 }, (_, i) =>
  toggle(i === boost, i ? `+${decimal(boostPoints(tier, i))}% (${whole(boostCost(tier, i))})` : "sem", `boost-${i}`, "boost", `data-boost="${i}"`)).join("");

/** Quadro da proteção: cada erro enche um trecho da barra, e com ela cheia o próximo acerto é certo. */
function guarantee(pity: number, chance: number, of: Tier, level: number): string {
  const total = TIERS[(of - 1) as Tier].guarantee;
  const done = Math.min(total, pity / PITY_POINTS);
  const left = chance >= 100 ? 0 : total - done;
  const name = `<b style="color:${TIERS[of].color}">${TIERS[of].name.toUpperCase()}</b>`;
  const bar = Array.from({ length: total }, (_, i) => `<i class="${i < done ? "on" : ""}"></i>`).join("");
  return `<div class="pity" title="Cada erro soma ${PITY_POINTS}% na próxima tentativa. Acertou, a barra zera.">
    <header><h3><i aria-hidden="true">★</i>Garantia</h3><small>nível ${level}</small><output>${done}/${total}</output></header>
    <div class="pity-bar" aria-hidden="true">${bar}</div>
    <p>${left ? `Mais ${left} ${left > 1 ? "erros" : "erro"} e vem ${name} garantido` : `A próxima vem ${name} garantido`}</p></div>`;
}

function fusePanel(view: GameView, kind: Kind): string {
  const owned = view.bag[kind][tier];
  const { fuseScales } = TIERS[tier];
  const missing = missingToFuse(view, kind);
  const blocked = owned < FUSE_PIECES || missing ? "disabled" : "";
  const pity = view.pity[rankOf(kind)][tier];
  const chance = fuseChance(view, kind, tier, boost);
  const next = (tier + 1) as Tier;
  return `<div class="tile"><div class="fuse ${effect}">${fuseRow(kind, tier, owned)}</div>
    <div class="odds"><div class="odds-box"><span class="chance">${decimal(chance)}%</span><b style="color:${TIERS[next].color}">${TIERS[next].name.toUpperCase()}</b></div>
      ${guarantee(pity, chance, next, ITEM_LEVELS[rankOf(kind)])}</div></div>
    <p class="alert" title="Fundir é na hora e não treina a forja. “Fusão de tudo” repete a tentativa, com a mesma essência, enquanto der."><i aria-hidden="true">!</i>Se falhar, você perde as ${FUSE_PIECES} peças.</p>
    <div class="tile"><h3>Custo</h3><ul class="cost">${goldTile(view.gold, fuseCost(kind, tier))}${fuseScales ? costTile(materialIcon("scale"), "Escamas", view.materials.scale, fuseScales, 'data-material="scale"') : ""}</ul></div>
    <div class="tile"><h3>Essência</h3><div class="row" role="group" aria-label="Reforço com essência">${boostRow()}</div></div>
    <div class="tile"><div class="row"><button class="btn go" data-key="fuse" data-do="fuse" ${blocked}>${art("forge", true)}Fusão</button>
      <button class="btn" data-key="fuseall" data-do="fuseall" ${blocked}>Fusão de tudo que der</button><span class="missing">${missing}</span></div></div>`;
}

function describe(kind: Kind, result: FuseResult | undefined, all: boolean): void {
  if (!result) return say("Fusão feita. Confira suas peças.", "good"); // a resposta se perdeu e veio só o jogo atual
  effect = result.made ? "ok" : "no";
  if (all || result.made) showFused(kind, (tier + 1) as Tier, result, all);
  else say(`Falhou. Você perdeu as ${FUSE_PIECES} peças, e a próxima chance neste nível e raridade subiu ${PITY_POINTS}%.`, "bad");
}

async function fusePieces(all: boolean, store: Store): Promise<void> {
  const kind = kindNow(store.view!);
  const pieces = all ? "todas as peças que der" : `${FUSE_PIECES} peças`;
  const done = await sendItem(store, "/fuse", tier, `Fundir ${pieces} de ${itemName(kind, tier)}? A chance é de ${decimal(fuseChance(store.view!, kind, tier, boost))}%.`, { kind, boost, all });
  if (done) describe(kind, done.result, all);
}

export const forgeTab: Tab = {
  layout: "craft",
  render(root, store) {
    const view = store.view!;
    const kind = kindNow(view), shown = tierNow();
    const modeButton = (id: typeof mode, label: string) => toggle(mode === id, label, `mode-${id}`, "mode", `data-mode="${id}"`);
    const modes = modeButton("make", "Criar") + modeButton("fuse", "Fusão") + modeButton("refine", "Refinar");
    const board = { "board-title": boardTitle(view, "forge"), board: workBoard(view, "forge") };
    if (mode === "refine") return paintParts(root, REFINE_FRAME, { modes, ...refineParts(view), ...board });
    paintParts(root, FRAME, {
      modes,
      classes: classRow(view, PIECES[kind].cls), places: placeRow(view, kind, shown), ranks: rankRow(view, kind), tiers: tierRow(shown), about: aboutPiece(view, kind, shown),
      title: shown === CELESTIAL ? TIERS[CELESTIAL].name : mode === "make" ? "Receita" : "Fusão",
      recipe: shown === CELESTIAL ? celestialPanel(kind) : mode === "make" ? recipeSheet(view, { kind, tier: shown, count: 1 }, "Quantidade") : fusePanel(view, kind),
      ...board,
    });
    effect = "";
  },
  async handle(action, data, store) {
    const view = store.view!;
    if (action === "mode") mode = data.mode as typeof mode;
    else if (mode === "refine" && (await refineAction(action, data, store))) return;
    else if (action === "class") picked = firstOf(view, data.cls as ClassId);
    else if (action === "kind") picked = Number(data.kind);
    else if (action === "tier") tier = Number(data.tier) as Tier;
    else if (action === "to-fuse") {
      mode = "fuse";
      tier = (CELESTIAL - 1) as Tier;
    } else if (action === "boost") {
      boost = Number(data.boost);
      return;
    } else if (action === "fuse" || action === "fuseall") return fusePieces(action === "fuseall", store);
    else {
      await handleWork(action, data, { kind: kindNow(view), tier: tierNow(), count: 1 }, store);
      return;
    }
    // Trocar de peça não leva junto o que foi pedido para a outra.
    boost = 0;
    resetCount();
  },
  input(key, value) {
    if (key !== "make") return false;
    typeCount(value);
    return true;
  },
};
