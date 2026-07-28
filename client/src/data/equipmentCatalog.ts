/**
 * Catálogo de equipamentos — foco level 1–20.
 * 2 itens por tipo (inspiração Tibia / tibiawiki).
 * ATK de arma alimenta a fórmula: max = atk × skill × 0.05 + level × 0.2
 * Exercise weapons: data/exerciseWeapons.ts (só loja).
 */

import { buildExerciseCatalogEntries } from "./exerciseWeapons";

export type WeaponType = "sword" | "axe" | "club" | "distance" | "wand" | "rod";

export type MagicElement =
  | "fire"
  | "ice"
  | "energy"
  | "earth"
  | "death"
  | "holy"
  | "physical";

export type EquipDef = {
  id: string;
  name: string;
  icon: string;
  slot:
    | "weapon"
    | "shield"
    | "helmet"
    | "armor"
    | "legs"
    | "boots"
    | "amulet"
    | "ring";
  /** tipo de arma (só weapon) — define skill de combate */
  weaponType?: WeaponType;
  level: number;
  rarity: "common" | "uncommon" | "rare";
  stats: Record<string, number>;
  price: number;
  sell: number;
  /** classes que preferem / podem usar bem */
  prefs: string[];
  desc: string;
  /** nível de monstro mínimo para dropar (loot) */
  dropMin?: number;
  dropMax?: number;
  /** se true, só loja (exercise), não dropa */
  shopOnly?: boolean;
  /** peso em oz (Tibia). Se omitido, usa default do slot. */
  weight?: number;
  /**
   * Wand/Rod estilo Tibia: tiro elemental fixo por turno.
   * Não usam stats.atk (+ATK fake) nem stats.mana (+pool).
   * dmgMin–dmgMax = range de dano do tiro · manaPerShot = custo por ataque.
   */
  dmgMin?: number;
  dmgMax?: number;
  manaPerShot?: number;
  element?: MagicElement;
  /** alcance em sqm (info / futuro) */
  range?: number;
  /** varinha de treino */
  exercise?: boolean;
  exerciseKind?: string;
  exerciseSkill?: string;
  charges?: number;
  maxCharges?: number;
  durationMin?: number;
};

/** Peso padrão por slot (oz) quando o item não define. */
export const DEFAULT_WEIGHT: Record<string, number> = {
  weapon: 45,
  shield: 40,
  helmet: 22,
  armor: 80,
  legs: 35,
  boots: 10,
  amulet: 5,
  ring: 1,
};

export function getEquipWeight(def: {
  slot?: string;
  weight?: number;
  stats?: any;
}): number {
  if (def?.weight != null && Number(def.weight) >= 0) return Number(def.weight);
  return DEFAULT_WEIGHT[def?.slot || ""] ?? 10;
}

