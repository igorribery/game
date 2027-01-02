// Forja, modo Fusão › Aleatória: igual à fusão de peças iguais, mas entra qualquer peça do nível e da raridade, e a que sai é sorteada.
import { CONFIRM_TIER, ITEM_LEVELS, rankOf, TIERS, type Kind, type Rank, type Tier } from "../../../shared/catalog.js";
import { fuseChance, piecesToFuse, PITY_POINTS } from "../../../shared/items.js";
import { countPicks, fillPicks, mixStock, sampleOf, type MixResult, type Pick } from "../../../shared/mix.js";
import { bestLevel } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { decimal, whole } from "./format.js";
import { fusionSheet } from "./fuse-parts.js";
import { showFused } from "./fuse-result.js";
import { stacksOf } from "./pieces.js";
import { slotLabel, itemIcon, stackSlot } from "./slots.js";
import type { Store } from "./store.js";
import { button, confirmed, emptyState, say, screenTitle, send, toggle } from "./ui.js";
import { boardTitle, skillBar } from "./workshop.js";

/** Nulos: ainda na sugestão. */
let pickedRank: Rank | null = null;
let pickedTier: Tier | null = null;
let picks: Pick[] = [];
let boost = 0;
let effect: "" | "no" = "";

export function resetMix(): void {
  pickedRank = null;
  pickedTier = null;
  picks = [];
  boost = 0;
}

export const MIX_FRAME = `<section class="box pieces mixing"><header>${screenTitle("Peças", "Forja: fusão aleatória", true)}<div class="rail" role="group" aria-label="O que fazer" data-part="modes"></div></header>
    <div class="in"><div class="tile"><h3>Nível</h3><div class="rail ranks" role="group" aria-label="Nível das peças" data-part="mix-ranks"></div></div>
      <div class="tile"><h3>Raridade</h3><div class="rail tiers" role="group" aria-label="Raridade das peças" data-part="mix-tiers"></div></div>
      <div class="tile fill spare"><h3>Guardadas</h3><div class="fill" data-part="mix-stock"></div></div></div></section>
  <section class="box recipe"><header><h2>Fusão</h2><div class="rail" role="group" aria-label="Tipo de fusão" data-part="fusions"></div></header><div class="in" data-part="mix"></div></section>
  <section class="box work"><header><h2 data-part="board-title"></h2></header><div class="in" data-part="board"></div></section>`;

/** As raridades que ainda fundem: todas, menos a última. */
const MIX_TIERS = TIERS.flatMap(({ fuse }, tier) => (fuse > 0 ? [tier as Tier] : []));
const neededAt = (rank: Rank): number => piecesToFuse(sampleOf(rank));
const isReady = (view: GameView, rank: Rank, tier: Tier): boolean => mixStock(view.bag, rank, tier) >= neededAt(rank);

/** Sugere a raridade mais baixa que já dá para fundir, no maior nível: ninguém abre a tela já gastando as melhores. */
function suggested(view: GameView): { rank: Rank; tier: Tier } {
  for (const tier of MIX_TIERS) {
    const rank = ITEM_LEVELS.findLastIndex((_, one) => isReady(view, one, tier));
    if (rank >= 0) return { rank, tier };
  }
  return { rank: ITEM_LEVELS.findLastIndex((level) => level <= bestLevel(view)), tier: 0 };
}
function choiceNow(view: GameView): { rank: Rank; tier: Tier } {
  const { rank, tier } = suggested(view);
  return { rank: pickedRank ?? rank, tier: pickedTier ?? tier };
}
/** O que foi vendido ou fundido depois de escolhido sai da escolha. */
const picksNow = (view: GameView, rank: Rank, tier: Tier): Pick[] =>
  picks.filter(({ kind }) => rankOf(kind) === rank).map(({ kind, count }) => ({ kind, count: Math.min(count, view.bag[kind][tier]) })).filter(({ count }) => count > 0);

