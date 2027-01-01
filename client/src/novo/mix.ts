// Forja, modo Fusão › Aleatória: dez peças guardadas da mesma raridade e de até três níveis vizinhos viram uma sorteada do nível médio.
import { ITEM_LEVELS, rankOf, TIERS, type Kind, type Rank, type Tier } from "../../../shared/catalog.js";
import { countPicks, fillPicks, MAX_MIX_TIER, MIX_CONFIRM_TIER, MIX_PIECES, mixChance, mixCost, mixRank, mixStock, ranksAround, stockAround, type MixResult, type Pick } from "../../../shared/mix.js";
import { bestLevel } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { decimal, whole } from "./format.js";
import { showFused } from "./fuse-result.js";
import { guarantee } from "./guarantee.js";
import { art } from "./icons.js";
import { stacksOf } from "./pieces.js";
import { slotLabel, itemIcon, stackSlot } from "./slots.js";
import type { Store } from "./store.js";
import { button, confirmed, emptyState, say, screenTitle, send, toggle } from "./ui.js";
import { boardTitle, goldTile, skillBar } from "./workshop.js";

/** O nível do meio: a lista mostra também os dois vizinhos. Nulos: ainda na sugestão. */
let pickedRank: Rank | null = null;
let pickedTier: Tier | null = null;
let picks: Pick[] = [];
let effect: "" | "no" = "";

export function resetMix(): void {
  pickedRank = null;
  pickedTier = null;
  picks = [];
}

export const MIX_FRAME = `<section class="box pieces mixing"><header>${screenTitle("Peças", "Forja: fusão aleatória", true)}<div class="rail" role="group" aria-label="O que fazer" data-part="modes"></div></header>
    <div class="in"><div class="tile"><h3>Nível</h3><div class="rail ranks" role="group" aria-label="Nível das peças" data-part="mix-ranks"></div></div>
      <div class="tile"><h3>Raridade</h3><div class="rail tiers" role="group" aria-label="Raridade das peças" data-part="mix-tiers"></div></div>
      <div class="tile fill spare"><h3>Guardadas</h3><div class="fill" data-part="mix-stock"></div></div></div></section>
  <section class="box recipe"><header><h2>Fusão</h2><div class="rail" role="group" aria-label="Tipo de fusão" data-part="fusions"></div></header><div class="in" data-part="mix"></div></section>
  <section class="box work"><header><h2 data-part="board-title"></h2></header><div class="in" data-part="board"></div></section>`;

const MIX_TIERS = Array.from({ length: MAX_MIX_TIER + 1 }, (_, tier) => tier as Tier);
const isReady = (view: GameView, rank: Rank, tier: Tier): boolean => stockAround(view.bag, rank, tier) >= MIX_PIECES;