/** 2 de cada tipo de arma + 2 por slot de set (early game). */
export const EQUIPMENT_CATALOG: EquipDef[] = [
  // ─── SWORD (2) ───
  {
    id: "sword",
    name: "Sword",
    icon: "🗡️",
    slot: "weapon",
    weaponType: "sword",
    level: 0,
    rarity: "common",
    stats: { atk: 14 },
    price: 25,
    sell: 8,
    weight: 35,
    prefs: ["warrior"],
    desc: "Espada básica · Sword Fighting",
    dropMin: 0,
    dropMax: 12,
  },
  {
    id: "spike_sword",
    name: "Spike Sword",
    icon: "🗡️",
    slot: "weapon",
    weaponType: "sword",
    level: 12,
    rarity: "uncommon",
    stats: { atk: 24 },
    price: 220,
    sell: 70,
    weight: 50,
    prefs: ["warrior"],
    desc: "Espada cravada · ATK 24 · Lv.12+",
    dropMin: 8,
    dropMax: 20,
  },

  // ─── AXE (2) ───
  {
    id: "hatchet",
    name: "Hatchet",
    icon: "🪓",
    slot: "weapon",
    weaponType: "axe",
    level: 0,
    rarity: "common",
    stats: { atk: 15 },
    price: 30,
    sell: 10,
    weight: 35,
    prefs: ["warrior"],
    desc: "Machadinha · Axe Fighting",
    dropMin: 0,
    dropMax: 12,
  },
  {
    id: "battle_axe",
    name: "Battle Axe",
    icon: "🪓",
    slot: "weapon",
    weaponType: "axe",
    level: 12,
    rarity: "uncommon",
    stats: { atk: 25 },
    price: 240,
    sell: 75,
    weight: 80,
    prefs: ["warrior"],
    desc: "Machado de batalha · ATK 25 · Lv.12+",
    dropMin: 8,
    dropMax: 20,
  },

  // ─── CLUB (2) ───
  {
    id: "club",
    name: "Club",
    icon: "🔨",
    slot: "weapon",
    weaponType: "club",
    level: 0,
    rarity: "common",
    stats: { atk: 13 },
    price: 20,
    sell: 7,
    weight: 25,
    prefs: ["warrior"],
    desc: "Clava simples · Club Fighting",
    dropMin: 0,
    dropMax: 12,
  },
  {
    id: "morning_star",
    name: "Morning Star",
    icon: "🔨",
    slot: "weapon",
    weaponType: "club",
    level: 12,
    rarity: "uncommon",
    stats: { atk: 25 },
    price: 230,
    sell: 72,
    weight: 54,
    prefs: ["warrior"],
    desc: "Maça estrela · ATK 25 · Lv.12+",
    dropMin: 8,
    dropMax: 20,
  },

  // ─── DISTANCE / BOW (2) ───
  {
    id: "bow",
    name: "Bow",
    icon: "🏹",
    slot: "weapon",
    weaponType: "distance",
    level: 0,
    rarity: "common",
    stats: { atk: 18 },
    price: 50,
    sell: 15,
    weight: 31,
    prefs: ["paladin"],
    desc: "Arco · Distance Fighting",
    dropMin: 0,
    dropMax: 12,
  },
  {
    id: "elvish_bow",
    name: "Elvish Bow",
    icon: "🏹",
    slot: "weapon",
    weaponType: "distance",
    level: 12,
    rarity: "uncommon",
    stats: { atk: 28 },
    price: 280,
    sell: 90,
    weight: 39,
    prefs: ["paladin"],
    desc: "Arco élfico · ATK 28 · Lv.12+",
    dropMin: 8,
    dropMax: 20,
  },

  // Flechas: hotbar do paladin (data/arrows.ts) — infinitas, gold/tiro

  // ─── WAND (2) — sorcerer · tiro elemental (nomes Ashoria, não Tibia) ───
  {
    id: "wand_ember",
    name: "Wand Ember",
    icon: "🪄",
    slot: "weapon",
    weaponType: "wand",
    level: 0,
    rarity: "common",
    stats: {},
    dmgMin: 2,
    dmgMax: 5,
    manaPerShot: 1,
    element: "fire",
    range: 3,
    price: 45,
    sell: 12,
    weight: 19,
    prefs: ["mage"],
    desc: "Wand inicial · fogo 2–5 · 1 mana/tiro · alcance 3",
    dropMin: 0,
    dropMax: 12,
  },
  {
    id: "wand_pyre",
    name: "Wand Pyre",
    icon: "🪄",
    slot: "weapon",
    weaponType: "wand",
    level: 8,
    rarity: "uncommon",
    stats: {},
    dmgMin: 12,
    dmgMax: 15,
    manaPerShot: 2,
    element: "fire",
    range: 3,
    price: 260,
    sell: 85,
    weight: 23,
    prefs: ["mage"],
    desc: "Wand de fogo · 12–15 · 2 mana/tiro · Lv.8+",
    dropMin: 6,
    dropMax: 20,
  },

  // ─── ROD (2) — druid · tiro elemental ───
  {
    id: "rod_frost",
    name: "Rod Frost",
    icon: "🌿",
    slot: "weapon",
    weaponType: "rod",
    level: 0,
    rarity: "common",
    stats: {},
    dmgMin: 2,
    dmgMax: 5,
    manaPerShot: 1,
    element: "ice",
    range: 3,
    price: 45,
    sell: 12,
    weight: 19,
    prefs: ["druid"],
    desc: "Rod inicial · gelo 2–5 · 1 mana/tiro · alcance 3",
    dropMin: 0,
    dropMax: 12,
  },
  {
    id: "rod_hail",
    name: "Rod Hail",
    icon: "🌙",
    slot: "weapon",
    weaponType: "rod",
    level: 8,
    rarity: "uncommon",
    stats: {},
    dmgMin: 12,
    dmgMax: 15,
    manaPerShot: 2,
    element: "ice",
    range: 3,
    price: 270,
    sell: 88,
    weight: 23,
    prefs: ["druid"],
    desc: "Rod de gelo · 12–15 · 2 mana/tiro · Lv.8+",
    dropMin: 6,
    dropMax: 20,
  },

  // ─── SHIELD (2) ───
  {
    id: "wooden_shield",
    name: "Wooden Shield",
    icon: "🛡️",
    slot: "shield",
    level: 0,
    rarity: "common",
    stats: { def: 14 },
    price: 15,
    sell: 5,
    weight: 40,
    prefs: ["warrior"],
    desc: "Escudo de madeira · +14 DEF",
    dropMin: 0,
    dropMax: 14,
  },
  {
    id: "brass_shield",
    name: "Brass Shield",
    icon: "🛡️",
    slot: "shield",
    level: 10,
    rarity: "uncommon",
    stats: { def: 22, hp: 10 },
    price: 150,
    sell: 45,
    weight: 50,
    prefs: ["warrior"],
    desc: "Escudo de bronze · +22 DEF · Lv.10+",
    dropMin: 6,
    dropMax: 20,
  },

  // ─── HELMET (2) ───
  {
    id: "leather_helmet",
    name: "Leather Helmet",
    icon: "🪖",
    slot: "helmet",
    level: 0,
    rarity: "common",
    stats: { def: 4, hp: 5 },
    price: 20,
    sell: 6,
    weight: 22,
    prefs: [],
    desc: "Capacete de couro",
    dropMin: 0,
    dropMax: 14,
  },
  {
    id: "chain_helmet",
    name: "Chain Helmet",
    icon: "⛑️",
    slot: "helmet",
    level: 10,
    rarity: "uncommon",
    stats: { def: 8, hp: 12 },
    price: 140,
    sell: 40,
    weight: 42,
    prefs: ["warrior", "paladin"],
    desc: "Elmo de malha · Lv.10+",
    dropMin: 6,
    dropMax: 20,
  },

  // ─── ARMOR (2) ───
  {
    id: "leather_armor",
    name: "Leather Armor",
    icon: "🦺",
    slot: "armor",
    level: 0,
    rarity: "common",
    stats: { def: 6, hp: 15 },
    price: 40,
    sell: 12,
    weight: 60,
    prefs: [],
    desc: "Armadura de couro",
    dropMin: 0,
    dropMax: 14,
  },
  {
    id: "chain_armor",
    name: "Chain Armor",
    icon: "🛡️",
    slot: "armor",
    level: 10,
    rarity: "uncommon",
    stats: { def: 12, hp: 30 },
    price: 200,
    sell: 60,
    weight: 100,
    prefs: ["warrior", "paladin"],
    desc: "Cota de malha · Lv.10+",
    dropMin: 6,
    dropMax: 20,
  },

  // ─── LEGS (2) ───
  {
    id: "leather_legs",
    name: "Leather Legs",
    icon: "👖",
    slot: "legs",
    level: 0,
    rarity: "common",
    stats: { def: 3, hp: 8 },
    price: 18,
    sell: 5,
    weight: 18,
    prefs: [],
    desc: "Calças de couro",
    dropMin: 0,
    dropMax: 14,
  },
  {
    id: "chain_legs",
    name: "Chain Legs",
    icon: "👖",
    slot: "legs",
    level: 10,
    rarity: "uncommon",
    stats: { def: 7, hp: 18 },
    price: 120,
    sell: 35,
    weight: 35,
    prefs: ["warrior", "paladin"],
    desc: "Grevas de malha · Lv.10+",
    dropMin: 6,
    dropMax: 20,
  },

  // ─── BOOTS (2) ───
  {
    id: "leather_boots",
    name: "Leather Boots",
    icon: "🥾",
    slot: "boots",
    level: 0,
    rarity: "common",
    stats: { def: 2, hp: 4 },
    price: 15,
    sell: 4,
    weight: 9,
    prefs: [],
    desc: "Botas de couro",
    dropMin: 0,
    dropMax: 14,
  },
  {
    id: "boots_of_haste",
    name: "Boots of Haste",
    icon: "👟",
    slot: "boots",
    level: 15,
    rarity: "rare",
    stats: { speed: 20, def: 2 },
    price: 400,
    sell: 120,
    weight: 8,
    prefs: ["paladin", "warrior"],
    desc: "Botas clássicas · +20 Speed · Lv.15+",
    dropMin: 12,
    dropMax: 20,
  },

  // ─── AMULET (2) ───
  {
    id: "bronze_amulet",
    name: "Bronze Amulet",
    icon: "📿",
    slot: "amulet",
    level: 0,
    rarity: "common",
    stats: { hp: 15, luck: 1 },
    price: 40,
    sell: 12,
    weight: 5,
    prefs: [],
    desc: "Amuleto de bronze · +15 HP",
    dropMin: 0,
    dropMax: 16,
  },
  {
    id: "protection_amulet",
    name: "Protection Amulet",
    icon: "✨",
    slot: "amulet",
    level: 10,
    rarity: "uncommon",
    stats: { def: 3, hp: 25 },
    price: 180,
    sell: 55,
    weight: 6,
    prefs: [],
    desc: "Amuleto de proteção · Lv.10+",
    dropMin: 6,
    dropMax: 20,
  },

  // ─── RING (2) ───
  {
    id: "time_ring",
    name: "Time Ring",
    icon: "💍",
    slot: "ring",
    level: 0,
    rarity: "common",
    stats: { speed: 5, luck: 2 },
    price: 80,
    sell: 25,
    weight: 1,
    prefs: [],
    desc: "Anel do tempo · +5 Speed",
    dropMin: 0,
    dropMax: 16,
  },
  {
    id: "energy_ring",
    name: "Energy Ring",
    icon: "💍",
    slot: "ring",
    level: 10,
    rarity: "uncommon",
    stats: { mana: 20, critChance: 2 },
    price: 160,
    sell: 50,
    weight: 1,
    prefs: ["mage", "druid", "paladin"],
    desc: "Anel de energia · +20 Mana · Lv.10+",
    dropMin: 6,
    dropMax: 20,
  },

  // Exercise weapons geradas em exerciseWeapons.ts (3 tiers × 6 kinds)
  ...buildExerciseCatalogEntries(),
];

