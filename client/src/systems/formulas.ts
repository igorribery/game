/**
 * Fórmulas Ashoria — TibiaWiki / Tibia fandom Formulae (completas).
 * @see https://www.tibiawiki.com.br/wiki/F%C3%B3rmula
 * @see https://tibia.fandom.com/wiki/Formulae
 * @see https://tibia.fandom.com/wiki/Magic_Level_Table
 *
 * ── Level / XP ──────────────────────────────────────────────────
 *   total XP p/ level x: (50/3)×(x³−6x²+17x−12)   [player.ts]
 *
 * ── Magic Level ─────────────────────────────────────────────────
 *   mana p/ +1.00 ML = 1600 × b^⌊ml⌋
 *   b: Knight/EK=3 · Paladin/RP=1.4 · Mage/Druid/MS/ED=1.1
 *
 * ── Skills combate ──────────────────────────────────────────────
 *   P = 50 × b^(skill−10)   hits p/ +1.00 skill
 *   Knight melee b=1.1 · Paladin melee b=1.2 · distance paladin b=1.1
 *   Mage/Druid melee b=1.8–2.0
 *
 * ── Corpo a corpo ───────────────────────────────────────────────
 *   max = 0.085 × fightFactor × Atk × Skill + Level/5
 *   hit ∈ [0, max] (média ~max/2); idle usa min≈20% max
 *   fightFactor: full=1 · balanced=0.75 · defense=0.5
 *
 * ── Distância ───────────────────────────────────────────────────
 *   min = round(Level/5)
 *   max = 0.09 × fightFactor × Atk × Skill + Level/5
 *
 * ── Magia / Cura ────────────────────────────────────────────────
 *   max = ⌊lvl×0.2⌋ + (mlvl×xMax) + yMax
 *   min = ⌊lvl×0.2⌋ + (mlvl×xMin) + yMin
 *
 * ── Armadura ────────────────────────────────────────────────────
 *   redução ∈ [⌊armor/2⌋ , armor]
 */

import { CLASSES, weaponSkillKey, normalizeFighting } from "../data/classes";
import { normalizeEquipment } from "../data/items";
import {
  canAffordArrow,
  getSelectedArrow,
} from "./combatSetup";

export const FIST_ATTACK = 7;

/** Fight mode (Tibia) */
export const FIGHT_MODE_FULL = 1.0;
export const FIGHT_MODE_BALANCED = 0.75;
export const FIGHT_MODE_DEFENSE = 0.5;

function rand(a: number, b: number) {
  return a + Math.random() * (b - a);
}

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

/** ⌊level × 0.2⌋ — termo comum em magias/cura */
export function levelTerm(level: number): number {
  return Math.floor(Math.max(1, Number(level) || 1) * 0.2);
}

export function getWeaponAttack(
  player: any,
  opts: { includeArrow?: boolean } = {}
): number {
  const includeArrow = opts.includeArrow !== false;
  const eq = normalizeEquipment(player?.equipment);
  const w = eq?.weapon;
  let atk = Number(w?.stats?.atk) || 0;
  if (includeArrow) {
    const arrow = getSelectedArrow(player);
    if (arrow && (player.level || 1) >= arrow.unlockLevel) {
      atk += Number(arrow.atk) || 0;
    }
  }
  if (atk > 0) return atk;
  return FIST_ATTACK;
}

export function hasAmmo(player: any): boolean {
  const arrow = getSelectedArrow(player);
  return canAffordArrow(player, arrow);
}

export function getArmor(player: any): number {
  const eq = normalizeEquipment(player?.equipment);
  let armor = 0;
  for (const slot of Object.keys(eq)) {
    const item = eq[slot];
    if (item?.stats?.def) armor += Number(item.stats.def) || 0;
  }
  return armor;
}

export function getShieldDefense(player: any): number {
  const eq = normalizeEquipment(player?.equipment);
  return Number(eq?.shield?.stats?.def) || 0;
}

export function getAttackSkill(player: any): { key: string; value: number } {
  const cls = CLASSES[player.classId];
  const f = normalizeFighting(player.fighting || cls?.startFighting, player.classId);
  let key: string;
  if (cls?.primarySkill === "magic") key = "magic";
  else if (cls?.primarySkill === "distance") key = "distance";
  else key = weaponSkillKey(player);
  let value = Number(f[key] ?? (key === "magic" ? 0 : 10)) || 0;
  if (key === "distance") {
    value = Math.max(value, Number(f.distance) || 0, Number(f.melee) || 0);
  }
  return { key, value };
}

/**
 * Corpo a corpo (wiki BR):
 *   max = 0.085 × fightFactor × Atk × Skill + Level/5
 */
