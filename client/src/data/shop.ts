/**
 * NPC da cidade — só básicos Lv.0–8 + exercise weapons.
 * Itens melhores = drop de monstro.
 * Poções de hunt: uso direto (potions.ts), não entram na bag da loja.
 */
import {
  shopEquipmentList,
  type EquipDef,
  type WeaponType,
} from "./equipmentCatalog";

export type ShopFilterId =
  | "all"
  | "sword"
  | "axe"
  | "club"
  | "distance"
  | "wand"
  | "rod"
  | "shield"
  | "helmet"
  | "armor"
  | "legs"
  | "boots"
  | "amulet"
  | "ring"
  | "exercise";

export type ShopFilter = {
  id: ShopFilterId;
  label: string;
  icon: string;
};

/** Filtros da UI da loja */
export const SHOP_FILTERS: ShopFilter[] = [
  { id: "all", label: "Todos", icon: "🛒" },
  { id: "sword", label: "Sword", icon: "🗡️" },
  { id: "axe", label: "Axe", icon: "🪓" },
  { id: "club", label: "Club", icon: "🔨" },
  { id: "distance", label: "Distance", icon: "🏹" },
  { id: "wand", label: "Wand", icon: "🪄" },
  { id: "rod", label: "Rod", icon: "🌿" },
  { id: "shield", label: "Shield", icon: "🛡️" },
  { id: "helmet", label: "Helmet", icon: "🪖" },
  { id: "armor", label: "Armor", icon: "🦺" },
  { id: "legs", label: "Legs", icon: "👖" },
  { id: "boots", label: "Boots", icon: "🥾" },
  { id: "amulet", label: "Amulet", icon: "📿" },
  { id: "ring", label: "Ring", icon: "💍" },
  { id: "exercise", label: "Exercise", icon: "✨" },
];

export type ShopEntry = {
  id: string;
  name: string;
  icon: string;
  type: "equipment" | "consumable";
  slot?: string;
  weaponType?: WeaponType;
  price: number;
  /** exercise / basic */
  category: "basic" | "exercise";
  item?: {
    name: string;
    icon: string;
    slot: string;
    weaponType?: string;
    rarity: string;
    level: number;
    stats: Record<string, number>;
    sell: number;
    weight?: number;
    catalogId?: string;
  };
  desc: string;
  /** tags para filtro (sword, armor, exercise…) */
  filters: ShopFilterId[];
};

function formatShopDesc(e: EquipDef): string {
  if (e.exercise || e.shopOnly) {
    const parts = [e.desc];
    if (e.charges) parts.push(`${e.charges} cargas`);
    if (e.durationMin != null) {
      const h = Math.floor(e.durationMin / 60);
      const m = e.durationMin % 60;
      parts.push(h > 0 ? (m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`) : `${m}m`);
    }
    return parts.join(" · ");
  }
  const parts: string[] = [e.desc];
  if (e.weight != null) parts.push(`${e.weight} oz`);
  // Wand/Rod: dano elemental fixo + mana/tiro (não ATK / +Mana pool)
  if (
    (e.weaponType === "wand" || e.weaponType === "rod") &&
    (e.dmgMin != null || e.dmgMax != null)
  ) {
    const lo = e.dmgMin ?? 0;
    const hi = e.dmgMax ?? lo;
    const el = e.element || (e.weaponType === "rod" ? "ice" : "fire");
    const mana = e.manaPerShot ?? 1;
    parts.push(`${el} ${lo}–${hi}`);
    parts.push(`${mana} mana/tiro`);
  } else {
    if (e.stats?.atk != null) parts.push(`ATK ${e.stats.atk}`);
    if (e.stats?.def != null) parts.push(`DEF ${e.stats.def}`);
    if (e.stats?.hp) parts.push(`+${e.stats.hp} HP`);
    if (e.stats?.mana) parts.push(`+${e.stats.mana} Mana`);
    if (e.stats?.speed) parts.push(`+${e.stats.speed} Speed`);
  }
  return parts.join(" · ");
}

function shopFiltersFor(e: EquipDef): ShopFilterId[] {
  const tags: ShopFilterId[] = [];
  if (e.shopOnly || e.id.startsWith("exercise_")) {
    tags.push("exercise");
  }
  if (e.weaponType) {
    tags.push(e.weaponType as ShopFilterId);
  } else if (
    e.slot === "shield" ||
    e.slot === "helmet" ||
    e.slot === "armor" ||
    e.slot === "legs" ||
    e.slot === "boots" ||
    e.slot === "amulet" ||
    e.slot === "ring"
  ) {
    tags.push(e.slot);
  }
  return tags;
}

function toShop(e: EquipDef): ShopEntry {
  const isExercise = !!(e.exercise || e.shopOnly || e.id.startsWith("exercise_"));
  return {
    id: `shop_${e.id}`,
    name: e.name,
    icon: e.icon,
    type: "equipment",
    slot: e.slot,
    weaponType: e.weaponType,
    price: e.price,
    category: isExercise ? "exercise" : "basic",
    item: {
      name: e.name,
      icon: e.icon,
      slot: e.slot,
      weaponType: e.weaponType,
      rarity: e.rarity,
      level: e.level,
      stats: { ...e.stats },
      sell: e.sell,
      weight: e.weight,
      catalogId: e.id,
      dmgMin: e.dmgMin,
      dmgMax: e.dmgMax,
      manaPerShot: e.manaPerShot,
      element: e.element,
      range: e.range,
      exercise: e.exercise || isExercise,
      exerciseKind: e.exerciseKind,
      exerciseSkill: e.exerciseSkill,
      charges: e.charges,
      maxCharges: e.maxCharges ?? e.charges,
      durationMin: e.durationMin,
    },
    desc: formatShopDesc(e),
    filters: shopFiltersFor(e),
  };
}

/** Loja: básicos Lv.0–8 + exercise weapons. */
export const SHOP_ITEMS: ShopEntry[] = shopEquipmentList()
  .map(toShop)
  .sort((a, b) => {
    // exercise no final; depois por nome
    if (a.category !== b.category) return a.category === "basic" ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

export function filterShopItems(
  filter: ShopFilterId = "all",
  items: ShopEntry[] = SHOP_ITEMS
): ShopEntry[] {
  if (filter === "all") return items;
  return items.filter((s) => s.filters.includes(filter));
}

/** Contagem por filtro (para badges na UI). */
export function shopFilterCounts(
  items: ShopEntry[] = SHOP_ITEMS
): Record<ShopFilterId, number> {
  const counts = {} as Record<ShopFilterId, number>;
  for (const f of SHOP_FILTERS) {
    counts[f.id] = f.id === "all" ? items.length : filterShopItems(f.id, items).length;
  }
  return counts;
}

export const NPC_BUY_RATE = 0.55;
