/**
 * Spells — fórmulas TibiaWiki (Update 8.1+):
 *   max = ⌊lvl×0.2⌋ + (mlvl×xMax) + yMax
 *   min = ⌊lvl×0.2⌋ + (mlvl×xMin) + yMin
 *
 * Curas (exura / exura gran / exura vita) compartilhadas por vocação.
 * @see https://www.tibiawiki.com.br/wiki/Light_Healing
 * @see https://www.tibiawiki.com.br/wiki/Intense_Healing
 * @see https://www.tibiawiki.com.br/wiki/Ultimate_Healing
 *
 * effect:
 *   heal/magic → xMax,yMax,xMin,yMin
 *   melee_skill / distance_skill → mult (× range físico)
 */

/** Grupo primário de CD (Tibia: Attack / Healing / Support). */
export type SpellPrimaryGroup = "attack" | "healing" | "support";

export type SpellDef = {
  id: string;
  /** Uma classe OU várias (curas compartilhadas). */
  classId?: string;
  classIds?: string[];
  name: string;
  icon: string;
  unlockLevel: number;
  mana: number;
  /** Cooldown próprio da magia (ticks ≈ segundos no combat loop). */
  cooldown: number;
  /**
   * Grupo primário Tibia.
   * Cura e ataque são grupos SEPARADOS → curar NÃO bloqueia atacar.
   */
  group?: SpellPrimaryGroup;
  /** CD do grupo primário (s). Attack ~2s · Healing ~1s · Support ~2s */
  groupCooldown?: number;
  style: string;
  desc: string;
  element?: string;
  /** Base Power (wiki) — info */
  basePower?: number;
  effect: Record<string, any>;
};

export const SPELL_GROUP_DEFAULT_CD: Record<SpellPrimaryGroup, number> = {
  attack: 2,
  healing: 1,
  support: 2,
};

export function spellPrimaryGroup(spell: SpellDef | null | undefined): SpellPrimaryGroup {
  if (!spell) return "support";
  if (spell.group) return spell.group;
  if (spell.effect?.kind === "heal" || spell.style === "heal") return "healing";
  if (
    spell.effect?.kind === "magic" ||
    spell.effect?.kind === "melee_skill" ||
    spell.effect?.kind === "distance_skill"
  ) {
    return "attack";
  }
  return "support";
}

export function spellGroupCooldown(spell: SpellDef | null | undefined): number {
  if (!spell) return 1;
  if (spell.groupCooldown != null) return Math.max(0, Number(spell.groupCooldown) || 0);
  return SPELL_GROUP_DEFAULT_CD[spellPrimaryGroup(spell)] ?? 1;
}

/**
 * IDs antigos → novo id (saves / hotbar).
 */
export const SPELL_ID_ALIASES: Record<string, string> = {
  mag_heal_0: "exura",
  mag_heal_8: "exura_gran",
  dru_heal_0: "exura",
  dru_heal_8: "exura_gran",
  pal_heal_0: "exura",
  pal_heal_8: "exura_gran",
  // nomes longos legados
  light_healing: "exura",
  intense_healing: "exura_gran",
  ultimate_healing: "exura_vita",
};

export function resolveSpellId(id: string | null | undefined): string | null {
  if (!id) return null;
  const raw = String(id);
  return SPELL_ID_ALIASES[raw] || raw;
}

