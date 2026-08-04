/**
 * Spells — fórmulas TibiaWiki (Update 8.1+):
 *   max = ⌊lvl×0.2⌋ + (mlvl×xMax) + yMax
 *   min = ⌊lvl×0.2⌋ + (mlvl×xMin) + yMin
 *
 * Sistema completo de magias Tibia-like:
 *   Knight: Melee combos físicos + Wound Cleansing
 *   Paladin: Distance + Holy (Divine)
 *   Sorcerer: Fire / Energy / Death (ataque puro)
 *   Druid: Ice / Earth + Curas (suporte)
 *
 * Grupos primários Tibia: Attack / Healing / Support (CDs independentes).
 * AoE spells: simuladas com multiplicadores altos + gate de ataque.
 *
 * @see https://www.tibiawiki.com.br
 */

/** Grupo primário de CD (Tibia: Attack / Healing / Support). */
export type SpellPrimaryGroup = "attack" | "healing" | "support";

export type SpellEffect =
  | { kind: "heal"; xMax: number; yMax: number; xMin: number; yMin: number; skill?: string }
  | { kind: "magic"; xMax: number; yMax: number; xMin: number; yMin: number; element?: string }
  | { kind: "melee_skill"; mult: number }
  | { kind: "distance_skill"; mult: number }
  | { kind: "buff"; buff: string; turns: number };

export type SpellDef = {
  id: string;
  classId?: string;
  classIds?: string[];
  name: string;
  icon: string;
  unlockLevel: number;
  mana: number;
  cooldown: number;
  group?: SpellPrimaryGroup;
  groupCooldown?: number;
  style: string;
  desc: string;
  element?: string;
  basePower?: number;
  /** Se true, spell acerta todos os monstros do box (multiplicador aplicado no alvo primário) */
  aoe?: boolean;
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
  if (spell.effect?.kind === "magic" || spell.effect?.kind === "melee_skill" || spell.effect?.kind === "distance_skill") {
    return "attack";
  }
  return "support";
}

export function spellGroupCooldown(spell: SpellDef | null | undefined): number {
  if (!spell) return 1;
  if (spell.groupCooldown != null) return Math.max(0, Number(spell.groupCooldown) || 0);
  return SPELL_GROUP_DEFAULT_CD[spellPrimaryGroup(spell)] ?? 1;
}

/** IDs antigos → novo id (saves / hotbar). */
export const SPELL_ID_ALIASES: Record<string, string> = {
  mag_heal_0: "exura",
  mag_heal_8: "exura_gran",
  dru_heal_0: "exura",
  dru_heal_8: "exura_gran",
  pal_heal_0: "exura",
  pal_heal_8: "exura_gran",
  light_healing: "exura",
  intense_healing: "exura_gran",
  ultimate_healing: "exura_vita",
  // legacy attack aliases
  war_atk_0: "knight_strike",
  war_atk_8: "berserk",
  war_heal_0: "wound_cleansing",
  war_heal_8: "wound_cleansing",
  mag_atk_0: "flame_strike",
  mag_atk_8: "energy_strike",
  dru_atk_0: "ice_strike",
  dru_atk_8: "terra_strike",
  pal_atk_0: "rapid_shot",
  pal_atk_8: "divine_shot",
};

export function resolveSpellId(id: string | null | undefined): string | null {
  if (!id) return null;
  const raw = String(id);
  return SPELL_ID_ALIASES[raw] || raw;
}

// ═══════════════════════════════════════════════════════════════════
// SPELL DATABASE
// ═══════════════════════════════════════════════════════════════════

