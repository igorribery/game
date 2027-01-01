// Os baús dos bosses e dos chefes: a peça já sai sorteada na vitória e fica escondida até o jogador abrir. No de varinhas, o jogador escolhe.
import { dropOdds } from "./advance.js";
import { FIRST_WANDS, isDifficulty, oddsOf, type BossId, type Difficulty } from "./bosses.js";
import { PIECES, type Kind, type Tier, type WandId } from "./catalog.js";
import { huntById, type HuntId } from "./dungeons.js";
import { RuleError, type BossChest, type ChestSource, type GameState } from "./state.js";
import { trainable } from "./wands.js";

/** O que se vê do baú fechado: de quem veio e o nível da peça. */
export interface ClosedChest {
  from: ChestSource;
  level: number;
}
export const closed = ({ from, kind }: BossChest): ClosedChest => ({ from, level: PIECES[kind].level });

/** O chefe da aba Chefes que deu o baú, ou nulo se veio de uma masmorra. */
export function invokedBy(from: ChestSource): { boss: BossId; difficulty: Difficulty } | null {
  const [boss, difficulty] = from.split(":");
  return isDifficulty(difficulty) ? { boss: boss as BossId, difficulty } : null;
}
/** A masmorra de onde o baú veio. `captain`: do chefe de um andar, e não do boss. */
export function foundIn(from: ChestSource): { hunt: HuntId; captain: boolean } {
  const [hunt, who] = from.split(":");
  return { hunt: hunt as HuntId, captain: who === "captain" };
}

/** Peso de cada raridade no baú. */
export function chestOdds(from: ChestSource): readonly number[] {
  const invoked = invokedBy(from);
  if (invoked) return oddsOf(invoked.boss, invoked.difficulty);
  const { hunt, captain } = foundIn(from);
  return dropOdds(huntById(hunt), captain ? "hunt" : "boss");
}

/** Abre um baú igual ao pedido, ou todos de uma vez. As peças vão para o inventário, da mais rara para a mais comum. */
export function openChests(state: GameState, { from, level, all }: { from?: unknown; level?: unknown; all?: unknown }): { kind: Kind; tier: Tier }[] {
  const first = state.bossChests.findIndex((chest) => chest.from === from && closed(chest).level === level);
  const opened = all === true ? state.bossChests.splice(0) : first < 0 ? [] : state.bossChests.splice(first, 1);
  if (!opened.length) throw new RuleError("chest", "Você não tem esse baú.");
  for (const { kind, tier } of opened) state.bag[kind][tier]++;
  return opened.map(({ kind, tier }) => ({ kind, tier })).sort((a, b) => b.tier - a.tier || a.kind - b.kind);
}

/** Abre um baú de varinhas deste tamanho com as escolhidas, que podem repetir. */
export function openWandChest(state: GameState, size: number, picks: WandId[]): WandId[] {
  if (!Number.isInteger(size) || !state.wandChests[size]) throw new RuleError("chest", "Você não tem esse baú.");
  if (!Array.isArray(picks) || picks.length !== FIRST_WANDS) throw new RuleError("count", `Escolha ${FIRST_WANDS} varinhas.`);
  const allowed = trainable(state);
  if (!picks.every((id) => allowed.includes(id))) throw new RuleError("skill", "Nenhum herói seu treina essa maestria.");
  state.wandChests[size]--;
  for (const id of picks) state.wands[id][size]++;
  return picks;
}
