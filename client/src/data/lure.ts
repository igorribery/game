/**
 * Lure — quantos monstros ao redor (estilo Tibia Global box).
 * 8 SQMs ao redor do player; respawn só nesses tiles.
 */

export type LureOption = {
  id: string;
  min: number;
  max: number;
  label: string;
};

export const LURE_OPTIONS: LureOption[] = [
  { id: "1-2", min: 1, max: 2, label: "1–2" },
  { id: "2-3", min: 2, max: 3, label: "2–3" },
  { id: "3-4", min: 3, max: 4, label: "3–4" },
  { id: "4-5", min: 4, max: 5, label: "4–5" },
  { id: "5-6", min: 5, max: 6, label: "5–6" },
  { id: "6-7", min: 6, max: 7, label: "6–7" },
  { id: "7-8", min: 7, max: 8, label: "7–8" },
];

export const DEFAULT_LURE_ID = "1-2";

/** 8 SQMs ao redor (centro = player)
 *  0 1 2
 *  3 P 4
 *  5 6 7
 */
export const SQM_OFFSETS = [
  { dx: -1, dy: -1 }, // 0 NW
  { dx: 0, dy: -1 }, // 1 N
  { dx: 1, dy: -1 }, // 2 NE
  { dx: -1, dy: 0 }, // 3 W
  { dx: 1, dy: 0 }, // 4 E
  { dx: -1, dy: 1 }, // 5 SW
  { dx: 0, dy: 1 }, // 6 S
  { dx: 1, dy: 1 }, // 7 SE
] as const;

export function getLureOption(id: string | null | undefined): LureOption {
  return LURE_OPTIONS.find((o) => o.id === id) || LURE_OPTIONS[0];
}

export function normalizeLureId(id: string | null | undefined): string {
  return getLureOption(id).id;
}

/** Máx do range (UI / header). */
export function lureTargetCount(lureId: string | null | undefined): number {
  return Math.min(8, getLureOption(lureId).max);
}

/**
 * Sorteia tamanho da wave: 50% min · 50% max.
 * Ex.: 1–2 → 1 ou 2 · 3–4 → 3 ou 4.
 */
export function rollLurePackSize(lureId: string | null | undefined): number {
  const o = getLureOption(lureId);
  const n = Math.random() < 0.5 ? o.min : o.max;
  return Math.min(8, Math.max(1, n));
}

/** @deprecated use rollLurePackSize */
export function rollInitialLureCount(lureId: string | null | undefined): number {
  return rollLurePackSize(lureId);
}
