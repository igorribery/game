// Contas e baús no formato que versões antigas gravavam, para testar a conversão.
import { advance } from "../../shared/advance.js";
import type { ClassId } from "../../shared/catalog.js";
import { newGame, type GameState } from "../../shared/state.js";

/** Até a versão 21, a Forja também tinha fila, e o baú contava as peças que saíam dela. */
export const withOldWork = (game: GameState): any => ({
  ...game, work: { place: "forge", queues: { forge: [], alchemy: [] }, elapsed: { forge: 0, alchemy: 0 }, skills: game.work.skills, clock: game.work.clock },
});
export const oldGame = (cls: ClassId, now: number, seed: number): any => withOldWork(newGame(cls, now, seed));
export const oldReport = (cls: ClassId, now: number, seed: number, time: number): any => {
  const { rested: _rested, ...report } = advance(newGame(cls, now, seed), time);
  return { ...report, capped: true, made: report.items.map((tiers) => tiers.map(() => 0)) };
};
