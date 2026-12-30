// O que o servidor mostra ao navegador: o estado sem a semente dos sorteios.
import { nextUnlock, type GameState, type Report } from "./state.js";

export type GameView = Omit<GameState, "seed" | "brewSeed" | "requests"> & { nextUnlock: number | null };

export interface GameResponse {
  ok: true;
  now: number;
  game: GameView | null;
  result?: unknown;
  /** O que aconteceu desde a resposta anterior. */
  report?: Report;
}

export function toView(state: GameState): GameView {
  const { seed: _seed, brewSeed: _brewSeed, requests: _requests, ...visible } = state;
  return { ...visible, nextUnlock: nextUnlock(state) };
}
