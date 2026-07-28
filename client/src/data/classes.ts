/**
 * Vocações estilo Tibia.
 * Skills: Melee, Distance, Sword, Axe, Club, Shielding, Magic Level
 * Paladin = Distance + arco (sem foco em escudo).
 * Druida/Mage = Magic Level; cura usa ML (sem skill Healing).
 * Shielding: knight rápido; mages lentos (frágeis, ~30 no global).
 */
export const FIGHTING_KEYS = [
  "melee",
  "distance",
  "sword",
  "axe",
  "club",
  "shielding",
  "magic",
];

export const FIGHTING_LABELS = {
  melee: "Melee Fighting",
  distance: "Distance Fighting",
  sword: "Sword Fighting",
  axe: "Axe Fighting",
  club: "Club Fighting",
  shielding: "Shielding",
  magic: "Magic Level",
};

export const FIGHTING_ICONS = {
  melee: "🗡️",
  distance: "🏹",
  sword: "⚔️",
  axe: "🪓",
  club: "🔨",
  shielding: "🛡️",
  magic: "✨",
};

/**
 * Skills escolhíveis no dummy.
 * Shielding sobe JUNTO só onde faz sentido (knight; mages bem devagar).
 * Knight: sword/axe/club/magic
 * Paladin: distance/magic (sem treino de shield)
 * Mage/Druid: magic (+ shield residual lento)
 */
export function trainSkillsForClass(classId) {
  switch (classId) {
    case "warrior":
      return ["sword", "axe", "club", "magic"];
    case "paladin":
      return ["distance", "magic"];
    case "mage":
    case "druid":
      return ["magic"];
    default:
      return ["distance", "magic"];
  }
}

/**
 * Shielding sobe junto com o dummy?
 * Knight: sim (igual global com escudo).
 * Paladin: não (arco, sem escudo).
 * Mage/Druid: sim, mas gain/constante baixos (frágeis).
 */
export function shieldsWithDummy(classId) {
  return classId === "warrior" || classId === "mage" || classId === "druid";
}

/** Skills base (estilo Tibia ~10.00 / ML 0) */
export function defaultFighting(overrides = {}) {
  return {
    melee: 10,
    distance: 10,
    sword: 10,
    axe: 10,
    club: 10,
    shielding: 10,
    magic: 0,
    ...overrides,
  };
}

export function emptySkillProgress() {
  return {
    melee: 0,
    distance: 0,
    sword: 0,
    axe: 0,
    club: 0,
    shielding: 0,
    magic: 0,
  };
}

/**
 * Normaliza fighting.
 * Migração: saves antigos de paladin usavam `melee` como skill de arco;
 * se `distance` não existir e melee > 10, copia para distance.
 */
export function normalizeFighting(raw, classId = null) {
  const base = defaultFighting();
  if (!raw || typeof raw !== "object") return base;
  for (const k of FIGHTING_KEYS) {
    if (raw[k] != null) base[k] = Number(raw[k]) || 0;
  }
  // legado explícito: campo distance
  if (raw.distance != null) {
    base.distance = Math.max(base.distance, Number(raw.distance) || 10);
  }
  // paladin antigo: melee era o “distance”
  if (
    classId === "paladin" &&
    (raw.distance == null || Number(raw.distance) === 10) &&
    raw.melee != null &&
    Number(raw.melee) > 10
  ) {
    base.distance = Number(raw.melee) || 10;
  }
  return base;
}

export function normalizeSkillProgress(raw, classId = null) {
  const base = emptySkillProgress();
  if (!raw || typeof raw !== "object") return base;
  for (const k of FIGHTING_KEYS) {
    if (raw[k] != null) base[k] = Number(raw[k]) || 0;
  }
  if (
    classId === "paladin" &&
    (raw.distance == null || Number(raw.distance) === 0) &&
    raw.melee != null &&
    Number(raw.melee) > 0
  ) {
    base.distance = Math.max(base.distance, Number(raw.melee) || 0);
  }
  return base;
}

