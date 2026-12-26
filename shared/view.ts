// O que o servidor mostra ao navegador: o estado sem a semente dos sorteios.
import { nextUnlock, type GameState } from "./state.js";

export type GameView = Omit<GameState, "seed" | "requests"> & { nextUnlock: number | null };

export interface GameResponse {
  ok: true;
  now: number;
  game: GameView | null;
  result?: unknown;
}

export function toView(state: GameState): GameView {
  const { seed: _seed, requests: _requests, ...visible } = state;
  return { ...visible, nextUnlock: nextUnlock(state) };
}
