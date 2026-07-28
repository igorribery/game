import { RARITIES, rollRarity } from "./rarities";
import {
  EQUIPMENT_CATALOG,
  lootPoolFor,
  getEquipWeight,
  type EquipDef,
} from "./equipmentCatalog";

/** Set completo estilo Tibia (flechas são hotbar do paladin, não equipment) */
export const SLOTS = [
  "helmet",
  "armor",
  "legs",
  "boots",
  "amulet",
  "ring",
  "weapon",
  "shield",
];

export const SLOT_NAMES = {
  helmet: "Helmet",
  armor: "Armor",
  legs: "Legs",
  boots: "Boots",
  amulet: "Amuleto",
  ring: "Anel",
  weapon: "Arma",
  shield: "Escudo",
};

export const SLOT_ICONS = {
  helmet: "🪖",
  armor: "🦺",
  legs: "👖",
  boots: "🥾",
  amulet: "📿",
  ring: "💍",
  weapon: "⚔️",
  shield: "🛡️",
};

/**
 * Paper doll:
 *   AMULETO | HELMET
 *   ARMA    | ARMOR  | SHIELD
 *   RING    | LEGS
 *           | BOOTS
 */
export const PAPER_DOLL = [
  ["amulet", "helmet", null],
  ["weapon", "armor", "shield"],
  ["ring", "legs", null],
  [null, "boots", null],
];