const rankRow = (view: GameView, rank: Rank, tier: Tier): string => ITEM_LEVELS.map((level, i) =>
  toggle(i === rank, String(level), `mix-level-${level}`, "mix-rank", `data-rank="${i}" aria-label="Nível ${level}, ${whole(mixStock(view.bag, i, tier))} guardadas"${isReady(view, i, tier) ? "" : " data-far"}`)).join("");
const tierRow = (view: GameView, rank: Rank, tier: Tier): string => MIX_TIERS.map((i) =>
  toggle(i === tier, `<i class="dot" style="--c:${TIERS[i].color}"></i>${TIERS[i].name} ${whole(mixStock(view.bag, rank, i))}`, `mix-tier-${i}`, "mix-tier", `data-tier="${i}"${isReady(view, rank, i) ? "" : " data-far"}`)).join("");

/** As pilhas do nível e da raridade, já sem as peças escolhidas. */
function stockGrid(view: GameView, rank: Rank, tier: Tier, chosen: readonly Pick[]): string {
  const stacks = stacksOf(view.bag, { cls: null, place: null }).filter((one) => one.tier === tier && rankOf(one.kind) === rank);
  if (!stacks.length) return emptyState(`Nenhuma peça ${TIERS[tier].name} de nível ${ITEM_LEVELS[rank]}`);
  const used = new Map(chosen.map(({ kind, count }) => [kind, count]));
  return `<div class="grid" role="group" aria-label="Peças guardadas" data-scroll="mix-${rank}-${tier}">${stacks.map(({ kind, owned }) =>
    stackSlot(kind, tier, owned - (used.get(kind) ?? 0), used.has(kind), "mix-add")).join("")}</div>`;
}

/** Os espaços das peças que entram: clicar em uma a devolve. */
function pickSlots(chosen: readonly Pick[], rank: Rank, tier: Tier): string {
  const pieces = chosen.flatMap(({ kind, count }) => Array.from({ length: count }, () => kind));
  return Array.from({ length: neededAt(rank) }, (_, i) => {
    const kind = pieces[i];
    return kind === undefined
      ? `<span class="slot" style="--c:${TIERS[tier].color}"></span>`
      : `<button class="slot" style="--c:${TIERS[tier].color}" data-key="mix-out-${i}" data-do="mix-out" data-kind="${kind}" data-item="${kind}:${tier}" aria-label="Devolver ${slotLabel(kind, tier)}">${itemIcon(kind, tier)}<b class="l">${ITEM_LEVELS[rank]}</b></button>`;
  }).join("");
}

function panel(view: GameView, rank: Rank, tier: Tier, chosen: readonly Pick[]): string {
  const { name, color } = TIERS[tier + 1], level = ITEM_LEVELS[rank];
  const count = countPicks(chosen), stock = mixStock(view.bag, rank, tier), needed = neededAt(rank), lacking = needed - stock;
  const pieces = `<div class="fuse ${effect}">${pickSlots(chosen, rank, tier)}<span class="arrow" aria-hidden="true">›</span>
      <span class="slot mystery" role="img" aria-label="Peça aleatória, ${name}, nível ${level}" style="--c:${color}"><b class="l">${level}</b>?</span></div>
    <div class="row">${button("Preencher", "mix-fill", "mix-fill", { off: count >= needed || count >= stock, attrs: 'title="Começa pelas peças repetidas"' })}${button("Limpar", "mix-clear", "mix-clear", { off: !count })}<output class="tag">${count}/${needed}</output></div>`;
  return fusionSheet(view, { kind: sampleOf(rank), tier, boost, pieces, ready: count === needed, enough: lacking <= 0, short: lacking === 1 ? "Falta 1 peça." : `Faltam ${lacking} peças.` });
}

