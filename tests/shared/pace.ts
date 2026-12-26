import assert from "node:assert/strict";
import type { ClassId } from "../../shared/catalog.js";
import { runBot } from "./player-bot.js";

const SEEDS = 11;
const median = (values: number[]) => values.sort((a, b) => a - b)[values.length >> 1];

/** Compara a mediana de vários jogadores simulados com os limites, em dias. */
export function checkPace(days: number, solo: ClassId | undefined, limits: Record<string, [number, number]>): void {
  const runs = Array.from({ length: SEEDS }, (_, i) => runBot({ seed: i * 7919 + 1, days, solo }));
  const rows = Object.entries(limits).map(([key, [min, max]]) => ({ key, min, max, got: median(runs.map((r) => r[key] ?? Infinity)) }));
  const off = rows.filter((r) => r.got < r.min || r.got > r.max);
  assert.deepEqual(off, []);
}

/** 25% para cima ou para baixo da meta da seção 6 do desenho. */
export const around = (goal: number): [number, number] => [goal * 0.75, goal * 1.25];