export function physicalMaxDamage(
  weaponAtk: number,
  skill: number,
  level: number,
  opts: { distance?: boolean; fightMode?: number } = {}
): number {
  const atk = Math.max(1, Number(weaponAtk) || FIST_ATTACK);
  const sk = Math.max(0, Number(skill) || 0);
  const lv = Math.max(1, Number(level) || 1);
  const mode = opts.fightMode ?? FIGHT_MODE_FULL;
  const minPart = lv / 5;
  // Distance: 0.09 · factor · atk · skill + lvl/5
  // Melee:    0.085 · factor · atk · skill + lvl/5
  const factor = opts.distance ? 0.09 : 0.085;
  return factor * mode * atk * sk + minPart;
}

/** Distância: min = round(level/5) */
export function physicalMinDamage(
  level: number,
  maxDamage?: number,
  opts: { distance?: boolean } = {}
): number {
  const lv = Math.max(1, Number(level) || 1);
  if (opts.distance) {
    return Math.max(0, Math.round(lv / 5));
  }
  const floorMin = lv / 5;
  // melee wiki: hit de 0 a max; no idle usamos ~20% do max p/ legibilidade
  if (maxDamage != null && maxDamage > floorMin) {
    return Math.max(floorMin, maxDamage * 0.2);
  }
  return floorMin;
}

export function rollPhysicalDamage(opts: {
  weaponAtk: number;
  skill: number;
  level: number;
  skillMult?: number;
  distance?: boolean;
  fightMode?: number;
}): { dmg: number; min: number; max: number } {
  const mult = Math.max(0.05, opts.skillMult ?? 1);
  const maxRaw = physicalMaxDamage(opts.weaponAtk, opts.skill, opts.level, {
    distance: opts.distance,
    fightMode: opts.fightMode,
  });
  const max = Math.max(1, maxRaw * mult);
  const minRaw = physicalMinDamage(opts.level, max, {
    distance: opts.distance,
  });
  const min = Math.max(0, minRaw * (opts.distance ? 1 : mult));
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  const raw = rand(lo, hi);
  return {
    dmg: Math.max(1, Math.floor(raw)),
    min: Math.max(0, Math.floor(lo)),
    max: Math.max(1, Math.floor(hi)),
  };
}

/**
 * Magia — range min/max com coeficientes separados (wiki):
 *   max = ⌊lvl×0.2⌋ + ml×xMax + yMax
 *   min = ⌊lvl×0.2⌋ + ml×xMin + yMin
 */
export function magicDamageRange(opts: {
  level: number;
  magicLevel: number;
  xMax?: number;
  yMax?: number;
  xMin?: number;
  yMin?: number;
  /** legado: um só x/y → deriva min ~70% */
  x?: number;
  y?: number;
  mult?: number;
  base?: number;
}): { min: number; max: number } {
  const lvT = levelTerm(opts.level);
  const ml = Math.max(0, Number(opts.magicLevel) || 0);
  const xMax = opts.xMax ?? opts.x ?? opts.mult ?? 2.203;
  const yMax = opts.yMax ?? opts.y ?? opts.base ?? 13;
  const xMin = opts.xMin ?? (opts.xMax != null ? xMax * 0.64 : opts.x ?? 1.403);
  const yMin = opts.yMin ?? (opts.yMax != null ? yMax * 0.6 : opts.y ?? 8);
  const max = lvT + ml * xMax + yMax;
  const min = lvT + ml * xMin + yMin;
  return { min: Math.max(0, min), max: Math.max(0, max) };
}

export function rollMagicDamage(opts: {
  level: number;
  magicLevel: number;
  xMax?: number;
  yMax?: number;
  xMin?: number;
  yMin?: number;
  x?: number;
  y?: number;
  mult?: number;
  base?: number;
  minRatio?: number;
}): { dmg: number; min: number; max: number } {
  const { min, max } = magicDamageRange(opts);
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  return {
    dmg: Math.max(0, Math.floor(rand(lo, hi))),
    min: Math.max(0, Math.floor(lo)),
    max: Math.max(0, Math.floor(hi)),
  };
}

/**
 * Cura (wiki) — min e max com x/y próprios.
 * exura (LH): max 1.795/11 · min 1.4/8
 * exura gran (IH): max 5.59/35 · min 3.184/20
 * exura vita (UH): max 10/50 · min 5.72/35
 */
