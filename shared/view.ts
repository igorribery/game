// O que o servidor mostra ao navegador: o estado sem a semente dos sorteios e sem o que há nos baús fechados.
import { closed, type ClosedChest } from "./chests.js";
import type { Mail } from "./market.js";
import { type GameState, type Report } from "./state.js";

export type GameView = Omit<GameState, "seed" | "brewSeed" | "requests" | "bossChests" | "held"> & { bossChests: ClosedChest[]; held?: Omit<NonNullable<GameState["held"]>, "seed"> };

export interface GameResponse {
  ok: true;
  now: number;
  game: GameView | null;
  result?: unknown;
  /** O que aconteceu desde a resposta anterior. */
  report?: Report;
  /** O que o mercado entregou desde a resposta anterior. Ausente quando não chegou nada. */
  mail?: Mail[];
}

export function toView(state: GameState): GameView {
  const { seed: _seed, brewSeed: _brewSeed, requests: _requests, bossChests, held, ...visible } = state;
  return { ...visible, ...(held && { held: { fighters: held.fighters, shielded: held.shielded } }), bossChests: bossChests.map(closed) };
}
