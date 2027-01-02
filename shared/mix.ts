// Fusão aleatória: as mesmas regras da fusão de peças iguais, mas entra qualquer peça do nível e da raridade, e a que sai é sorteada.
import { ITEM_LEVELS, PIECES, rankOf, type Kind, type Rank, type Tier } from "./catalog.js";
import { assertPrice, canPay, fuseCost, piecesToFuse, tryFusion } from "./items.js";
import { nextRandom, RuleError, type GameState } from "./state.js";

export interface Pick {
  kind: Kind;
  count: number;
}
export interface MixResult {
  /** As peças sorteadas, uma por acerto. */
  made: Kind[];
  failed: number;
  spent: number;
}

const KINDS_AT: readonly (readonly Kind[])[] = ITEM_LEVELS.map((_, rank) => PIECES.flatMap((_, kind) => (rankOf(kind) === rank ? [kind] : [])));
/** Todas as peças de um nível, de qualquer vocação. */
export const kindsAt = (rank: Rank): readonly Kind[] => KINDS_AT[rank];
/** Quantidade, preço e chance da fusão só dependem do nível e da raridade: qualquer peça do nível responde por ele. */
export const sampleOf = (rank: Rank): Kind => KINDS_AT[rank][0];

/** Quantas peças deste nível e raridade estão guardadas. */
export const mixStock = (bag: GameState["bag"], rank: Rank, tier: Tier): number => KINDS_AT[rank].reduce((sum, kind) => sum + bag[kind][tier], 0);
export const countPicks = (picks: readonly Pick[]): number => picks.reduce((sum, { count }) => sum + count, 0);

/** Completa a escolha com as peças do nível. Sai primeiro a maior pilha: as repetidas antes das únicas. */
export function fillPicks(bag: GameState["bag"], rank: Rank, tier: Tier, chosen: readonly Pick[] = []): Pick[] {
  const counts = new Map(chosen.map(({ kind, count }) => [kind, count]));
  const left = (kind: Kind): number => bag[kind][tier] - (counts.get(kind) ?? 0);
  for (let missing = piecesToFuse(sampleOf(rank)) - countPicks(chosen); missing > 0; missing--) {
    const kind = KINDS_AT[rank].reduce((best, next) => (left(next) > left(best) ? next : best));
    if (left(kind) <= 0) break;
    counts.set(kind, (counts.get(kind) ?? 0) + 1);
  }
  return [...counts].map(([kind, count]) => ({ kind, count }));
}

/** Confere a escolha e devolve o nível dela. */
function assertPicks(state: GameState, tier: Tier, picks: readonly Pick[]): Rank {
  if (!Array.isArray(picks) || !picks.length) throw new RuleError("item", "Escolha de peças inválida.");
  const seen = new Set<Kind>();
  for (const pick of picks) {
    if (!pick || !Number.isInteger(pick.kind) || !PIECES[pick.kind] || seen.has(pick.kind)) throw new RuleError("item", "Escolha de peças inválida.");
    if (!Number.isInteger(pick.count) || pick.count < 1 || !(state.bag[pick.kind][tier] >= pick.count)) throw new RuleError("count", "Você não tem tantas peças assim.");
    seen.add(pick.kind);
  }
  const rank = rankOf(picks[0].kind), needed = piecesToFuse(picks[0].kind);
  if (picks.some(({ kind }) => rankOf(kind) !== rank)) throw new RuleError("level", "As peças precisam ser do mesmo nível.");
  if (countPicks(picks) !== needed) throw new RuleError("count", `Junte ${needed} peças do mesmo nível e raridade.`);
  return rank;
}

/** `all`: depois das escolhidas, repete com as guardadas do nível enquanto der. */
export function mix(state: GameState, tier: Tier, picks: readonly Pick[], boost: number, all: boolean): MixResult {
  const rank = assertPicks(state, tier, picks), sample = sampleOf(rank), needed = piecesToFuse(sample);
  assertPrice(state, sample, tier, boost);
  const result: MixResult = { made: [], failed: 0, spent: 0 };
  let entering = picks;
  do {
    const success = tryFusion(state, sample, tier, boost);
    for (const { kind, count } of entering) state.bag[kind][tier] -= count; // dando certo ou não, as peças vão embora
    result.spent += fuseCost(sample, tier);
    if (success) {
      const kind = KINDS_AT[rank][Math.floor(nextRandom(state) * KINDS_AT[rank].length)];
      state.bag[kind][tier + 1]++;
      result.made.push(kind);
    } else result.failed++;
    entering = fillPicks(state.bag, rank, tier);
  } while (all && countPicks(entering) === needed && canPay(state, sample, tier, boost));
  return result;
}
