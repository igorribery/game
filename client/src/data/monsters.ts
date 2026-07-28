/**
 * Monstros — attackElement (dano que causa) + elements (% recebido).
 * %: 100 neutro · <100 resistente · >100 fraco · 0 imune
 * @see TibiaWiki bestiary (ex.: Rat)
 */
import type { ElementProfile } from "./elements";

export type MonsterLootPreview = {
  name: string;
  icon?: string;
  chance?: string;
  /** futuro: itemId / catalogId */
  id?: string;
};

export type MonsterTemplate = {
  id: string;
  name: string;
  icon: string;
  shape: string;
  attackElement: string;
  base: { hp: number; atk: number; def: number };
  xp: number;
  gold: [number, number];
  lootChance: number;
  isBoss?: boolean;
  /** % de dano recebido por elemento (wiki-style) */
  elements?: ElementProfile;
  armor?: number;
  speed?: number;
  /** Loot previsto p/ UI da hunt (placeholder até loot real) */
  lootPreview?: MonsterLootPreview[];
  notes?: string;
};

export const MONSTER_TEMPLATES: Record<string, MonsterTemplate> = {
  rat: {
    id: "rat",
    name: "Rato",
    icon: "🐀",
    shape: "beast",
    attackElement: "physical",
    base: { hp: 20, atk: 4, def: 1 },
    xp: 5,
    gold: [0, 4],
    lootChance: 0.22,
    armor: 1,
    speed: 67,
    // TibiaWiki Rat
    elements: {
      physical: 100,
      poison: 80,
      fire: 100,
      death: 110,
      energy: 100,
      holy: 80,
      ice: 110,
      heal: 100,
    },
    lootPreview: [
      { name: "Gold Coin", icon: "🪙", chance: "0–4" },
      { name: "Cheese", icon: "🧀", chance: "comum" },
    ],
    notes: "Criatura trivial. Ideal para iniciantes.",
  },
  bug: {
    id: "bug",
    name: "Bug",
    icon: "🐛",
    shape: "spider",
    attackElement: "poison",
    base: { hp: 35, atk: 7, def: 2 },
    xp: 16,
    gold: [2, 7],
    lootChance: 0.26,
    elements: {
      physical: 100,
      poison: 0,
      fire: 110,
      death: 100,
      energy: 100,
      holy: 100,
      ice: 100,
    },
  },
  troll: {
    id: "troll",
    name: "Troll",
    icon: "👹",
    shape: "brute",
    attackElement: "physical",
    base: { hp: 55, atk: 11, def: 4 },
    xp: 28,
    gold: [5, 14],
    lootChance: 0.3,
    elements: {
      physical: 100,
      poison: 100,
      fire: 100,
      death: 110,
      energy: 85,
      holy: 90,
      ice: 100,
    },
  },
  minotaur: {
    id: "minotaur",
    name: "Minotauro",
    icon: "🐂",
    shape: "brute",
    attackElement: "physical",
    base: { hp: 110, atk: 18, def: 8 },
    xp: 55,
    gold: [12, 30],
    lootChance: 0.35,
    elements: {
      physical: 100,
      poison: 90,
      fire: 80,
      death: 105,
      energy: 100,
      holy: 100,
      ice: 100,
    },
  },
  rotworm: {
    id: "rotworm",
    name: "Rotworm",
    icon: "🪱",
    shape: "beast",
    attackElement: "physical",
    base: { hp: 80, atk: 16, def: 6 },
    xp: 48,
    gold: [8, 22],
    lootChance: 0.32,
    elements: {
      physical: 100,
      poison: 100,
      fire: 105,
      death: 100,
      energy: 100,
      holy: 100,
      ice: 100,
    },
  },
  orc: {
    id: "orc",
    name: "Orc",
    icon: "👺",
    shape: "humanoid",
    attackElement: "physical",
    base: { hp: 140, atk: 24, def: 10 },
    xp: 80,
    gold: [18, 40],
    lootChance: 0.38,
    elements: {
      physical: 100,
      poison: 100,
      fire: 100,
      death: 100,
      energy: 80,
      holy: 100,
      ice: 100,
    },
  },
  dragon: {
    id: "dragon",
    name: "Dragão",
    icon: "🐉",
    shape: "dragon",
    attackElement: "fire",
    base: { hp: 320, atk: 40, def: 18 },
    xp: 200,
    gold: [50, 120],
    lootChance: 0.55,
    isBoss: true,
    elements: {
      physical: 100,
      poison: 100,
      fire: 0,
      death: 100,
      energy: 80,
      holy: 100,
      ice: 110,
    },
  },
};

export function getMonsterTemplate(id: string): MonsterTemplate | null {
  return MONSTER_TEMPLATES[id] || null;
}

/** Perfil elemental do monstro (100% default). */
export function getMonsterElements(templateId: string): ElementProfile {
  const t = MONSTER_TEMPLATES[templateId];
  return t?.elements || { physical: 100 };
}

export function createMonster(templateId, level = 0) {
  const t = MONSTER_TEMPLATES[templateId];
  if (!t) throw new Error(`Monstro: ${templateId}`);

  const scale = 1 + level * 0.08;
  const hp = Math.round(t.base.hp * scale);
  const atk = Math.round(t.base.atk * scale);
  const def = Math.round(t.base.def * scale);
  const [g0, g1] = t.gold;
  const gold = Math.round((g0 + Math.random() * (g1 - g0)) * scale);
  const xp = Math.round(t.xp * scale);

  return {
    templateId,
    name: t.name,
    icon: t.icon,
    shape: t.shape,
    attackElement: t.attackElement || "physical",
    elements: t.elements ? { ...t.elements } : undefined,
    level,
    hp,
    hpMax: hp,
    atk,
    def,
    xp,
    gold,
    lootChance: t.lootChance,
    isBoss: !!t.isBoss,
    isElite: false,
  };
}
