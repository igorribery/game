/**
 * Bestiary — Monstros estilo Tibia com elementos wiki-like.
 * %: 100 neutro · <100 resistente · >100 fraco · 0 imune
 *
 * Cobrindo levels 1–200+ com variedade elemental para
 * criar hunts de XP, Gold e Balanced.
 */
import type { ElementProfile } from "./elements";

export type MonsterLootPreview = {
  name: string;
  icon?: string;
  chance?: string;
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
  elements?: ElementProfile;
  armor?: number;
  speed?: number;
  lootPreview?: MonsterLootPreview[];
  notes?: string;
  /** Categoria da hunt onde aparece (info) */
  huntCategory?: "xp" | "balanced" | "gold";
};

export const MONSTER_TEMPLATES: Record<string, MonsterTemplate> = {

  // ═══════════════════════════════════════════
  // TIER 1 — Levels 1–8 (Iniciante)
  // ═══════════════════════════════════════════

  rat: {
    id: "rat", name: "Rato", icon: "🐀", shape: "beast",
    attackElement: "physical",
    base: { hp: 20, atk: 4, def: 1 }, xp: 5, gold: [0, 4], lootChance: 0.22,
    armor: 1, speed: 67,
    elements: { physical: 100, poison: 80, fire: 100, death: 110, energy: 100, holy: 80, ice: 110 },
    lootPreview: [{ name: "Gold Coin", icon: "🪙", chance: "0–4" }, { name: "Cheese", icon: "🧀", chance: "comum" }],
    notes: "Fraco contra gelo e death. Ideal iniciante.",
  },

  bug: {
    id: "bug", name: "Bug", icon: "🐛", shape: "spider",
    attackElement: "poison",
    base: { hp: 35, atk: 7, def: 2 }, xp: 16, gold: [2, 7], lootChance: 0.26,
    elements: { physical: 100, poison: 0, fire: 110, death: 100, energy: 100, holy: 100, ice: 100 },
    notes: "Imune a poison. Fraco contra fogo.",
  },

  slime: {
    id: "slime", name: "Slime", icon: "🟢", shape: "slime",
    attackElement: "poison",
    base: { hp: 25, atk: 5, def: 2 }, xp: 10, gold: [1, 5], lootChance: 0.20,
    elements: { physical: 80, poison: 0, fire: 115, death: 100, energy: 85, holy: 100, ice: 100 },
    notes: "Imune a poison. Muito fraco contra fogo. Resistente a físico.",
  },

  // ═══════════════════════════════════════════
  // TIER 2 — Levels 8–20
  // ═══════════════════════════════════════════

  troll: {
    id: "troll", name: "Troll", icon: "👹", shape: "brute",
    attackElement: "physical",
    base: { hp: 55, atk: 11, def: 4 }, xp: 28, gold: [5, 14], lootChance: 0.30,
    elements: { physical: 100, poison: 100, fire: 100, death: 110, energy: 85, holy: 90, ice: 100 },
    notes: "Fraco contra death. Resistente a energy.",
  },

  rotworm: {
    id: "rotworm", name: "Rotworm", icon: "🪱", shape: "beast",
    attackElement: "physical",
    base: { hp: 80, atk: 16, def: 6 }, xp: 48, gold: [8, 22], lootChance: 0.32,
    elements: { physical: 100, poison: 100, fire: 105, death: 100, energy: 100, holy: 100, ice: 100 },
    notes: "Levemente fraco contra fogo.",
  },

  skeleton: {
    id: "skeleton", name: "Esqueleto", icon: "💀", shape: "humanoid",
    attackElement: "physical",
    base: { hp: 65, atk: 13, def: 5 }, xp: 35, gold: [2, 8], lootChance: 0.25,
    elements: { physical: 100, poison: 0, fire: 100, death: 0, energy: 100, holy: 120, ice: 100 },
    notes: "Imune a poison e death. Fraco contra holy.",
  },

  ghoul: {
    id: "ghoul", name: "Ghoul", icon: "🧟", shape: "humanoid",
    attackElement: "death",
    base: { hp: 90, atk: 22, def: 7 }, xp: 60, gold: [0, 5], lootChance: 0.20,
    elements: { physical: 100, poison: 0, fire: 105, death: 0, energy: 100, holy: 120, ice: 90 },
    notes: "Imune a poison e death. Fraco contra holy e fogo. Gold baixo.",
    huntCategory: "xp",
  },

  // ═══════════════════════════════════════════
  // TIER 3 — Levels 20–35
  // ═══════════════════════════════════════════

  minotaur: {
    id: "minotaur", name: "Minotauro", icon: "🐂", shape: "brute",
    attackElement: "physical",
    base: { hp: 110, atk: 18, def: 8 }, xp: 55, gold: [12, 30], lootChance: 0.35,
    elements: { physical: 100, poison: 90, fire: 80, death: 105, energy: 100, holy: 100, ice: 100 },
    notes: "Resistente a fogo. Fraco contra death.",
  },

  orc: {
    id: "orc", name: "Orc", icon: "👺", shape: "humanoid",
    attackElement: "physical",
    base: { hp: 140, atk: 24, def: 10 }, xp: 80, gold: [18, 40], lootChance: 0.38,
    elements: { physical: 100, poison: 100, fire: 100, death: 100, energy: 80, holy: 100, ice: 100 },
    notes: "Resistente a energy. Gold razoável.",
  },

  mummy: {
    id: "mummy", name: "Múmia", icon: "🧻", shape: "humanoid",
    attackElement: "death",
    base: { hp: 130, atk: 25, def: 10 }, xp: 90, gold: [25, 55], lootChance: 0.42,
    elements: { physical: 100, poison: 0, fire: 115, death: 0, energy: 100, holy: 120, ice: 90 },
    notes: "Imune a poison e death. Fraco contra fire e holy. Bom gold.",
    huntCategory: "gold",
  },

  ghost: {
    id: "ghost", name: "Fantasma", icon: "👻", shape: "ghost",
    attackElement: "death",
    base: { hp: 100, atk: 30, def: 14 }, xp: 110, gold: [0, 3], lootChance: 0.18,
    elements: { physical: 0, poison: 100, fire: 100, death: 0, energy: 100, holy: 120, ice: 100 },
    notes: "Imune a físico e death. Fraco contra holy. Quase sem gold.",
    huntCategory: "xp",
  },

  // ═══════════════════════════════════════════
  // TIER 4 — Levels 35–55
  // ═══════════════════════════════════════════

  dragon: {
    id: "dragon", name: "Dragão", icon: "🐉", shape: "dragon",
    attackElement: "fire",
    base: { hp: 320, atk: 40, def: 18 }, xp: 200, gold: [50, 120], lootChance: 0.55, isBoss: true,
    elements: { physical: 100, poison: 100, fire: 0, death: 100, energy: 80, holy: 100, ice: 110 },
    notes: "Imune a fire. Fraco contra ice. Boss — muito HP e dano.",
  },

  vampire: {
    id: "vampire", name: "Vampiro", icon: "🧛", shape: "humanoid",
    attackElement: "death",
    base: { hp: 200, atk: 35, def: 16 }, xp: 180, gold: [30, 70], lootChance: 0.40,
    elements: { physical: 90, poison: 0, fire: 110, death: 0, energy: 100, holy: 130, ice: 100 },
    notes: "Imune a poison e death. Muito fraco contra holy. XP e gold bons.",
  },

  cyclops: {
    id: "cyclops", name: "Ciclopse", icon: "👁️", shape: "brute",
    attackElement: "physical",
    base: { hp: 280, atk: 42, def: 20 }, xp: 170, gold: [40, 90], lootChance: 0.44,
    elements: { physical: 100, poison: 100, fire: 95, death: 100, energy: 100, holy: 100, ice: 95 },
    notes: "Leve resistência a fire/ice. Gold alto.",
    huntCategory: "gold",
  },

  wyvern: {
    id: "wyvern", name: "Wyvern", icon: "🦇", shape: "dragon",
    attackElement: "energy",
    base: { hp: 240, atk: 38, def: 15 }, xp: 190, gold: [20, 45], lootChance: 0.38,
    elements: { physical: 100, poison: 100, fire: 100, death: 100, energy: 0, holy: 100, ice: 110 },
    notes: "Imune a energy. Fraco contra ice. XP bom, gold baixo.",
    huntCategory: "xp",
  },

  // ═══════════════════════════════════════════
  // TIER 5 — Levels 55–80
  // ═══════════════════════════════════════════

  behemoth: {
    id: "behemoth", name: "Behemoth", icon: "🦍", shape: "brute",
    attackElement: "physical",
    base: { hp: 500, atk: 60, def: 28 }, xp: 350, gold: [60, 140], lootChance: 0.48,
    elements: { physical: 100, poison: 100, fire: 100, death: 100, energy: 100, holy: 90, ice: 90 },
    notes: "Resistente a holy/ice. Muito HP. Gold razoável.",
  },

  serpent: {
    id: "serpent", name: "Serpente", icon: "🐍", shape: "beast",
    attackElement: "poison",
    base: { hp: 350, atk: 48, def: 22 }, xp: 280, gold: [15, 30], lootChance: 0.30,
    elements: { physical: 100, poison: 0, fire: 100, death: 100, energy: 110, ice: 80 },
    notes: "Imune a poison. Resistente a ice. Fraco contra energy. XP bom.",
    huntCategory: "xp",
  },

  necromancer: {
    id: "necromancer", name: "Necromante", icon: "🧙", shape: "humanoid",
    attackElement: "death",
    base: { hp: 300, atk: 55, def: 22 }, xp: 420, gold: [35, 80], lootChance: 0.45,
    elements: { physical: 95, poison: 100, fire: 100, death: 0, energy: 90, holy: 130, ice: 80 },
    notes: "Imune a death. Muito fraco contra holy. XP excelente.",
    huntCategory: "xp",
  },

  dwarf_guard: {
    id: "dwarf_guard", name: "Anão Guarda", icon: "🛡️", shape: "brute",
    attackElement: "physical",
    base: { hp: 380, atk: 45, def: 30 }, xp: 240, gold: [70, 160], lootChance: 0.50,
    elements: { physical: 85, poison: 100, fire: 100, death: 100, energy: 100, holy: 100, ice: 100 },
    notes: "Resistente a físico. Def alta. Gold alto.",
    huntCategory: "gold",
  },

  // ═══════════════════════════════════════════
  // TIER 6 — Levels 80–110
  // ═══════════════════════════════════════════

  hydra: {
    id: "hydra", name: "Hydra", icon: "🐉", shape: "dragon",
    attackElement: "fire",
    base: { hp: 700, atk: 75, def: 35 }, xp: 600, gold: [80, 200], lootChance: 0.55, isBoss: true,
    elements: { physical: 100, poison: 100, fire: 0, death: 100, energy: 100, holy: 100, ice: 110 },
    notes: "Imune a fire. Fraco contra ice. Boss — XP e gold altos.",
  },

  demon: {
    id: "demon", name: "Demônio", icon: "😈", shape: "humanoid",
    attackElement: "fire",
    base: { hp: 600, atk: 70, def: 30 }, xp: 700, gold: [100, 250], lootChance: 0.52,
    elements: { physical: 95, poison: 100, fire: 0, death: 100, energy: 100, holy: 130, ice: 85 },
    notes: "Imune a fire. Muito fraco contra holy. XP e gold excelentes.",
  },

  phoenix: {
    id: "phoenix", name: "Fênix", icon: "🔥", shape: "dragon",
    attackElement: "fire",
    base: { hp: 500, atk: 65, def: 25 }, xp: 650, gold: [40, 90], lootChance: 0.40,
    elements: { physical: 100, poison: 100, fire: 0, death: 100, energy: 100, holy: 100, ice: 120 },
    notes: "Imune a fire. Muito fraco contra ice. XP altíssimo, gold baixo.",
    huntCategory: "xp",
  },

  dark_knight: {
    id: "dark_knight", name: "Cavaleiro Negro", icon: "⚫", shape: "humanoid",
    attackElement: "death",
    base: { hp: 650, atk: 68, def: 38 }, xp: 480, gold: [120, 280], lootChance: 0.55,
    elements: { physical: 90, poison: 100, fire: 100, death: 0, energy: 100, holy: 120, ice: 100 },
    notes: "Imune a death. Resistente a físico. Gold muito alto.",
    huntCategory: "gold",
  },

  // ═══════════════════════════════════════════
  // TIER 7 — Levels 110–150
  // ═══════════════════════════════════════════

  warlock: {
    id: "warlock", name: "Warlock", icon: "🔮", shape: "humanoid",
    attackElement: "energy",
    base: { hp: 750, atk: 82, def: 35 }, xp: 850, gold: [120, 300], lootChance: 0.50,
    elements: { physical: 100, poison: 100, fire: 90, death: 90, energy: 0, holy: 100, ice: 100 },
    notes: "Imune a energy. Resistente a fire/death. XP e gold muito bons.",
  },

  draken: {
    id: "draken", name: "Draken", icon: "🦎", shape: "dragon",
    attackElement: "fire",
    base: { hp: 820, atk: 88, def: 38 }, xp: 780, gold: [90, 200], lootChance: 0.48,
    elements: { physical: 100, poison: 100, fire: 0, death: 100, energy: 100, holy: 100, ice: 115 },
    notes: "Imune a fire. Fraco contra ice. XP excelente.",
  },

  frost_giant: {
    id: "frost_giant", name: "Gigante de Gelo", icon: "🧊", shape: "brute",
    attackElement: "ice",
    base: { hp: 950, atk: 90, def: 45 }, xp: 650, gold: [150, 350], lootChance: 0.50,
    elements: { physical: 100, poison: 100, fire: 120, death: 100, energy: 100, holy: 100, ice: 0 },
    notes: "Imune a ice. Fraco contra fire. Gold altíssimo.",
    huntCategory: "gold",
  },

  spectre: {
    id: "spectre", name: "Spectre", icon: "👁️", shape: "ghost",
    attackElement: "death",
    base: { hp: 600, atk: 85, def: 25 }, xp: 920, gold: [20, 50], lootChance: 0.25,
    elements: { physical: 0, poison: 100, fire: 100, death: 0, energy: 100, holy: 130, ice: 100 },
    notes: "Imune a físico e death. Fraco contra holy. XP absurdo, gold baixo.",
    huntCategory: "xp",
  },

  // ═══════════════════════════════════════════
  // TIER 8 — Levels 150–200
  // ═══════════════════════════════════════════

  archdemon: {
    id: "archdemon", name: "Archdemon", icon: "👿", shape: "humanoid",
    attackElement: "fire",
    base: { hp: 1200, atk: 110, def: 50 }, xp: 1200, gold: [200, 500], lootChance: 0.58, isBoss: true,
    elements: { physical: 90, poison: 100, fire: 0, death: 100, energy: 85, holy: 140, ice: 80 },
    notes: "Imune a fire. Muito fraco contra holy. Boss supremo.",
  },

  elder_dragon: {
    id: "elder_dragon", name: "Dragão Ancião", icon: "🐲", shape: "dragon",
    attackElement: "fire",
    base: { hp: 1400, atk: 105, def: 48 }, xp: 1050, gold: [180, 420], lootChance: 0.60, isBoss: true,
    elements: { physical: 100, poison: 100, fire: 0, death: 100, energy: 75, holy: 100, ice: 120 },
    notes: "Imune a fire. Fraco contra ice. Resistente a energy.",
  },

  lich: {
    id: "lich", name: "Lich", icon: "☠️", shape: "ghost",
    attackElement: "death",
    base: { hp: 900, atk: 100, def: 38 }, xp: 1100, gold: [100, 250], lootChance: 0.48,
    elements: { physical: 0, poison: 0, fire: 100, death: 0, energy: 100, holy: 150, ice: 100 },
    notes: "Imune a físico, poison e death. Muito fraco contra holy. XP altíssimo.",
    huntCategory: "xp",
  },

  abomination: {
    id: "abomination", name: "Abomination", icon: "👾", shape: "slime",
    attackElement: "poison",
    base: { hp: 1100, atk: 95, def: 42 }, xp: 800, gold: [250, 600], lootChance: 0.55,
    elements: { physical: 70, poison: 0, fire: 115, death: 100, energy: 85, holy: 100, ice: 100 },
    notes: "Imune a poison. Fraco contra fire. Resistente a físico. Gold absurdo.",
    huntCategory: "gold",
  },

  celestial_guard: {
    id: "celestial_guard", name: "Guardião Celestial", icon: "⚜️", shape: "humanoid",
    attackElement: "holy",
    base: { hp: 1000, atk: 100, def: 50 }, xp: 1300, gold: [150, 350], lootChance: 0.52,
    elements: { physical: 100, poison: 100, fire: 100, death: 120, energy: 100, holy: 0, ice: 100 },
    notes: "Imune a holy. Fraco contra death. XP top.",
  },
};

export function getMonsterTemplate(id: string): MonsterTemplate | null {
  return MONSTER_TEMPLATES[id] || null;
}

export function getMonsterElements(templateId: string): ElementProfile {
  const t = MONSTER_TEMPLATES[templateId];
  return t?.elements || { physical: 100 };
}

export function createMonster(templateId: string, level = 0) {
  const t = MONSTER_TEMPLATES[templateId];
  if (!t) throw new Error(`Monstro não encontrado: ${templateId}`);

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