export function mixParts(view: GameView): Record<string, string> {
  const { rank, tier } = choiceNow(view), chosen = picksNow(view, rank, tier);
  const parts = {
    "mix-ranks": rankRow(view, rank, tier), "mix-tiers": tierRow(view, rank, tier), "mix-stock": stockGrid(view, rank, tier, chosen), mix: panel(view, rank, tier, chosen),
    "board-title": boardTitle(view, "forge"), board: skillBar(view, "forge"),
  };
  effect = "";
  return parts;
}

function change(chosen: readonly Pick[], kind: Kind, by: 1 | -1): Pick[] {
  const before = chosen.find((one) => one.kind === kind)?.count ?? 0;
  const others = chosen.filter((one) => one.kind !== kind);
  return before + by > 0 ? [...others, { kind, count: before + by }] : others;
}

function tell(result: MixResult | undefined, rank: Rank, tier: Tier, all: boolean): void {
  if (!result) return say("Fusão feita. Confira suas peças.", "good"); // a resposta se perdeu e veio só o jogo atual
  if (!result.made.length) effect = "no";
  if (all || result.made.length) showFused(result.made, (tier + 1) as Tier, result, all);
  else say(`Falhou. Você perdeu as ${neededAt(rank)} peças, e a próxima chance neste nível e raridade subiu ${PITY_POINTS}%.`, "bad");
}

async function mixPieces(store: Store, rank: Rank, tier: Tier, chosen: readonly Pick[], all: boolean): Promise<void> {
  const view = store.view!, precious = tier >= CONFIRM_TIER;
  // “De tudo” gasta peças que não estão na escolha, então pergunta em qualquer raridade.
  if (precious || all) {
    const pieces = all ? `todas as peças que der, das ${whole(mixStock(view.bag, rank, tier))} guardadas` : `${neededAt(rank)} peças`;
    const question = `Fundir ${pieces} de raridade ${TIERS[tier].name} e nível ${ITEM_LEVELS[rank]}? A chance é de ${decimal(fuseChance(view, sampleOf(rank), tier, boost))}%.`;
    if (!(await confirmed(question, precious ? undefined : "Fusão de tudo"))) return;
  }
  const done = await send(store, "/mix", { tier, picks: all ? fillPicks(view.bag, rank, tier, chosen) : chosen, boost, all, ...(precious && { confirm: true }) });
  if (!done) return;
  // Fica no mesmo nível e raridade: a sugestão poderia pular para outro.
  [pickedRank, pickedTier, picks] = [rank, tier, []];
  tell(done.result, rank, tier, all);
}

/** Devolve se a ação era da fusão aleatória. */
export async function mixAction(action: string, data: DOMStringMap, store: Store): Promise<boolean> {
  const view = store.view!, { rank, tier } = choiceNow(view), chosen = picksNow(view, rank, tier);
  if (action === "fuse" || action === "fuseall") {
    await mixPieces(store, rank, tier, chosen, action === "fuseall");
    return true;
  }
  const kind = Number(data.kind) as Kind;
  if (action === "mix-rank") [pickedRank, pickedTier, picks, boost] = [Number(data.rank), tier, [], 0];
  else if (action === "mix-tier") [pickedRank, pickedTier, picks, boost] = [rank, Number(data.tier) as Tier, [], 0];
  else if (action === "boost") boost = Number(data.boost);
  else if (action === "mix-fill") picks = fillPicks(view.bag, rank, tier, chosen);
  else if (action === "mix-clear") picks = [];
  else if (action === "mix-out") picks = change(chosen, kind, -1);
  else if (action === "mix-add") {
    const free = view.bag[kind][tier] > (chosen.find((one) => one.kind === kind)?.count ?? 0);
    picks = free && countPicks(chosen) < neededAt(rank) ? change(chosen, kind, 1) : chosen;
  } else return false;
  // Mexer na escolha prende o nível e a raridade que estão na tela.
  [pickedRank, pickedTier] = [pickedRank ?? rank, pickedTier ?? tier];
  return true;
}
