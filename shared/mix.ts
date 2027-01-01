// Fusão aleatória: peças diferentes da mesma raridade e de níveis vizinhos viram uma peça sorteada do nível médio, uma raridade acima.
import { ITEM_LEVELS, PIECES, rankOf, TIERS, type Kind, type Rank, type Tier } from "./catalog.js";
import { fuseChance, fuseCost, tryFusion } from "./items.js";
import { nextRandom, RuleError, type GameState } from "./state.js";

/** O dobro da fusão de peças iguais, que continua valendo a pena para quem quer escolher o que sai. */
export const MIX_PIECES = 10;
/** A maior raridade que entra: o resultado para no Lendário, e as mais altas seguem raras. */
export const MAX_MIX_TIER: Tier = 2;
/** Desta raridade em diante as peças que entram pedem confirmação. */
export const MIX_CONFIRM_TIER: Tier = 2;

/** Quantos degraus de nível cabem entre a peça mais baixa e a mais alta: três níveis seguidos. */
const MAX_SPREAD = 2;

export interface Pick {
  kind: Kind;
  count: number;
}
export interface MixResult {
  /** A peça sorteada. Nulo: falhou. */
  kind: Kind | null;
  spent: number;
}

const KINDS_AT: readonly (readonly Kind[])[] = ITEM_LEVELS.map((_, rank) => PIECES.flatMap((_, kind) => (rankOf(kind) === rank ? [kind] : [])));
/** Todas as peças de um nível, de qualquer vocação. */
export const kindsAt = (rank: Rank): readonly Kind[] => KINDS_AT[rank];

// Preço e chance são os da fusão normal, que só dependem do nível e da raridade.
export const mixCost = (rank: Rank, tier: Tier): number => fuseCost(KINDS_AT[rank][0], tier);
export const mixChance = (state: Parameters<typeof fuseChance>[0], rank: Rank, tier: Tier): number => fuseChance(state, KINDS_AT[rank][0], tier, 0);
/** Quantas peças deste nível e raridade estão guardadas. */
export const mixStock = (bag: GameState["bag"], rank: Rank, tier: Tier): number => KINDS_AT[rank].reduce((sum, kind) => sum + bag[kind][tier], 0);

/** As faixas que entram junto com esta: ela e as vizinhas. */
export const ranksAround = (rank: Rank): Rank[] => [rank - 1, rank, rank + 1].filter((one) => KINDS_AT[one]);
export const stockAround = (bag: GameState["bag"], rank: Rank, tier: Tier): number => ranksAround(rank).reduce((sum, one) => sum + mixStock(bag, one, tier), 0);

/** faixa do resultado = média das faixas das peças, arredondada para baixo: peça barata não sobe de nível de graça. */
export const mixRank = (picks: readonly Pick[]): Rank => Math.floor(picks.reduce((sum, { kind, count }) => sum + rankOf(kind) * count, 0) / countPicks(picks));

/**
 * Completa a escolha com as peças deste nível. Só quando elas acabam entram as vizinhas, a de cima e a de baixo em pares,
 * para o resultado não cair. Em cada nível sai primeiro a maior pilha: as repetidas antes das únicas.
 */
export function fillPicks(bag: GameState["bag"], rank: Rank, tier: Tier, chosen: readonly Pick[] = []): Pick[] {
  const counts = new Map(chosen.map(({ kind, count }) => [kind, count]));
  const left = (kind: Kind): number => bag[kind][tier] - (counts.get(kind) ?? 0);
  const biggest = (one: Rank): Kind | undefined => {
    const kind = KINDS_AT[one]?.reduce((best, next) => (left(next) > left(best) ? next : best));
    return kind !== undefined && left(kind) > 0 ? kind : undefined;
  };
  let lean = chosen.reduce((sum, { kind, count }) => sum + (rankOf(kind) - rank) * count, 0);
  for (let missing = MIX_PIECES - countPicks(chosen); missing > 0; missing--) {
    const [above, below] = [biggest(rank + 1), biggest(rank - 1)];
    const kind = biggest(rank) ?? (lean > 0 ? below ?? above : above ?? below);
    if (kind === undefined) break;
    lean += rankOf(kind) - rank;
    counts.set(kind, (counts.get(kind) ?? 0) + 1);
  }
  return [...counts].map(([kind, count]) => ({ kind, count }));
}
export const countPicks = (picks: readonly Pick[]): number => picks.reduce((sum, { count }) => sum + count, 0);

function assertPicks(state: GameState, tier: Tier, picks: readonly Pick[]): void {
  if (!Array.isArray(picks) || picks.length > MIX_PIECES) throw new RuleError("item", "Escolha de peças inválida.");
  const seen = new Set<Kind>();
  for (const pick of picks) {
    if (!pick || !Number.isInteger(pick.kind) || !PIECES[pick.kind] || seen.has(pick.kind)) throw new RuleError("item", "Escolha de peças inválida.");
    if (!Number.isInteger(pick.count) || pick.count < 1 || state.bag[pick.kind][tier] < pick.count) throw new RuleError("count", "Você não tem tantas peças assim.");
    seen.add(pick.kind);
  }
  if (countPicks(picks) !== MIX_PIECES) throw new RuleError("count", `Junte ${MIX_PIECES} peças da mesma raridade.`);
  const ranks = [...seen].map(rankOf);
  if (Math.max(...ranks) - Math.min(...ranks) > MAX_SPREAD) throw new RuleError("level", "As peças precisam ser de até três níveis vizinhos.");
}

export function mix(state: GameState, tier: Tier, picks: readonly Pick[]): MixResult {
  if (!Number.isInteger(tier) || tier < 0 || tier > MAX_MIX_TIER) throw new RuleError("fuse", `A fusão aleatória vai até ${TIERS[MAX_MIX_TIER + 1].name}.`);
  assertPicks(state, tier, picks);
  const rank = mixRank(picks);
  const spent = mixCost(rank, tier);
  if (state.gold < spent) throw new RuleError("gold", "Falta ouro para esta fusão.");

  const success = tryFusion(state, rank, tier, mixChance(state, rank, tier));
  state.gold -= spent;
  for (const { kind, count } of picks) state.bag[kind][tier] -= count; // dando certo ou não, as peças vão embora
  if (!success) return { kind: null, spent };
  const kind = KINDS_AT[rank][Math.floor(nextRandom(state) * KINDS_AT[rank].length)];
  state.bag[kind][tier + 1]++;
  return { kind, spent };
}