/** Sugere a raridade mais baixa que já dá para fundir, no maior nível que fecha sozinho, ou com os vizinhos: ninguém abre a tela já gastando Raras. */
function suggested(view: GameView): { rank: Rank; tier: Tier } {
  for (const tier of MIX_TIERS) {
    const alone = ITEM_LEVELS.findLastIndex((_, one) => mixStock(view.bag, one, tier) >= MIX_PIECES);
    const rank = alone >= 0 ? alone : ITEM_LEVELS.findLastIndex((_, one) => isReady(view, one, tier));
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
  picks.filter(({ kind }) => ranksAround(rank).includes(rankOf(kind))).map(({ kind, count }) => ({ kind, count: Math.min(count, view.bag[kind][tier]) })).filter(({ count }) => count > 0);

const rankRow = (view: GameView, rank: Rank, tier: Tier): string => ITEM_LEVELS.map((level, i) =>
  toggle(i === rank, String(level), `mix-level-${level}`, "mix-rank", `data-rank="${i}" aria-label="Nível ${level} e vizinhos, ${whole(stockAround(view.bag, i, tier))} guardadas"${isReady(view, i, tier) ? "" : " data-far"}`)).join("");
const tierRow = (view: GameView, rank: Rank, tier: Tier): string => MIX_TIERS.map((i) =>
  toggle(i === tier, `<i class="dot" style="--c:${TIERS[i].color}"></i>${TIERS[i].name} ${whole(stockAround(view.bag, rank, i))}`, `mix-tier-${i}`, "mix-tier", `data-tier="${i}"${isReady(view, rank, i) ? "" : " data-far"}`)).join("");

/** Ex.: "10, 25 e 40". */
const levelsAround = (rank: Rank): string => new Intl.ListFormat("pt-BR").format(ranksAround(rank).map((one) => String(ITEM_LEVELS[one])));

/** As pilhas da raridade, no nível escolhido e nos vizinhos, já sem as peças escolhidas. */
function stockGrid(view: GameView, rank: Rank, tier: Tier, chosen: readonly Pick[]): string {
  const stacks = stacksOf(view.bag, { cls: null, place: null }).filter((one) => one.tier === tier && ranksAround(rank).includes(rankOf(one.kind)));
  if (!stacks.length) return emptyState(`Nenhuma peça ${TIERS[tier].name} de nível ${levelsAround(rank)}`);
  const used = new Map(chosen.map(({ kind, count }) => [kind, count]));
  return `<div class="grid" role="group" aria-label="Peças guardadas" data-scroll="mix-${rank}-${tier}">${stacks.map(({ kind, owned }) =>
    stackSlot(kind, tier, owned - (used.get(kind) ?? 0), used.has(kind), "mix-add")).join("")}</div>`;
}

/** Os dez espaços: clicar em uma peça a devolve. */
function pickSlots(chosen: readonly Pick[], tier: Tier): string {
  const pieces = chosen.flatMap(({ kind, count }) => Array.from({ length: count }, () => kind));
  return Array.from({ length: MIX_PIECES }, (_, i) => {
    const kind = pieces[i];
    return kind === undefined
      ? `<span class="slot" style="--c:${TIERS[tier].color}"></span>`
      : `<button class="slot" style="--c:${TIERS[tier].color}" data-key="mix-out-${i}" data-do="mix-out" data-kind="${kind}" data-item="${kind}:${tier}" aria-label="Devolver ${slotLabel(kind, tier)}">${itemIcon(kind, tier)}<b class="l">${ITEM_LEVELS[rankOf(kind)]}</b></button>`;
  }).join("");
}

/** O nível que vai sair. Sem nada escolhido, o do meio. */
const resultRank = (chosen: readonly Pick[], middle: Rank): Rank => (chosen.length ? mixRank(chosen) : middle);

function panel(view: GameView, middle: Rank, tier: Tier, chosen: readonly Pick[]): string {
  const rank = resultRank(chosen, middle);
  const next = (tier + 1) as Tier, { name, color } = TIERS[next];
  const count = countPicks(chosen), stock = stockAround(view.bag, middle, tier), cost = mixCost(rank, tier), chance = mixChance(view, rank, tier);
  const poor = view.gold < cost;
  const missing = stock < MIX_PIECES ? `Faltam ${MIX_PIECES - stock} peças.` : poor ? "Falta ouro." : "";
  return `<div class="tile"><div class="fuse mix ${effect}"><div class="mix-in" role="group" aria-label="${count} de ${MIX_PIECES} peças escolhidas">${pickSlots(chosen, tier)}</div><span class="arrow" aria-hidden="true">›</span>
        <span class="slot mystery" role="img" aria-label="Peça aleatória, ${name}, nível ${ITEM_LEVELS[rank]}" style="--c:${color}"><b class="l">${ITEM_LEVELS[rank]}</b>?</span></div>
      <div class="row">${button("Preencher", "mix-fill", "mix-fill", { off: count >= MIX_PIECES || count >= stock, attrs: 'title="Usa primeiro as peças do nível escolhido, começando pelas repetidas"' })}${button("Limpar", "mix-clear", "mix-clear", { off: !count })}<output class="tag">${count}/${MIX_PIECES}</output><span class="tag">Sai nível ${ITEM_LEVELS[rank]}</span></div>
      <div class="odds"><div class="odds-box"><span class="chance">${decimal(chance)}%</span><b style="color:${color}">${name.toUpperCase()}</b></div>
        ${guarantee(view.pity[rank][tier], chance, next, ITEM_LEVELS[rank])}</div></div>
    <p class="alert"><i aria-hidden="true">!</i>Se falhar, você perde as ${MIX_PIECES} peças.</p>
    <div class="tile"><h3>Custo</h3><ul class="cost">${goldTile(view.gold, cost)}</ul></div>
    <div class="tile"><div class="row">${button(`${art("forge", true)}Fusão aleatória`, "mix", "mix", { kind: "main", size: "big", off: count < MIX_PIECES || poor })}<span class="missing">${missing}</span></div></div>`;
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

function tell(result: MixResult | undefined, tier: Tier): void {
  if (!result) return say("Fusão feita. Confira suas peças.", "good"); // a resposta se perdeu e veio só o jogo atual
  if (result.kind !== null) return showFused(result.kind, (tier + 1) as Tier, { made: 1, failed: 0, spent: result.spent }, false);
  effect = "no";
  say(`Falhou. Você perdeu as ${MIX_PIECES} peças, e a garantia deste nível e raridade avançou.`, "bad");
}

async function mixPieces(store: Store, middle: Rank, tier: Tier, chosen: readonly Pick[]): Promise<void> {
  const rank = resultRank(chosen, middle);
  const chance = decimal(mixChance(store.view!, rank, tier));
  const asks = tier >= MIX_CONFIRM_TIER;
  if (asks && !(await confirmed(`Fundir ${MIX_PIECES} peças de raridade ${TIERS[tier].name} em uma de nível ${ITEM_LEVELS[rank]}? A chance é de ${chance}%.`))) return;
  const done = await send(store, "/mix", { tier, picks: chosen, ...(asks && { confirm: true }) });
  if (!done) return;
  // Fica no mesmo nível e raridade: a sugestão poderia pular para outro.
  [pickedRank, pickedTier, picks] = [middle, tier, []];
  tell(done.result, tier);
}

/** Devolve se a ação era da fusão aleatória. */
export async function mixAction(action: string, data: DOMStringMap, store: Store): Promise<boolean> {
  const view = store.view!, { rank, tier } = choiceNow(view), chosen = picksNow(view, rank, tier);
  if (action === "mix") {
    await mixPieces(store, rank, tier, chosen);
    return true;
  }
  const kind = Number(data.kind) as Kind;
  if (action === "mix-rank") [pickedRank, pickedTier, picks] = [Number(data.rank), tier, []];
  else if (action === "mix-tier") [pickedRank, pickedTier, picks] = [rank, Number(data.tier) as Tier, []];
  else if (action === "mix-fill") picks = fillPicks(view.bag, rank, tier, chosen);
  else if (action === "mix-clear") picks = [];
  else if (action === "mix-out") picks = change(chosen, kind, -1);
  else if (action === "mix-add") {
    const free = view.bag[kind][tier] > (chosen.find((one) => one.kind === kind)?.count ?? 0);
    picks = free && countPicks(chosen) < MIX_PIECES ? change(chosen, kind, 1) : chosen;
  } else return false;
  // Mexer na escolha prende o nível e a raridade que estão na tela.
  [pickedRank, pickedTier] = [pickedRank ?? rank, pickedTier ?? tier];
  return true;
}