export const CLASSES = {
  warrior: {
    id: "warrior",
    name: "Guerreiro",
    icon: "⚔️",
    portrait: "assets/avatar-knight.png",
    role: "Melee · Knight",
    colors: {
      skin: "#e0b089",
      hair: "#4a3728",
      armor: "#6b7280",
      armorDark: "#3f4654",
      accent: "#c0c8d4",
      weapon: "#d8dee9",
      weaponTip: "#8b9bb4",
    },
    weapon: "sword",
    // skill principal de ataque (arma)
    primarySkill: "sword",
    description:
      "Combate corpo a corpo. Treina Sword/Axe/Club e Shielding. Pouca magia.",
    // Tibia EK: +15 HP · +5 Mana · +25 Cap/lv · regen promo 1HP/4s · 2MP/6s
    baseHp: 80,
    baseMana: 20,
    hpPerLevel: 15,
    manaPerLevel: 5,
    capPerLevel: 25,
    startFighting: defaultFighting({ sword: 10, axe: 10, club: 10, shielding: 10, magic: 0 }),
    skillGain: {
      melee: 0.4,
      sword: 1.0,
      axe: 1.0,
      club: 1.0,
      shielding: 1.0,
      magic: 0.1,
    },
  },
  mage: {
    id: "mage",
    name: "Mago",
    icon: "🔥",
    portrait: "assets/avatar-mago.png",
    role: "Magia de ataque",
    colors: {
      skin: "#e0b089",
      hair: "#2b2b2b",
      armor: "#3b2f6b",
      armorDark: "#241b45",
      accent: "#7c5cff",
      weapon: "#5b8cff",
      weaponTip: "#b56bff",
    },
    weapon: "staff",
    primarySkill: "magic",
    description:
      "Magias de fogo e energia. Magic Level é a força. Frágil no corpo a corpo.",
    // Tibia MS: +5 HP · +30 Mana · +10 Cap/lv · regen promo 1HP/12s · 2MP/2s
    // L1 mana=30 (vocação desde 1; fórmula wiki 30L−150 daria 5 e bloqueia spells)
    baseHp: 150,
    baseMana: 30,
    hpPerLevel: 5,
    manaPerLevel: 30,
    capPerLevel: 10,
    startFighting: defaultFighting({ magic: 0, shielding: 10 }),
    skillGain: {
      melee: 0.15,
      sword: 0.15,
      axe: 0.15,
      club: 0.15,
      shielding: 0.25, // lento: mages frágeis (~30 no global)
      magic: 1.2,
    },
  },
  druid: {
    id: "druid",
    name: "Druida",
    icon: "🌿",
    portrait: "assets/avatar-druid.png",
    role: "Cura · Support",
    colors: {
      skin: "#e0b089",
      hair: "#5c4030",
      armor: "#2f6b4a",
      armorDark: "#1d4530",
      accent: "#3dd68c",
      weapon: "#8fd3a8",
      weaponTip: "#e8f5e9",
    },
    weapon: "rod",
    // Cura e dano usam Magic Level (sem skill Healing)
    primarySkill: "magic",
    description:
      "Support: curas e gelo/terra por Magic Level. Frágil — Shielding sobe devagar.",
    // Tibia ED: iguais ao sorcerer
    baseHp: 150,
    baseMana: 30,
    hpPerLevel: 5,
    manaPerLevel: 30,
    capPerLevel: 10,
    startFighting: defaultFighting({
      magic: 0,
      shielding: 10,
    }),
    skillGain: {
      melee: 0.15,
      sword: 0.15,
      axe: 0.15,
      club: 0.15,
      shielding: 0.25, // lento como sorcerer
      magic: 1.2,
    },
  },
  paladin: {
    id: "paladin",
    name: "Paladino",
    icon: "🏹",
    portrait: "assets/avatar-paladin.png",
    role: "Arco · Distance",
    colors: {
      skin: "#e0b089",
      hair: "#8b5a2b",
      armor: "#8b6914",
      armorDark: "#5c4510",
      accent: "#ffc857",
      weapon: "#c4a35a",
      weaponTip: "#fff3c4",
    },
    weapon: "bow",
    // Tibia: arco/flecha + Distance Fighting — sem escudo
    primarySkill: "distance",
    description:
      "Arco e flecha. Distance Fighting + ATK do arco. Não treina Shielding.",
    // Tibia RP: +10 HP · +15 Mana · +20 Cap/lv · regen promo 1HP/6s · 2MP/3s
    baseHp: 115,
    baseMana: 30,
    hpPerLevel: 10,
    manaPerLevel: 15,
    capPerLevel: 20,
    startFighting: defaultFighting({
      distance: 10,
      melee: 10,
      shielding: 10,
      magic: 0,
    }),
    skillGain: {
      distance: 1.15,
      melee: 0.1,
      sword: 0.2,
      axe: 0.2,
      club: 0.2,
      shielding: 0.0,
      magic: 0.45,
    },
  },
};

/** Ordem fixa: Knight → Paladin → Sorcerer → Druid */
export const CLASS_LIST = [
  CLASSES.warrior,
  CLASSES.paladin,
  CLASSES.mage,
  CLASSES.druid,
];

/**
 * Detecta skill de arma pelo weaponType (catálogo) ou nome.
 * Guerreiro: sword/axe/club · Paladin: distance · Mage/Druid: magic
 */
export function weaponSkillKey(player) {
  const w = player.equipment?.weapon;
  const wt = (w?.weaponType || "").toLowerCase();
  if (wt === "distance" || wt === "bow") return "distance";
  if (wt === "axe") return "axe";
  if (wt === "club") return "club";
  if (wt === "sword") return "sword";
  if (wt === "wand" || wt === "rod") return "magic";

  const name = (w?.name || "").toLowerCase();
  if (/bow|crossbow|arco|spear|lança|throwing|flecha|elvish/.test(name)) return "distance";
  if (/axe|machado|hatchet|battle axe/.test(name)) return "axe";
  if (/club|mace|hammer|maça|clava|morning star/.test(name)) return "club";
  if (/sword|espada|sabre|blade|rapier|spike/.test(name)) return "sword";
  if (/wand|rod|varinha|cajado|ember|pyre|frost|hail/.test(name))
    return "magic";

  const cls = CLASSES[player.classId];
  if (cls?.primarySkill === "magic") return "magic";
  if (cls?.primarySkill === "distance") return "distance";
  if (cls?.primarySkill === "melee") return "melee";
  return "sword";
}