export function healRange(opts: {
  level: number;
  magicLevel?: number;
  xMax?: number;
  yMax?: number;
  xMin?: number;
  yMin?: number;
  x?: number;
  y?: number;
  skillMult?: number;
  base?: number;
  vocationBonus?: number;
}): { min: number; max: number } {
  const lvT = levelTerm(opts.level);
  const ml = Math.max(0, Number(opts.magicLevel) || 0);
  const voc = opts.vocationBonus ?? 1;
  const xMax = opts.xMax ?? opts.x ?? opts.skillMult ?? 1.795;
  const yMax = opts.yMax ?? opts.y ?? opts.base ?? 11;
  const xMin = opts.xMin ?? 1.4;
  const yMin = opts.yMin ?? 8;
  const max = (lvT + ml * xMax + yMax) * voc;
  const min = (lvT + ml * xMin + yMin) * voc;
  return { min: Math.max(1, min), max: Math.max(1, max) };
}

export function rollHeal(opts: {
  level: number;
  magicLevel?: number;
  xMax?: number;
  yMax?: number;
  xMin?: number;
  yMin?: number;
  x?: number;
  y?: number;
  skillMult?: number;
  base?: number;
  vocationBonus?: number;
  minRatio?: number;
}): number {
  const { min, max } = healRange(opts);
  return Math.max(1, Math.floor(rand(Math.min(min, max), Math.max(min, max))));
}

/**
 * Redução de armadura (wiki):
 *   minRed = ⌊armor / 2⌋
 *   maxRed = armor
 */
export function armorReductionRoll(armor: number): number {
  const A = Math.max(0, Math.floor(Number(armor) || 0));
  if (A <= 0) return 0;
  const minR = Math.floor(A / 2);
  const maxR = A;
  return rand(minR, maxR);
}

/**
 * Dano após armadura + shielding (player recebendo hit).
 * Shielding com escudo: reduz um pouco mais (soft).
 */
export function damageAfterDefense(
  rawDmg: number,
  armor: number,
  shielding: number,
  opts: { hasShield?: boolean } = {}
): number {
  let dmg = Math.max(0, Number(rawDmg) || 0);
  if (dmg <= 0) return 1;

  const red = armorReductionRoll(armor);
  dmg = Math.max(0, dmg - red);

  const sh = Math.max(0, Number(shielding) || 0);
  if (opts.hasShield !== false && sh > 0) {
    // shielding só conta de verdade com escudo; soft cap ~25%
    const shieldRed = Math.min(0.25, (sh / 100) * 0.5);
    dmg *= 1 - shieldRed;
  }

  return Math.max(1, Math.floor(dmg));
}

/** Monstro: redução por DEF (nunca zera hit válido). */
export function damageAfterMonsterDef(rawDmg: number, monsterDef: number): number {
  const raw = Math.max(0, Number(rawDmg) || 0);
  if (raw <= 0) return 0;
  const d = Math.max(0, Math.floor(Number(monsterDef) || 0));
  if (d <= 0) return Math.max(1, Math.floor(raw));
  const red = armorReductionRoll(d);
  return Math.max(1, Math.floor(raw - red));
}

export function applyCrit(
  dmg: number,
  critChance: number,
  critDamagePct: number
): { dmg: number; crit: boolean } {
  if (critChance > 0 && Math.random() * 100 < critChance) {
    const mult = 1 + Math.max(0, critDamagePct) / 100;
    return { dmg: Math.max(1, Math.round(dmg * mult)), crit: true };
  }
  return { dmg, crit: false };
}

/**
 * b de Magic Level (mana) — promotion como referência:
 *   EK=3 · RP=1.4 · MS/ED=1.1
 */
export function magicLevelManaConstant(classId: string): number {
  switch (classId) {
    case "warrior":
      return 3.0;
    case "paladin":
      return 1.4;
    case "mage":
    case "druid":
      return 1.1;
    default:
      return 1.1;
  }
}

/**
 * Constantes b de skills de luta (wiki).
 * Knight melee 1.1 · Paladin melee 1.2 · distance paladin 1.1
 * Druid melee 1.8 · Sorcerer 2.0
 */
export function vocationSkillConstant(
  classId: string,
  skillKey: string
): number {
  if (skillKey === "magic") return magicLevelManaConstant(classId);

  const tables: Record<string, Record<string, number>> = {
    warrior: {
      sword: 1.1,
      axe: 1.1,
      club: 1.1,
      melee: 1.1,
      distance: 1.4,
      shielding: 1.1,
      fist: 1.1,
    },
    paladin: {
      distance: 1.1,
      melee: 1.2,
      sword: 1.2,
      axe: 1.2,
      club: 1.2,
      shielding: 1.1,
      fist: 1.2,
    },
    mage: {
      // sorcerer
      shielding: 1.5,
      melee: 2.0,
      sword: 2.0,
      axe: 2.0,
      club: 2.0,
      distance: 2.0,
      fist: 2.0,
    },
    druid: {
      shielding: 1.5,
      melee: 1.8,
      sword: 1.8,
      axe: 1.8,
      club: 1.8,
      distance: 1.8,
      fist: 1.8,
    },
  };
  const t = tables[classId] || tables.warrior;
  return t[skillKey] ?? 1.5;
}

