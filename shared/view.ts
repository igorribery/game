// O que o servidor mostra ao navegador: o estado sem a semente dos sorteios e sem o que há nos baús fechados.
import { closed, type ClosedChest } from "./chests.js";
import { nextUnlock, type GameState, type Report } from "./state.js";

export type GameView = Omit<GameState, "seed" | "brewSeed" | "requests" | "bossChests"> & { nextUnlock: number | null; bossChests: ClosedChest[] };

export interface GameResponse {
  ok: true;
  now: number;
  game: GameView | null;
  result?: unknown;
  /** O que aconteceu desde a resposta anterior. */
  report?: Report;
}

export function toView(state: GameState): GameView {
  const { seed: _seed, brewSeed: _brewSeed, requests: _requests, bossChests, ...visible } = state;
  return { ...visible, bossChests: bossChests.map(closed), nextUnlock: nextUnlock(state) };
}