let _uid = 1;
export function nextItemId() {
  return `item_${Date.now()}_${_uid++}`;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function emptyEquipment(): Record<string, any> {
  const eq: Record<string, any> = {};
  for (const s of SLOTS) eq[s] = null;
  return eq;
}

/** Gold inicial de todo boneco novo */
export const STARTER_GOLD = 500;

/** CatalogId da arma inicial por vocação */
export const STARTER_WEAPON_ID: Record<string, string> = {
  warrior: "sword",
  paladin: "bow",
  mage: "wand_ember",
  druid: "rod_frost",
};

/** IDs legados (nomes Tibia) → catálogo Ashoria */
const WAND_ROD_ID_ALIASES: Record<string, string> = {
  wand_of_vortex: "wand_ember",
  wand_of_dragonbreath: "wand_pyre",
  snakebit_rod: "rod_frost",
  moonlight_rod: "rod_hail",
};

/** Instancia arma inicial (knight sword, RP bow, mage wand, druid rod). */
export function makeStarterWeapon(classId: string) {
  const id = STARTER_WEAPON_ID[classId] || STARTER_WEAPON_ID.warrior;
  const def = EQUIPMENT_CATALOG.find((e) => e.id === id);
  if (!def) return null;
  return instantiateEquip(def);
}

/** Equipment inicial com arma equipada. */
export function starterEquipment(classId: string) {
  const eq = emptyEquipment();
  const w = makeStarterWeapon(classId);
  if (w) eq.weapon = w;
  return eq;
}

/**
 * Tem arma válida pra atacar?
 * Mage precisa de wand · Druid de rod · Paladin de bow · Knight de sword/axe/club.
 */
export function hasRequiredWeapon(player: any): boolean {
  const w = player?.equipment?.weapon;
  if (!w) return false;
  const wt = String(w.weaponType || "").toLowerCase();
  switch (player.classId) {
    case "mage":
      return wt === "wand";
    case "druid":
      return wt === "rod";
    case "paladin":
      return wt === "distance" || wt === "bow";
    case "warrior":
      return wt === "sword" || wt === "axe" || wt === "club" || wt === "melee";
    default:
      return true;
  }
}

/**
 * Completa/migra wand e rod legados → tiro elemental + nomes Ashoria.
 */
export function patchWandRodItem(item: any): any {
  if (!item) return item;
  const wt = String(item.weaponType || "").toLowerCase();
  if (wt !== "wand" && wt !== "rod") return item;

  // renomeia catalogId legado (Tibia) → Ashoria
  if (item.catalogId && WAND_ROD_ID_ALIASES[item.catalogId]) {
    item.catalogId = WAND_ROD_ID_ALIASES[item.catalogId];
  }

  const def = item.catalogId
    ? EQUIPMENT_CATALOG.find((e) => e.id === item.catalogId)
    : null;

  if (def && (def.dmgMin != null || def.dmgMax != null)) {
    item.dmgMin = def.dmgMin;
    item.dmgMax = def.dmgMax;
    item.manaPerShot = def.manaPerShot;
    item.element = def.element;
    item.range = def.range;
    if (def.level != null) item.level = def.level;
    if (def.name) item.name = def.name;
    if (def.icon) item.icon = def.icon;
    if (def.desc) item.desc = def.desc;
  } else if (item.dmgMin == null || item.dmgMax == null) {
    const lv = Number(item.level) || 0;
    if (lv >= 8) {
      item.dmgMin = item.dmgMin ?? 12;
      item.dmgMax = item.dmgMax ?? 15;
      item.manaPerShot = item.manaPerShot ?? 2;
    } else {
      item.dmgMin = item.dmgMin ?? 2;
      item.dmgMax = item.dmgMax ?? 5;
      item.manaPerShot = item.manaPerShot ?? 1;
    }
    item.element = item.element || (wt === "rod" ? "ice" : "fire");
    item.range = item.range ?? 3;
  }

  // remove stats enganosos (+ATK / +Mana pool) das wands/rods
  if (item.stats && typeof item.stats === "object") {
    const s = { ...item.stats };
    delete s.atk;
    delete s.mana;
    item.stats = s;
  }
  return item;
}

/** Migra equipment antigo (weapon/armor/accessory) → novo set */
export function normalizeEquipment(eq: any) {
  const base = emptyEquipment();
  if (!eq || typeof eq !== "object") return base;
  for (const s of SLOTS) {
    if (eq[s]) base[s] = patchWandRodItem(eq[s]);
  }
  // legado
  if (eq.accessory && !base.ring) base.ring = patchWandRodItem(eq.accessory);
  if (eq.armor && !base.armor) base.armor = eq.armor;
  if (eq.weapon && !base.weapon) base.weapon = patchWandRodItem(eq.weapon);
  return base;
}

/** Instancia item fixo do catálogo (sem prefixo aleatório). */
export function instantiateEquip(def: EquipDef) {
  const item: any = {
    uid: nextItemId(),
    name: def.name,
    icon: def.icon,
    slot: def.slot,
    weaponType: def.weaponType,
    rarity: def.rarity,
    level: def.level,
    stats: { ...(def.stats || {}) },
    sell: def.sell,
    weight: def.weight ?? getEquipWeight(def),
    catalogId: def.id,
    type: "equipment" as const,
  };
  // Wand/Rod: dano fixo + mana por tiro (Tibia)
  if (def.dmgMin != null) item.dmgMin = def.dmgMin;
  if (def.dmgMax != null) item.dmgMax = def.dmgMax;
  if (def.manaPerShot != null) item.manaPerShot = def.manaPerShot;
  if (def.element) item.element = def.element;
  if (def.range != null) item.range = def.range;
  if (def.exercise) {
    item.exercise = true;
    item.exerciseKind = def.exerciseKind;
    item.exerciseSkill = def.exerciseSkill;
    item.charges = def.charges ?? def.maxCharges ?? 500;
    item.maxCharges = def.maxCharges ?? def.charges ?? 500;
    item.durationMin = def.durationMin ?? 60;
  }
  return item;
}

/**
 * Drop de hunt: escolhe do catálogo Lv.1–20 conforme nível do monstro.
 * Sem prefixos aleatórios — itens “reais” estilo Tibia.
 */
export function generateItem(monsterLevel: number, opts: any = {}) {
  const luck = opts.luck || 0;
  // luck só influencia chance de rarity um pouco (pool fixo)
  void rollRarity(luck);

  let pool = lootPoolFor(monsterLevel, opts.preferClass);
  if (opts.forceSlot) {
    const slotPool = pool.filter((e) => e.slot === opts.forceSlot);
    if (slotPool.length) pool = slotPool;
  }
  if (!pool.length) {
    pool = lootPoolFor(0, opts.preferClass);
  }
  const def = pick(pool);
  return instantiateEquip(def);
}

export function cloneShopEquipment(shopItem) {
  const base = shopItem.item;
  const item: any = {
    uid: nextItemId(),
    name: base.name,
    icon: base.icon,
    slot: base.slot,
    weaponType: base.weaponType,
    rarity: base.rarity,
    level: base.level ?? 0,
    stats: { ...(base.stats || {}) },
    sell: base.sell ?? 1,
    weight: base.weight ?? getEquipWeight(base),
    catalogId: base.catalogId,
    type: "equipment",
  };
  if (base.dmgMin != null) item.dmgMin = base.dmgMin;
  if (base.dmgMax != null) item.dmgMax = base.dmgMax;
  if (base.manaPerShot != null) item.manaPerShot = base.manaPerShot;
  if (base.element) item.element = base.element;
  if (base.range != null) item.range = base.range;
  if (base.exercise || shopItem.category === "exercise") {
    item.exercise = true;
    item.exerciseKind = base.exerciseKind;
    item.exerciseSkill = base.exerciseSkill;
    item.charges = base.charges ?? base.maxCharges ?? 500;
    item.maxCharges = base.maxCharges ?? base.charges ?? 500;
    item.durationMin = base.durationMin ?? 60;
  }
  return item;
}

export function makeConsumable(shopDef) {
  return {
    uid: nextItemId(),
    name: shopDef.name,
    icon: shopDef.icon,
    type: "consumable",
    consumable: shopDef.consumable,
    healPct: shopDef.healPct,
    manaPct: shopDef.manaPct,
    healFlat: shopDef.healFlat,
    buyPrice: shopDef.price || 0,
    sell: Math.max(1, Math.floor(shopDef.price * 0.3)),
    weight: shopDef.weight ?? 2,
    desc: shopDef.desc,
  };
}

export function formatStats(stats: Record<string, any> | null | undefined) {
  if (!stats) return "";
  const labels: Record<string, string> = {
    hp: "HP",
    mana: "MANA",
    atk: "ATK",
    def: "DEF",
    speed: "SPEED",
    crit: "CRIT%",
    critChance: "CRIT%",
    critDamage: "CRIT DMG%",
    luck: "SORTE",
    skillRate: "SKILL RATE%",
    skillRateSword: "SWORD RATE%",
    skillRateAxe: "AXE RATE%",
    skillRateClub: "CLUB RATE%",
    skillRateDistance: "DIST RATE%",
    skillRateMagic: "ML RATE%",
    skillRateShielding: "SHIELD RATE%",
  };
  return Object.entries(stats)
    .filter(([, v]) => v !== 0)
    .map(([k, v]) => `${Number(v) > 0 ? "+" : ""}${v} ${labels[k] || k}`)
    .join(" · ");
}

/**
 * Tooltip de inventário/set.
 * Exercise weapons: nome · peso · cargas (sem +ATK fake).
 */
export function formatItemTooltip(item: any, opts: { weightOz?: number } = {}) {
  if (!item) return "";
  const stackable = item.stackable || item.type === "creature_product";
  const cnt =
    stackable && item.count != null && item.count > 1
      ? ` x${item.count}`
      : item.count != null && item.count > 1
        ? ` x${item.count}`
        : "";
  const w =
    opts.weightOz != null
      ? opts.weightOz
      : item.weight != null
        ? Number(item.weight)
        : null;
  const parts = [`${item.name}${cnt}`];
  if (w != null && Number.isFinite(w)) parts.push(`${w} oz`);

  const isEx =
    !!item.exercise ||
    (item.catalogId && String(item.catalogId).startsWith("exercise_"));
  const wt = String(item.weaponType || "").toLowerCase();
  const isWandRod = wt === "wand" || wt === "rod";
  if (isEx) {
    const cur = Math.max(0, Math.floor(Number(item.charges) || 0));
    const max = Math.max(
      cur,
      Math.floor(Number(item.maxCharges) || cur || 0)
    );
    if (max > 0) parts.push(`${cur.toLocaleString("pt-BR")}/${max.toLocaleString("pt-BR")} cargas`);
    else if (item.charges != null) parts.push(`${cur} cargas`);
    // sem ATK / stats de combate na tooltip de treino
  } else if (isWandRod && (item.dmgMin != null || item.dmgMax != null)) {
    // Tibia: range de dano elemental + mana por tiro (não +ATK / +Mana pool)
    const lo = Number(item.dmgMin) || 0;
    const hi = Number(item.dmgMax) || lo;
    const el = item.element || (wt === "rod" ? "ice" : "fire");
    const mana = Number(item.manaPerShot) || 1;
    const rng = item.range != null ? ` · alcance ${item.range}` : "";
    parts.push(`${el} ${lo}–${hi} · ${mana} mana/tiro${rng}`);
  } else {
    if (stackable) parts.push("empilhável");
    const st = formatStats(item.stats);
    if (st) parts.push(st);
    if (item.desc) parts.push(item.desc);
  }
  return parts.join(" · ");
}
