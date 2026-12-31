// Os baús dos bosses: a peça já sai sorteada na vitória e fica escondida até o jogador abrir.
import { dropOdds } from "./advance.js";
import { oddsOf, type BossId, type Difficulty } from "./bosses.js";
import { PIECES, type Kind, type Tier } from "./catalog.js";
import { huntById, type HuntId } from "./dungeons.js";
import { RuleError, type BossChest, type ChestSource, type GameState } from "./state.js";

/** O que se vê do baú fechado: de quem veio e o nível da peça. */
export interface ClosedChest {
  from: ChestSource;
  level: number;
}
export const closed = ({ from, kind }: BossChest): ClosedChest => ({ from, level: PIECES[kind].level });

/** O chefe da aba Chefes que deu o baú, ou nulo se foi o boss de uma masmorra. */
export function invokedBy(from: ChestSource): { boss: BossId; difficulty: Difficulty } | null {
  const [boss, difficulty] = from.split(":");
  return difficulty ? { boss: boss as BossId, difficulty: difficulty as Difficulty } : null;
}

/** Peso de cada raridade no baú. */
export function chestOdds(from: ChestSource): readonly number[] {
  const invoked = invokedBy(from);
  return invoked ? oddsOf(invoked.boss, invoked.difficulty) : dropOdds(huntById(from as HuntId), "boss");
}

/** Abre um baú igual ao pedido, ou todos de uma vez. As peças vão para o inventário, da mais rara para a mais comum. */
export function openChests(state: GameState, { from, level, all }: { from?: unknown; level?: unknown; all?: unknown }): { kind: Kind; tier: Tier }[] {
  const first = state.bossChests.findIndex((chest) => chest.from === from && closed(chest).level === level);
  const opened = all === true ? state.bossChests.splice(0) : first < 0 ? [] : state.bossChests.splice(first, 1);
  if (!opened.length) throw new RuleError("chest", "Você não tem esse baú.");
  for (const { kind, tier } of opened) state.bag[kind][tier]++;
  return opened.map(({ kind, tier }) => ({ kind, tier })).sort((a, b) => b.tier - a.tier || a.kind - b.kind);
}