export const SPELLS: Record<string, SpellDef> = {
  // ═══════════════════════════════════════════
  // CURAS COMPARTILHADAS (exura*)
  // Mage · Druid · Paladin (UH só mage/druid)
  // CD 1s · grupo cura 1s (Ashoria: CD individual 1)
  // ═══════════════════════════════════════════

  /** Light Healing — exura · Lv.8 · 20 mana · Base Power 40 */
  exura: {
    id: "exura",
    classIds: ["mage", "druid", "paladin"],
    name: "exura",
    icon: "💚",
    unlockLevel: 8,
    mana: 20,
    cooldown: 1,
    group: "healing",
    groupCooldown: 1,
    style: "heal",
    basePower: 40,
    desc: "Light Healing · 20 mana · Lv.8+ · cura pequena (ML)",
    effect: {
      kind: "heal",
      // max (lvl×0.2)+(ml×1.795)+11 · min …+(ml×1.4)+8
      xMax: 1.795,
      yMax: 11,
      xMin: 1.4,
      yMin: 8,
      skill: "magic",
    },
  },

  /** Intense Healing — exura gran · Lv.20 · 70 mana · Base Power 120 */
  exura_gran: {
    id: "exura_gran",
    classIds: ["mage", "druid", "paladin"],
    name: "exura gran",
    icon: "💚",
    unlockLevel: 20,
    mana: 70,
    cooldown: 1,
    group: "healing",
    groupCooldown: 1,
    style: "heal",
    basePower: 120,
    desc: "Intense Healing · 70 mana · Lv.20+ · cura média (ML)",
    effect: {
      kind: "heal",
      // max (lvl×0.2)+(ml×5.59)+35 · min …+(ml×3.184)+20
      xMax: 5.59,
      yMax: 35,
      xMin: 3.184,
      yMin: 20,
      skill: "magic",
    },
  },

  /** Ultimate Healing — exura vita · Lv.30 · 160 mana · Base Power 250 · só mage/druid */
  exura_vita: {
    id: "exura_vita",
    classIds: ["mage", "druid"],
    name: "exura vita",
    icon: "💚",
    unlockLevel: 30,
    mana: 160,
    cooldown: 1,
    group: "healing",
    groupCooldown: 1,
    style: "heal",
    basePower: 250,
    desc: "Ultimate Healing · 160 mana · Lv.30+ · cura grande (ML) · só mage/druid",
    effect: {
      kind: "heal",
      // max (lvl×0.2)+(ml×10)+50 · min …+(ml×5.72)+35
      xMax: 10.0,
      yMax: 50,
      xMin: 5.72,
      yMin: 35,
      skill: "magic",
    },
  },

  // ========== KNIGHT (cura própria — não usa exura) ==========
  war_heal_0: {
    id: "war_heal_0",
    classId: "warrior",
    name: "Wound Cleansing",
    icon: "💚",
    unlockLevel: 8,
    mana: 40,
    cooldown: 1,
    group: "healing",
    groupCooldown: 1,
    style: "heal",
    desc: "Wound Cleansing · 40 mana · Lv.8+ (cura knight)",
    effect: {
      kind: "heal",
      xMax: 4.0,
      yMax: 25,
      xMin: 2.2,
      yMin: 12,
      skill: "shielding",
    },
  },
  war_atk_0: {
    id: "war_atk_0",
    classId: "warrior",
    name: "Golpe",
    icon: "⚔️",
    unlockLevel: 0,
    mana: 6,
    cooldown: 2,
    group: "attack",
    groupCooldown: 2,
    style: "melee",
    desc: "Melee: 0.085×Atk×Skill + lvl/5",
    element: "physical",
    effect: { kind: "melee_skill", mult: 1.35 },
  },
  war_heal_8: {
    id: "war_heal_8",
    classId: "warrior",
    name: "Wound Cleansing",
    icon: "💚",
    unlockLevel: 8,
    mana: 40,
    cooldown: 1,
    group: "healing",
    groupCooldown: 1,
    style: "heal",
    desc: "Wound Cleansing: max (lvl×0.2)+(ml×7.95)+51",
    effect: {
      kind: "heal",
      xMax: 7.95,
      yMax: 51,
      xMin: 4.0,
      yMin: 25,
      skill: "shielding",
    },
  },
  war_atk_8: {
    id: "war_atk_8",
    classId: "warrior",
    name: "Berserk",
    icon: "💥",
    unlockLevel: 8,
    mana: 22,
    cooldown: 4,
    group: "attack",
    groupCooldown: 2,
    style: "melee",
    desc: "Melee spell (mult no range físico).",
    element: "physical",
    effect: { kind: "melee_skill", mult: 2.0 },
  },

  // ========== MAGE (ataques) ==========
  mag_atk_0: {
    id: "mag_atk_0",
    classId: "mage",
    name: "Flame Strike",
    icon: "🔥",
    unlockLevel: 0,
    mana: 20,
    cooldown: 2,
    group: "attack",
    groupCooldown: 2,
    style: "magic_fire",
    desc: "Flame Strike (20 mana) · max (lvl×0.2)+(ml×2.203)+13 · precisa de wand",
    element: "fire",
    effect: {
      kind: "magic",
      xMax: 2.203,
      yMax: 13,
      xMin: 1.403,
      yMin: 8,
      element: "fire",
    },
  },
  mag_atk_8: {
    id: "mag_atk_8",
    classId: "mage",
    name: "Energy Strike",
    icon: "⚡",
    unlockLevel: 8,
    mana: 40,
    cooldown: 2,
    group: "attack",
    groupCooldown: 2,
    style: "magic_energy",
    desc: "Strike forte (mesma família Strike).",
    element: "energy",
    effect: {
      kind: "magic",
      xMax: 2.203,
      yMax: 13,
      xMin: 1.403,
      yMin: 8,
      element: "energy",
    },
  },

  // ========== DRUID (ataques + sio) ==========
  dru_atk_0: {
    id: "dru_atk_0",
    classId: "druid",
    name: "Ice Strike",
    icon: "❄️",
    unlockLevel: 0,
    mana: 20,
    cooldown: 2,
    group: "attack",
    groupCooldown: 2,
    style: "magic_ice",
    desc: "Ice Strike (20 mana) · precisa de rod",
    element: "ice",
    effect: {
      kind: "magic",
      xMax: 2.203,
      yMax: 13,
      xMin: 1.403,
      yMin: 8,
      element: "ice",
    },
  },
  dru_atk_8: {
    id: "dru_atk_8",
    classId: "druid",
    name: "Terra Strike",
    icon: "🌍",
    unlockLevel: 8,
    mana: 40,
    cooldown: 2,
    group: "attack",
    groupCooldown: 2,
    style: "magic_earth",
    desc: "Strike terra.",
    element: "poison",
    effect: {
      kind: "magic",
      xMax: 2.203,
      yMax: 13,
      xMin: 1.403,
      yMin: 8,
      element: "poison",
    },
  },
  /** Heal Friend — exura sio (só druid, aliado) */
  exura_sio: {
    id: "exura_sio",
    classId: "druid",
    name: "exura sio",
    icon: "🌿",
    unlockLevel: 18,
    mana: 80,
    cooldown: 1,
    group: "healing",
    groupCooldown: 1,
    style: "heal",
    desc: "Heal Friend · cura aliado (menor HP%)",
    effect: {
      kind: "heal",
      xMax: 10,
      yMax: 30,
      xMin: 5.5,
      yMin: 18,
      skill: "magic",
    },
  },

  // ========== PALADIN (ataques) ==========
  pal_atk_0: {
    id: "pal_atk_0",
    classId: "paladin",
    name: "Tiro Rápido",
    icon: "🏹",
    unlockLevel: 0,
    mana: 7,
    cooldown: 2,
    group: "attack",
    groupCooldown: 2,
    style: "ranged",
    desc: "Distance: 0.09×Atk×Skill + lvl/5 · precisa de bow",
    element: "physical",
    effect: { kind: "distance_skill", mult: 1.25 },
  },
  pal_atk_8: {
    id: "pal_atk_8",
    classId: "paladin",
    name: "Tiro Certeiro",
    icon: "🎯",
    unlockLevel: 8,
    mana: 24,
    cooldown: 2,
    group: "attack",
    groupCooldown: 2,
    style: "ranged",
    desc: "Tiro pesado (Distance × mult).",
    element: "holy",
    effect: { kind: "distance_skill", mult: 1.85 },
  },
};

/** Resolve id (com alias) e devolve a spell. */
export function getSpell(spellId: string | null | undefined): SpellDef | null {
  const id = resolveSpellId(spellId);
  if (!id) return null;
  return SPELLS[id] || null;
}

export function spellBelongsToClass(spell: SpellDef, classId: string): boolean {
  if (!spell) return false;
  if (spell.classIds?.length) return spell.classIds.includes(classId);
  return spell.classId === classId;
}

export function spellsForClass(classId: string): SpellDef[] {
  return Object.values(SPELLS).filter((s) => spellBelongsToClass(s, classId));
}