export function getEquipById(id: string): EquipDef | undefined {
  return EQUIPMENT_CATALOG.find((e) => e.id === id);
}

/**
 * Loja da cidade:
 * - equipamentos básicos Lv.0–8
 * - exercise weapons (shopOnly)
 * Itens Lv.9+ só via drop de monstro.
 */
export function shopEquipmentList(): EquipDef[] {
  return EQUIPMENT_CATALOG.filter((e) => {
    if (e.shopOnly) return true;
    return e.level <= 8 && (e.price == null || e.price >= 0);
  }).filter((e) => e.price != null && e.price > 0);
}

/** Pool de drop por nível de monstro e classe preferida. */
export function lootPoolFor(monsterLevel: number, preferClass?: string): EquipDef[] {
  const ml = Math.max(0, monsterLevel);
  let pool = EQUIPMENT_CATALOG.filter(
    (e) =>
      !e.shopOnly &&
      (e.dropMin == null || ml >= e.dropMin) &&
      (e.dropMax == null || ml <= e.dropMax + 4)
  );
  if (preferClass) {
    const pref = pool.filter(
      (e) => !e.prefs?.length || e.prefs.includes(preferClass)
    );
    if (pref.length) pool = pref;
  }
  return pool.length ? pool : EQUIPMENT_CATALOG.filter((e) => !e.shopOnly && e.level <= 5);
}