export const SPELLS: Record<string, SpellDef> = {

  // ═══════════════════════════════════════════
  // CURAS COMPARTILHADAS
  // ═══════════════════════════════════════════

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
    desc: "Light Healing · 20 mana · Lv.8 · cura pequena",
    effect: { kind: "heal", xMax: 1.795, yMax: 11, xMin: 1.4, yMin: 8, skill: "magic" },
  },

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
    desc: "Intense Healing · 70 mana · Lv.20 · cura média",
    effect: { kind: "heal", xMax: 5.59, yMax: 35, xMin: 3.184, yMin: 20, skill: "magic" },
  },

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
    desc: "Ultimate Healing · 160 mana · Lv.30 · cura grande · só mage/druid",
    effect: { kind: "heal", xMax: 10.0, yMax: 50, xMin: 5.72, yMin: 35, skill: "magic" },
  },

  // ═══════════════════════════════════════════
  // KNIGHT — Melee Combos
  // ═══════════════════════════════════════════

  knight_strike: {
    id: "knight_strike",
    classId: "warrior",
    name: "Golpe Brutal",
    icon: "⚔️",
    unlockLevel: 0,
    mana: 6,
    cooldown: 2,
    group: "attack",
    groupCooldown: 2,
    style: "melee",
    element: "physical",
    desc: "Golpe físico rápido · 6 mana · ×1.35 melee",
    effect: { kind: "melee_skill", mult: 1.35 },
  },

  berserk: {
    id: "berserk",
    classId: "warrior",
    name: "Berserk",
    icon: "💥",
    unlockLevel: 8,
    mana: 22,
    cooldown: 4,
    group: "attack",
    groupCooldown: 2,
    style: "melee",
    element: "physical",
    desc: "Fúria em área · 22 mana · ×2.0 melee",
    aoe: true,
    effect: { kind: "melee_skill", mult: 2.0 },
  },

  wound_cleansing: {
    id: "wound_cleansing",
    classId: "warrior",
    name: "Wound Cleansing",
    icon: "💚",
    unlockLevel: 8,
    mana: 40,
    cooldown: 1,
    group: "healing",
    groupCooldown: 1,
    style: "heal",
    desc: "Cura própria do Knight · 40 mana · escala com Shielding",
    effect: { kind: "heal", xMax: 7.95, yMax: 51, xMin: 4.0, yMin: 25, skill: "shielding" },
  },

  front_sweep: {
    id: "front_sweep",
    classId: "warrior",
    name: "Front Sweep",
    icon: "🌀",
    unlockLevel: 14,
    mana: 45,
    cooldown: 5,
    group: "attack",
    groupCooldown: 2,
    style: "melee",
    element: "physical",
    desc: "Varredura frontal · 45 mana · ×2.8 melee · área",
    aoe: true,
    effect: { kind: "melee_skill", mult: 2.8 },
  },

  fierce_berserk: {
    id: "fierce_berserk",
    classId: "warrior",
    name: "Fierce Berserk",
    icon: "💢",
    unlockLevel: 25,
    mana: 120,
    cooldown: 6,
    group: "attack",
    groupCooldown: 2,
    style: "melee",
    element: "physical",
    desc: "Fúria intensa · 120 mana · ×3.5 melee · área total",
    aoe: true,
    effect: { kind: "melee_skill", mult: 3.5 },
  },

  annihilation: {
    id: "annihilation",
    classId: "warrior",
    name: "Annihilation",
    icon: "☠️",
    unlockLevel: 35,
    mana: 200,
    cooldown: 8,
    group: "attack",
    groupCooldown: 2,
    style: "melee",
    element: "physical",
    desc: "Golpe devastador · 200 mana · ×4.5 melee",
    effect: { kind: "melee_skill", mult: 4.5 },
  },

  whirlwind_throw: {
    id: "whirlwind_throw",
    classId: "warrior",
    name: "Whirlwind Throw",
    icon: "🌪️",
    unlockLevel: 50,
    mana: 160,
    cooldown: 6,
    group: "attack",
    groupCooldown: 2,
    style: "melee",
    element: "physical",
    desc: "Arremesso giratório · 160 mana · ×3.8 melee · ranged melee",
    aoe: true,
    effect: { kind: "melee_skill", mult: 3.8 },
  },

  groundshaker: {
    id: "groundshaker",
    classId: "warrior",
    name: "Groundshaker",
    icon: "💥",
    unlockLevel: 70,
    mana: 300,
    cooldown: 8,
    group: "attack",
    groupCooldown: 2,
    style: "melee",
    element: "physical",
    desc: "Treme-terra · 300 mana · ×5.5 melee · área total",
    aoe: true,
    effect: { kind: "melee_skill", mult: 5.5 },
  },

  brutal_charge: {
    id: "brutal_charge",
    classId: "warrior",
    name: "Brutal Charge",
    icon: "🦬",
    unlockLevel: 90,
    mana: 450,
    cooldown: 7,
    group: "attack",
    groupCooldown: 2,
    style: "melee",
    element: "physical",
    desc: "Investida brutal · 450 mana · ×7.0 melee",
    effect: { kind: "melee_skill", mult: 7.0 },
  },

  executioners_throw: {
    id: "executioners_throw",
    classId: "warrior",
    name: "Executioner's Throw",
    icon: "🪓",
    unlockLevel: 130,
    mana: 550,
    cooldown: 7,
    group: "attack",
    groupCooldown: 2,
    style: "melee",
    element: "physical",
    desc: "Arremesso do carrasco · 550 mana · ×8.0 melee",
    effect: { kind: "melee_skill", mult: 8.0 },
  },

  blood_rage: {
    id: "blood_rage",
    classId: "warrior",
    name: "Blood Rage",
    icon: "🩸",
    unlockLevel: 200,
    mana: 800,
    cooldown: 10,
    group: "attack",
    groupCooldown: 2,
    style: "melee",
    element: "physical",
    desc: "Fúria sangrenta · 800 mana · ×10.0 melee · área total",
    aoe: true,
    effect: { kind: "melee_skill", mult: 10.0 },
  },

  // ═══════════════════════════════════════════
  // PALADIN — Distance + Holy
  // ═══════════════════════════════════════════

  rapid_shot: {
    id: "rapid_shot",
    classId: "paladin",
    name: "Tiro Rápido",
    icon: "🏹",
    unlockLevel: 0,
    mana: 7,
    cooldown: 2,
    group: "attack",
    groupCooldown: 2,
    style: "ranged",
    element: "physical",
    desc: "Tiro veloz · 7 mana · ×1.25 distance",
    effect: { kind: "distance_skill", mult: 1.25 },
  },

  divine_shot: {
    id: "divine_shot",
    classId: "paladin",
    name: "Tiro Divino",
    icon: "🎯",
    unlockLevel: 8,
    mana: 24,
    cooldown: 2,
    group: "attack",
    groupCooldown: 2,
    style: "ranged",
    element: "holy",
    desc: "Tiro sagrado · 24 mana · ×1.85 distance · holy",
    effect: { kind: "distance_skill", mult: 1.85 },
  },

  divine_missile: {
    id: "divine_missile",
    classId: "paladin",
    name: "Divine Missile",
    icon: "✨",
    unlockLevel: 15,
    mana: 40,
    cooldown: 3,
    group: "attack",
    groupCooldown: 2,
    style: "ranged",
    element: "holy",
    desc: "Míssil divino · 40 mana · ×2.2 distance · holy",
    effect: { kind: "distance_skill", mult: 2.2 },
  },

  ethereal_spear: {
    id: "ethereal_spear",
    classId: "paladin",
    name: "Ethereal Spear",
    icon: "🔱",
    unlockLevel: 22,
    mana: 70,
    cooldown: 4,
    group: "attack",
    groupCooldown: 2,
    style: "ranged",
    element: "holy",
    desc: "Lança etérea · 70 mana · ×2.8 distance · holy",
    effect: { kind: "distance_skill", mult: 2.8 },
  },

  divine_caldera: {
    id: "divine_caldera",
    classId: "paladin",
    name: "Divine Caldera",
    icon: "🌟",
    unlockLevel: 30,
    mana: 120,
    cooldown: 6,
    group: "attack",
    groupCooldown: 2,
    style: "ranged",
    element: "holy",
    desc: "Caldeirão divino · 120 mana · ×3.2 distance · área holy",
    aoe: true,
    effect: { kind: "distance_skill", mult: 3.2 },
  },

  holy_flash: {
    id: "holy_flash",
    classId: "paladin",
    name: "Holy Flash",
    icon: "💫",
    unlockLevel: 40,
    mana: 160,
    cooldown: 5,
    group: "attack",
    groupCooldown: 2,
    style: "ranged",
    element: "holy",
    desc: "Clarão sagrado · 160 mana · ×3.8 distance · holy",
    effect: { kind: "distance_skill", mult: 3.8 },
  },

  divine_empowerment: {
    id: "divine_empowerment",
    classId: "paladin",
    name: "Divine Empowerment",
    icon: "⚡",
    unlockLevel: 60,
    mana: 200,
    cooldown: 15,
    group: "support",
    groupCooldown: 2,
    style: "heal",
    element: "holy",
    desc: "Bênção divina · 200 mana · +30% ATK por 15 turnos",
    effect: { kind: "buff", buff: "atk_30", turns: 15 },
  },

  sharpshooter: {
    id: "sharpshooter",
    classId: "paladin",
    name: "Sharpshooter",
    icon: "👁️",
    unlockLevel: 80,
    mana: 280,
    cooldown: 6,
    group: "attack",
    groupCooldown: 2,
    style: "ranged",
    element: "holy",
    desc: "Tiro preciso · 280 mana · ×4.5 distance · holy",
    effect: { kind: "distance_skill", mult: 4.5 },
  },

  holy_nova: {
    id: "holy_nova",
    classId: "paladin",
    name: "Holy Nova",
    icon: "💥",
    unlockLevel: 100,
    mana: 380,
    cooldown: 7,
    group: "attack",
    groupCooldown: 2,
    style: "ranged",
    element: "holy",
    desc: "Nova sagrada · 380 mana · ×5.5 distance · área holy",
    aoe: true,
    effect: { kind: "distance_skill", mult: 5.5 },
  },

  divine_wrath: {
    id: "divine_wrath",
    classId: "paladin",
    name: "Divine Wrath",
    icon: "⚡",
    unlockLevel: 150,
    mana: 550,
    cooldown: 8,
    group: "attack",
    groupCooldown: 2,
    style: "ranged",
    element: "holy",
    desc: "Ira divina · 550 mana · ×7.0 distance · holy",
    effect: { kind: "distance_skill", mult: 7.0 },
  },

  swift_foot: {
    id: "swift_foot",
    classId: "paladin",
    name: "Swift Foot",
    icon: "💨",
    unlockLevel: 25,
    mana: 60,
    cooldown: 30,
    group: "support",
    groupCooldown: 2,
    style: "heal",
    desc: "Velocidade · 60 mana · +20 Speed por 30 turnos",
    effect: { kind: "buff", buff: "speed_20", turns: 30 },
  },

  celestial_arrow: {
    id: "celestial_arrow",
    classId: "paladin",
    name: "Celestial Arrow",
    icon: "🏹",
    unlockLevel: 200,
    mana: 750,
    cooldown: 8,
    group: "attack",
    groupCooldown: 2,
    style: "ranged",
    element: "holy",
    desc: "Flecha celestial · 750 mana · ×9.0 distance · holy",
    effect: { kind: "distance_skill", mult: 9.0 },
  },

  // ═══════════════════════════════════════════
  // SORCERER — Fire / Energy / Death
  // ═══════════════════════════════════════════

  flame_strike: {
    id: "flame_strike",
    classId: "mage",
    name: "Flame Strike",
    icon: "🔥",
    unlockLevel: 0,
    mana: 20,
    cooldown: 2,
    group: "attack",
    groupCooldown: 2,
    style: "magic_fire",
    element: "fire",
    basePower: 15,
    desc: "Golpe de fogo · 20 mana · single target",
    effect: { kind: "magic", xMax: 2.203, yMax: 13, xMin: 1.403, yMin: 8, element: "fire" },
  },

  energy_strike: {
    id: "energy_strike",
    classId: "mage",
    name: "Energy Strike",
    icon: "⚡",
    unlockLevel: 8,
    mana: 40,
    cooldown: 2,
    group: "attack",
    groupCooldown: 2,
    style: "magic_energy",
    element: "energy",
    basePower: 25,
    desc: "Raio elétrico · 40 mana · single target",
    effect: { kind: "magic", xMax: 2.203, yMax: 13, xMin: 1.403, yMin: 8, element: "energy" },
  },

  death_strike: {
    id: "death_strike",
    classId: "mage",
    name: "Death Strike",
    icon: "💀",
    unlockLevel: 13,
    mana: 55,
    cooldown: 3,
    group: "attack",
    groupCooldown: 2,
    style: "magic_energy",
    element: "death",
    basePower: 30,
    desc: "Toque da morte · 55 mana · single target · death",
    effect: { kind: "magic", xMax: 2.8, yMax: 18, xMin: 1.8, yMin: 10, element: "death" },
  },

  fire_wave: {
    id: "fire_wave",
    classId: "mage",
    name: "Fire Wave",
    icon: "🔥",
    unlockLevel: 18,
    mana: 65,
    cooldown: 4,
    group: "attack",
    groupCooldown: 2,
    style: "magic_fire",
    element: "fire",
    basePower: 35,
    desc: "Onda de fogo · 65 mana · área · fire",
    aoe: true,
    effect: { kind: "magic", xMax: 3.5, yMax: 22, xMin: 2.2, yMin: 13, element: "fire" },
  },

  great_fireball: {
    id: "great_fireball",
    classId: "mage",
    name: "Great Fireball",
    icon: "💣",
    unlockLevel: 25,
    mana: 100,
    cooldown: 4,
    group: "attack",
    groupCooldown: 2,
    style: "magic_fire",
    element: "fire",
    basePower: 50,
    desc: "Bola de fogo · 100 mana · área grande · fire",
    aoe: true,
    effect: { kind: "magic", xMax: 4.8, yMax: 28, xMin: 2.8, yMin: 16, element: "fire" },
  },

  energy_beam: {
    id: "energy_beam",
    classId: "mage",
    name: "Energy Beam",
    icon: "⚡",
    unlockLevel: 30,
    mana: 120,
    cooldown: 4,
    group: "attack",
    groupCooldown: 2,
    style: "magic_energy",
    element: "energy",
    basePower: 55,
    desc: "Feixe de energia · 120 mana · single target forte",
    effect: { kind: "magic", xMax: 5.5, yMax: 35, xMin: 3.2, yMin: 18, element: "energy" },
  },

  hells_core: {
    id: "hells_core",
    classId: "mage",
    name: "Hell's Core",
    icon: "🌋",
    unlockLevel: 40,
    mana: 200,
    cooldown: 6,
    group: "attack",
    groupCooldown: 2,
    style: "magic_fire",
    element: "fire",
    basePower: 80,
    desc: "Núcleo infernal · 200 mana · área massiva · fire",
    aoe: true,
    effect: { kind: "magic", xMax: 7.0, yMax: 45, xMin: 4.0, yMin: 25, element: "fire" },
  },

  rage_of_the_skies: {
    id: "rage_of_the_skies",
    classId: "mage",
    name: "Rage of the Skies",
    icon: "🌩️",
    unlockLevel: 50,
    mana: 260,
    cooldown: 5,
    group: "attack",
    groupCooldown: 2,
    style: "magic_energy",
    element: "energy",
    basePower: 100,
    desc: "Fúria dos céus · 260 mana · área · energy",
    aoe: true,
    effect: { kind: "magic", xMax: 8.5, yMax: 55, xMin: 5.0, yMin: 30, element: "energy" },
  },

  death_scythe: {
    id: "death_scythe",
    classId: "mage",
    name: "Death Scythe",
    icon: "🔪",
    unlockLevel: 65,
    mana: 320,
    cooldown: 5,
    group: "attack",
    groupCooldown: 2,
    style: "magic_energy",
    element: "death",
    basePower: 130,
    desc: "Foice da morte · 320 mana · single target · death",
    effect: { kind: "magic", xMax: 10.0, yMax: 65, xMin: 6.0, yMin: 38, element: "death" },
  },

  ultimate_explosion: {
    id: "ultimate_explosion",
    classId: "mage",
    name: "Ultimate Explosion",
    icon: "💥",
    unlockLevel: 80,
    mana: 400,
    cooldown: 6,
    group: "attack",
    groupCooldown: 2,
    style: "magic_fire",
    element: "fire",
    basePower: 160,
    desc: "Explosão suprema · 400 mana · área devastadora · fire",
    aoe: true,
    effect: { kind: "magic", xMax: 12.0, yMax: 80, xMin: 7.0, yMin: 45, element: "fire" },
  },

  eternal_fire: {
    id: "eternal_fire",
    classId: "mage",
    name: "Eternal Fire",
    icon: "🔥",
    unlockLevel: 100,
    mana: 500,
    cooldown: 6,
    group: "attack",
    groupCooldown: 2,
    style: "magic_fire",
    element: "fire",
    basePower: 200,
    desc: "Fogo eterno · 500 mana · área · fire",
    aoe: true,
    effect: { kind: "magic", xMax: 14.0, yMax: 100, xMin: 8.5, yMin: 55, element: "fire" },
  },

  lightning_nova: {
    id: "lightning_nova",
    classId: "mage",
    name: "Lightning Nova",
    icon: "⚡",
    unlockLevel: 130,
    mana: 600,
    cooldown: 7,
    group: "attack",
    groupCooldown: 2,
    style: "magic_energy",
    element: "energy",
    basePower: 260,
    desc: "Nova de raios · 600 mana · área massiva · energy",
    aoe: true,
    effect: { kind: "magic", xMax: 16.0, yMax: 120, xMin: 10.0, yMin: 70, element: "energy" },
  },

  infernal_blast: {
    id: "infernal_blast",
    classId: "mage",
    name: "Infernal Blast",
    icon: "💀",
    unlockLevel: 160,
    mana: 720,
    cooldown: 7,
    group: "attack",
    groupCooldown: 2,
    style: "magic_fire",
    element: "fire",
    basePower: 330,
    desc: "Rajada infernal · 720 mana · área · fire+death",
    aoe: true,
    effect: { kind: "magic", xMax: 18.0, yMax: 145, xMin: 11.5, yMin: 85, element: "fire" },
  },

  apocalypse: {
    id: "apocalypse",
    classId: "mage",
    name: "Apocalypse",
    icon: "🌋",
    unlockLevel: 200,
    mana: 900,
    cooldown: 8,
    group: "attack",
    groupCooldown: 2,
    style: "magic_fire",
    element: "fire",
    basePower: 420,
    desc: "Apocalipse · 900 mana · área suprema · fire+energy",
    aoe: true,
    effect: { kind: "magic", xMax: 22.0, yMax: 185, xMin: 14.0, yMin: 105, element: "fire" },
  },

  invisibility: {
    id: "invisibility",
    classId: "mage",
    name: "Invisibility",
    icon: "👻",
    unlockLevel: 35,
    mana: 100,
    cooldown: 30,
    group: "support",
    groupCooldown: 2,
    style: "heal",
    desc: "Invisibilidade · 100 mana · evita dano por 8 turnos",
    effect: { kind: "buff", buff: "invis_8", turns: 8 },
  },

  // ═══════════════════════════════════════════
  // DRUID — Ice / Earth + Heals
  // ═══════════════════════════════════════════

  ice_strike: {
    id: "ice_strike",
    classId: "druid",
    name: "Ice Strike",
    icon: "❄️",
    unlockLevel: 0,
    mana: 20,
    cooldown: 2,
    group: "attack",
    groupCooldown: 2,
    style: "magic_ice",
    element: "ice",
    basePower: 15,
    desc: "Golpe de gelo · 20 mana · single target",
    effect: { kind: "magic", xMax: 2.203, yMax: 13, xMin: 1.403, yMin: 8, element: "ice" },
  },

  terra_strike: {
    id: "terra_strike",
    classId: "druid",
    name: "Terra Strike",
    icon: "🌍",
    unlockLevel: 8,
    mana: 40,
    cooldown: 2,
    group: "attack",
    groupCooldown: 2,
    style: "magic_earth",
    element: "poison",
    basePower: 25,
    desc: "Golpe de terra · 40 mana · single target · earth",
    effect: { kind: "magic", xMax: 2.203, yMax: 13, xMin: 1.403, yMin: 8, element: "poison" },
  },

  ice_wave: {
    id: "ice_wave",
    classId: "druid",
    name: "Ice Wave",
    icon: "❄️",
    unlockLevel: 13,
    mana: 55,
    cooldown: 4,
    group: "attack",
    groupCooldown: 2,
    style: "magic_ice",
    element: "ice",
    basePower: 30,
    desc: "Onda de gelo · 55 mana · área · ice",
    aoe: true,
    effect: { kind: "magic", xMax: 3.5, yMax: 22, xMin: 2.2, yMin: 13, element: "ice" },
  },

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
    desc: "Heal Friend · 80 mana · cura aliado (menor HP%)",
    effect: { kind: "heal", xMax: 10, yMax: 30, xMin: 5.5, yMin: 18, skill: "magic" },
  },

  terra_wave: {
    id: "terra_wave",
    classId: "druid",
    name: "Terra Wave",
    icon: "🌿",
    unlockLevel: 20,
    mana: 70,
    cooldown: 4,
    group: "attack",
    groupCooldown: 2,
    style: "magic_earth",
    element: "poison",
    basePower: 40,
    desc: "Onda de terra · 70 mana · área · earth",
    aoe: true,
    effect: { kind: "magic", xMax: 4.0, yMax: 25, xMin: 2.5, yMin: 14, element: "poison" },
  },

  blossom_healing: {
    id: "blossom_healing",
    classId: "druid",
    name: "Blossom Healing",
    icon: "🌸",
    unlockLevel: 22,
    mana: 100,
    cooldown: 4,
    group: "healing",
    groupCooldown: 1,
    style: "heal",
    desc: "Cura em grupo · 100 mana · cura party toda (pequeno)",
    effect: { kind: "heal", xMax: 8.0, yMax: 40, xMin: 4.5, yMin: 22, skill: "magic" },
  },

  avalanche: {
    id: "avalanche",
    classId: "druid",
    name: "Avalanche",
    icon: "🏔️",
    unlockLevel: 28,
    mana: 110,
    cooldown: 5,
    group: "attack",
    groupCooldown: 2,
    style: "magic_ice",
    element: "ice",
    basePower: 55,
    desc: "Avalanche · 110 mana · área · ice",
    aoe: true,
    effect: { kind: "magic", xMax: 5.0, yMax: 30, xMin: 3.0, yMin: 17, element: "ice" },
  },

  thorn_wall: {
    id: "thorn_wall",
    classId: "druid",
    name: "Thorn Wall",
    icon: "🌵",
    unlockLevel: 35,
    mana: 160,
    cooldown: 5,
    group: "attack",
    groupCooldown: 2,
    style: "magic_earth",
    element: "poison",
    basePower: 70,
    desc: "Muro de espinhos · 160 mana · área · earth",
    aoe: true,
    effect: { kind: "magic", xMax: 6.0, yMax: 38, xMin: 3.5, yMin: 21, element: "poison" },
  },

  eternal_winter: {
    id: "eternal_winter",
    classId: "druid",
    name: "Eternal Winter",
    icon: "🥶",
    unlockLevel: 45,
    mana: 220,
    cooldown: 6,
    group: "attack",
    groupCooldown: 2,
    style: "magic_ice",
    element: "ice",
    basePower: 90,
    desc: "Inverno eterno · 220 mana · área massiva · ice",
    aoe: true,
    effect: { kind: "magic", xMax: 7.5, yMax: 48, xMin: 4.5, yMin: 28, element: "ice" },
  },

  natures_embrace: {
    id: "natures_embrace",
    classId: "druid",
    name: "Nature's Embrace",
    icon: "🌳",
    unlockLevel: 55,
    mana: 290,
    cooldown: 6,
    group: "attack",
    groupCooldown: 2,
    style: "magic_earth",
    element: "poison",
    basePower: 115,
    desc: "Abraço da natureza · 290 mana · área · earth",
    aoe: true,
    effect: { kind: "magic", xMax: 9.0, yMax: 60, xMin: 5.5, yMin: 35, element: "poison" },
  },

  mass_healing: {
    id: "mass_healing",
    classId: "druid",
    name: "Mass Healing",
    icon: "💚",
    unlockLevel: 70,
    mana: 350,
    cooldown: 4,
    group: "healing",
    groupCooldown: 1,
    style: "heal",
    desc: "Cura em massa · 350 mana · cura party toda (grande)",
    effect: { kind: "heal", xMax: 15.0, yMax: 80, xMin: 9.0, yMin: 48, skill: "magic" },
  },

  frost_nova: {
    id: "frost_nova",
    classId: "druid",
    name: "Frost Nova",
    icon: "❄️",
    unlockLevel: 90,
    mana: 450,
    cooldown: 6,
    group: "attack",
    groupCooldown: 2,
    style: "magic_ice",
    element: "ice",
    basePower: 180,
    desc: "Nova de gelo · 450 mana · área massiva · ice",
    aoe: true,
    effect: { kind: "magic", xMax: 12.0, yMax: 85, xMin: 7.5, yMin: 50, element: "ice" },
  },

  paralysis: {
    id: "paralysis",
    classId: "druid",
    name: "Paralysis",
    icon: "🪢",
    unlockLevel: 40,
    mana: 180,
    cooldown: 20,
    group: "support",
    groupCooldown: 2,
    style: "magic_earth",
    element: "poison",
    desc: "Paralisia · 180 mana · stun 1 monstro por 4 turnos",
    effect: { kind: "buff", buff: "paralyze_target", turns: 4 },
  },

  gaias_wrath: {
    id: "gaias_wrath",
    classId: "druid",
    name: "Gaia's Wrath",
    icon: "🌍",
    unlockLevel: 120,
    mana: 580,
    cooldown: 6,
    group: "attack",
    groupCooldown: 2,
    style: "magic_earth",
    element: "poison",
    basePower: 240,
    desc: "Ira de Gaia · 580 mana · área devastadora · earth",
    aoe: true,
    effect: { kind: "magic", xMax: 15.0, yMax: 110, xMin: 9.0, yMin: 65, element: "poison" },
  },

  blizzard: {
    id: "blizzard",
    classId: "druid",
    name: "Blizzard",
    icon: "🌨️",
    unlockLevel: 160,
    mana: 720,
    cooldown: 7,
    group: "attack",
    groupCooldown: 2,
    style: "magic_ice",
    element: "ice",
    basePower: 330,
    desc: "Nevasca · 720 mana · área suprema · ice",
    aoe: true,
    effect: { kind: "magic", xMax: 18.0, yMax: 145, xMin: 11.5, yMin: 85, element: "ice" },
  },

  natures_fury: {
    id: "natures_fury",
    classId: "druid",
    name: "Nature's Fury",
    icon: "🌪️",
    unlockLevel: 200,
    mana: 900,
    cooldown: 8,
    group: "attack",
    groupCooldown: 2,
    style: "magic_ice",
    element: "ice",
    basePower: 420,
    desc: "Fúria da natureza · 900 mana · área suprema · ice+earth",
    aoe: true,
    effect: { kind: "magic", xMax: 22.0, yMax: 185, xMin: 14.0, yMin: 105, element: "ice" },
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