/** Mana p/ +1.00 ML: 1600 × b^⌊ml⌋ */
export function manaForNextMagicLevel(
  magicLevel: number,
  classId: string
): number {
  const ml = Math.max(0, Math.floor(Number(magicLevel) || 0));
  const b = magicLevelManaConstant(classId);
  const pow = Math.min(Math.pow(b, ml), 1e15);
  return Math.max(1, Math.floor(1600 * pow));
}

export function skillOffset(skillKey: string): number {
  if (skillKey === "magic") return 0;
  return 10;
}

/**
 * Pontos p/ +1.00 skill:
 *   Combat: 50 × b^(skill−10)
 *   Magic:  1600 × b^⌊ml⌋  (mana)
 */
export function pointsForNextSkillLevel(
  skillValue: number,
  classId: string,
  skillKey: string
): number {
  if (skillKey === "magic") {
    return manaForNextMagicLevel(skillValue, classId);
  }
  const b = vocationSkillConstant(classId, skillKey);
  const c = skillOffset(skillKey);
  const s = Math.floor(Math.max(c, skillValue));
  const exp = Math.max(0, s - c);
  const pow = Math.min(Math.pow(b, exp), 1e12);
  return Math.max(1, Math.floor(50 * pow));
}

/** Progresso p/ +0.01 (= P/100). */
export function triesForSkill(
  skillValue: number,
  classId: string = "warrior",
  skillKey: string = "sword"
): number {
  const full = pointsForNextSkillLevel(skillValue, classId, skillKey);
  if (skillKey === "magic") return Math.max(0.01, full / 100);
  return Math.max(0.25, full / 100);
}

export function getSkillTrainRate(player: any, skillKey: string): number {
  let rate = 1;
  const eq = player?.equipment;
  if (!eq || typeof eq !== "object") return rate;
  for (const slot of Object.keys(eq)) {
    const st = eq[slot]?.stats;
    if (!st) continue;
    if (st.skillRate) rate += Number(st.skillRate) / 100;
    const keyMap: Record<string, string> = {
      sword: "skillRateSword",
      axe: "skillRateAxe",
      club: "skillRateClub",
      distance: "skillRateDistance",
      magic: "skillRateMagic",
      shielding: "skillRateShielding",
    };
    const specific = keyMap[skillKey];
    if (specific && st[specific]) rate += Number(st[specific]) / 100;
  }
  return Math.max(0.1, rate);
}

/** Range de dano do tiro da wand/rod equipada (fixo do item). */
export function getWandShotRange(player: any): {
  min: number;
  max: number;
  manaPerShot: number;
  element: string;
} {
  const eq = normalizeEquipment(player?.equipment);
  const w = eq?.weapon;
  const wt = String(w?.weaponType || "").toLowerCase();
  const isRod = wt === "rod" || player?.classId === "druid";
  const loRaw = w?.dmgMin != null ? Number(w.dmgMin) : 2;
  const hiRaw = w?.dmgMax != null ? Number(w.dmgMax) : 5;
  const lo = Math.max(0, Math.floor(Number.isFinite(loRaw) ? loRaw : 2));
  const hi = Math.max(lo, Math.floor(Number.isFinite(hiRaw) ? hiRaw : 5));
  return {
    min: lo,
    max: hi,
    manaPerShot: Math.max(1, Math.floor(Number(w?.manaPerShot) || 1)),
    element: w?.element || (isRod ? "ice" : "fire"),
  };
}

export function previewPhysicalRange(player: any): {
  min: number;
  max: number;
  skillKey: string;
} {
  const { key, value } = getAttackSkill(player);
  if (key === "magic") {
    // Ataque básico = tiro da wand/rod (range fixo do item), não fórmula de strike
    const r = getWandShotRange(player);
    return {
      min: r.min,
      max: r.max,
      skillKey: key,
    };
  }
  const isDist = key === "distance";
  let sk = value;
  if (isDist) {
    const f = normalizeFighting(player.fighting, player.classId);
    sk = Math.max(value, Number(f.distance) || 0, Number(f.melee) || 0);
  }
  const max = physicalMaxDamage(getWeaponAttack(player), sk, player.level || 1, {
    distance: isDist,
  });
  const min = physicalMinDamage(player.level || 1, max, { distance: isDist });
  return {
    min: Math.max(0, Math.floor(min)),
    max: Math.max(1, Math.floor(max)),
    skillKey: key,
  };
}
