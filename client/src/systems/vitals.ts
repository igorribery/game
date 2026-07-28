/**
 * Fórmulas Tibia — HP / Mana / Capacity + regen (promotion).
 * @see https://www.tibiawiki.com.br/wiki/F%C3%B3rmula
 * @see https://tibia.fandom.com/wiki/Formulae
 *
 * Ashoria: vocação desde o level 1 (sem Rook/Oracle).
 * Ganhos por level = tabela de vocação (promotion não altera +HP/+MP/+Cap).
 *
 * HP (L≥1, constante por level):
 *   Knight:     +15 → 5×(3×L + 13) = 15L + 65   · L1=80 · L8=185
 *   Paladin:    +10 → 5×(2×L + 21) = 10L + 105  · L1=115 · L8=185
 *   Mage/Druid: +5  → 5×(L + 29)   = 5L + 145   · L1=150 · L8=185
 *
 * Mana:
 *   Tibia oficial mage = 30L−150 (L1 negativo → floor 5) — rook sem mana.
 *   Aqui: +por level da tabela, base L1 jogável (casta strike 1×):
 *   Knight:     +5  → 5×(L + 10) = 5L + 50      · L1=55 · L8=90
 *   Paladin:    +15 → 15×(L−1) + 30             · L1=30 · L8=135
 *   Mage/Druid: +30 → 30×(L−1) + 30             · L1=30 · L8=240
 *
 * Capacidade (oz) — fórmula Tibia:
 *   Knight:     +25 → 5×(5L + 54) = 25L + 270
 *   Paladin:    +20 → 10×(2L + 31) = 20L + 310
 *   Mage/Druid: +10 → 10×(L + 39)  = 10L + 390
 *
 * Regen (sempre promotion):
 *   MS/ED: 1 HP / 12s · 2 Mana / 2s
 *   RP:    1 HP / 6s  · 2 Mana / 3s
 *   EK:    1 HP / 4s  · 2 Mana / 6s
 */

export type VocationId = "warrior" | "paladin" | "mage" | "druid";

export function getCapacityMax(classId: string, level: number): number {
  const L = Math.max(1, Math.floor(Number(level) || 1));
  switch (classId) {
    case "warrior":
      return 5 * (5 * L + 54);
    case "paladin":
      return 10 * (2 * L + 31);
    case "mage":
    case "druid":
      return 10 * (L + 39);
    default:
      return 10 * (L + 39);
  }
}

/** CAP ganho por level (UI). */
export function capPerLevel(classId: string): number {
  switch (classId) {
    case "warrior":
      return 25;
    case "paladin":
      return 20;
    case "mage":
    case "druid":
      return 10;
    default:
      return 10;
  }
}

export function hpPerLevel(classId: string): number {
  switch (classId) {
    case "warrior":
      return 15;
    case "paladin":
      return 10;
    case "mage":
    case "druid":
      return 5;
    default:
      return 5;
  }
}

export function manaPerLevel(classId: string): number {
  switch (classId) {
    case "warrior":
      return 5;
    case "paladin":
      return 15;
    case "mage":
    case "druid":
      return 30;
    default:
      return 30;
  }
}

export function getHpMaxBase(classId: string, level: number): number {
  const L = Math.max(1, Math.floor(Number(level) || 1));
  switch (classId) {
    case "warrior":
      return 5 * (3 * L + 13);
    case "paladin":
      return 5 * (2 * L + 21);
    case "mage":
    case "druid":
      return 5 * (L + 29);
    default:
      return 5 * (L + 29);
  }
}

/**
 * Mana máxima base (sem itens).
 * Mage L1 = 30 (não o floor 5 da fórmula 30L−150 do Tibia em “level 1 teórico”).
 */
export function getManaMaxBase(classId: string, level: number): number {
  const L = Math.max(1, Math.floor(Number(level) || 1));
  switch (classId) {
    case "warrior":
      // Tibia: 5×(L+10) · +5/lv · L1=55 · L8=90
      return 5 * (L + 10);
    case "paladin":
      // +15/lv · L1=30 (jogável; fórmula 15L−30 daria L1 negativo)
      return 15 * (L - 1) + 30;
    case "mage":
    case "druid":
      // +30/lv · L1=30 (1× Flame/Ice Strike 20 mana + wand)
      return 30 * (L - 1) + 30;
    default:
      return 30 * (L - 1) + 30;
  }
}

/**
 * Regen com promotion (HP e Mana por segundo).
 * Intervalos da wiki / tabela de vocação (promoted).
 */
export function getVitalsRegenPerSecond(classId: string): {
  hp: number;
  mana: number;
} {
  switch (classId) {
    case "warrior":
      // EK: 1 HP / 4s · 2 Mana / 6s
      return { hp: 1 / 4, mana: 2 / 6 };
    case "paladin":
      // RP: 1 HP / 6s · 2 Mana / 3s
      return { hp: 1 / 6, mana: 2 / 3 };
    case "mage":
    case "druid":
      // MS/ED: 1 HP / 12s · 2 Mana / 2s
      return { hp: 1 / 12, mana: 2 / 2 };
    default:
      return { hp: 1 / 12, mana: 1 / 2 };
  }
}
