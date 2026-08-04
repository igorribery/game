/**
 * Bless System — 7 Tibia-style blessings.
 *
 * 5 regulares (NPC nos templos) + 2 enhanced (PvP/enhanced).
 * Cada bless custa ouro baseado no level.
 * Com as 7 ativas, o boneco NÃO perde nada ao morrer (full bless).
 *
 * Tipo Tibia:
 *  - Regular: custo = max(2000, level × 1000)
 *  - Enhanced: custo = max(2000, level × 5000)
 */

export interface BlessDef {
  id: string;
  name: string;
  icon: string;
  description: string;
  /** "regular" | "enhanced" */
  tier: "regular" | "enhanced";
  /** Multiplicador aplicado ao custo base (level × costPerLevel) */
  costPerLevel: number;
  /** Custo mínimo em ouro */
  minCost: number;
  /** Bônus individual (aplicado mesmo sem full bless) */
  bonus?: string;
}

export const BLESSINGS: BlessDef[] = [
  {
    id: "wisdom",
    name: "Blessing of Wisdom",
    icon: "🧠",
    description: "Protege contra perda de XP e skills ao morrer.",
    tier: "regular",
    costPerLevel: 1000,
    minCost: 2000,
    bonus: "−8% XP/skill loss on death",
  },
  {
    id: "spark",
    name: "Spark of the Phoenix",
    icon: "🔥",
    description: "A chama da fênix reduz a perda de itens e gold.",
    tier: "regular",
    costPerLevel: 1000,
    minCost: 2000,
    bonus: "−8% gold drop on death",
  },
  {
    id: "embers",
    name: "The Embrace of Embers",
    icon: "💨",
    description: "Protege seu equipamento contra maldições da morte.",
    tier: "regular",
    costPerLevel: 1000,
    minCost: 2000,
    bonus: "−8% equipment loss on death",
  },
  {
    id: "solitude",
    name: "Blessing of the Solitude",
    icon: "🌿",
    description: "A solidão do caminho te fortalece contra a morte.",
    tier: "regular",
    costPerLevel: 1000,
    minCost: 2000,
    bonus: "−8% total death penalty",
  },
  {
    id: "spiritual",
    name: "Spiritual Shielding",
    icon: "🛡️",
    description: "Um escudo espiritual que absorve parte da penalidade.",
    tier: "regular",
    costPerLevel: 1000,
    minCost: 2000,
    bonus: "−8% total death penalty",
  },
  {
    id: "heart",
    name: "Heart of the Mountain",
    icon: "💎",
    description: "Bênção avançada — reduz bastante as perdas ao morrer.",
    tier: "enhanced",
    costPerLevel: 5000,
    minCost: 2000,
    bonus: "−20% total death penalty",
  },
  {
    id: "blood",
    name: "Blood of the Ancients",
    icon: "🩸",
    description: "O sangue dos deuses antigos corre em suas veias.",
    tier: "enhanced",
    costPerLevel: 5000,
    minCost: 2000,
    bonus: "−20% total death penalty",
  },
];

/** Total de blesses para full protection */
export const BLESS_COUNT = BLESSINGS.length; // 7

/**
 * Custo individual de uma bless baseado no level.
 * Tibia formula: max(minCost, level × costPerLevel)
 */
export function blessCost(level: number, bless: BlessDef): number {
  return Math.max(bless.minCost, Math.floor(level * bless.costPerLevel));
}

/**
 * Custo total para comprar todas as blesses de uma vez.
 */
export function totalBlessCost(level: number): number {
  return BLESSINGS.reduce((sum, b) => sum + blessCost(level, b), 0);
}

/**
 * Redução da penalidade de morte por bless ativa.
 * Cada regular = −8%, cada enhanced = −20%.
 * Full 7 bless = 0% de penalidade (100% reduction).
 *
 * Retorna fração de 0 a 1 (0 = sem proteção, 1 = proteção total).
 */
export function blessDeathProtection(activeBlessIds: string[]): number {
  if (!activeBlessIds?.length) return 0;

  let total = 0;
  for (const id of activeBlessIds) {
    const def = BLESSINGS.find((b) => b.id === id);
    if (!def) continue;
    total += def.tier === "enhanced" ? 0.20 : 0.08;
  }

  return Math.min(1, total);
}
