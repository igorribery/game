// client/src/data/classes.ts
var FIGHTING_KEYS = [
  "melee",
  "distance",
  "sword",
  "axe",
  "club",
  "shielding",
  "magic"
];
var FIGHTING_LABELS = {
  melee: "Melee Fighting",
  distance: "Distance Fighting",
  sword: "Sword Fighting",
  axe: "Axe Fighting",
  club: "Club Fighting",
  shielding: "Shielding",
  magic: "Magic Level"
};
var FIGHTING_ICONS = {
  melee: "\u{1F5E1}\uFE0F",
  distance: "\u{1F3F9}",
  sword: "\u2694\uFE0F",
  axe: "\u{1FA93}",
  club: "\u{1F528}",
  shielding: "\u{1F6E1}\uFE0F",
  magic: "\u2728"
};
function trainSkillsForClass(classId) {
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
function shieldsWithDummy(classId) {
  return classId === "warrior" || classId === "mage" || classId === "druid";
}
function defaultFighting(overrides = {}) {
  return {
    melee: 10,
    distance: 10,
    sword: 10,
    axe: 10,
    club: 10,
    shielding: 10,
    magic: 0,
    ...overrides
  };
}
function emptySkillProgress() {
  return {
    melee: 0,
    distance: 0,
    sword: 0,
    axe: 0,
    club: 0,
    shielding: 0,
    magic: 0
  };
}
function normalizeFighting(raw, classId = null) {
  const base = defaultFighting();
  if (!raw || typeof raw !== "object") return base;
  for (const k of FIGHTING_KEYS) {
    if (raw[k] != null) base[k] = Number(raw[k]) || 0;
  }
  if (raw.distance != null) {
    base.distance = Math.max(base.distance, Number(raw.distance) || 10);
  }
  if (classId === "paladin" && (raw.distance == null || Number(raw.distance) === 10) && raw.melee != null && Number(raw.melee) > 10) {
    base.distance = Number(raw.melee) || 10;
  }
  return base;
}
function normalizeSkillProgress(raw, classId = null) {
  const base = emptySkillProgress();
  if (!raw || typeof raw !== "object") return base;
  for (const k of FIGHTING_KEYS) {
    if (raw[k] != null) base[k] = Number(raw[k]) || 0;
  }
  if (classId === "paladin" && (raw.distance == null || Number(raw.distance) === 0) && raw.melee != null && Number(raw.melee) > 0) {
    base.distance = Math.max(base.distance, Number(raw.melee) || 0);
  }
  return base;
}
var CLASSES = {
  warrior: {
    id: "warrior",
    name: "Guerreiro",
    icon: "\u2694\uFE0F",
    portrait: "assets/avatar-knight.png",
    role: "Melee \xB7 Knight",
    colors: {
      skin: "#e0b089",
      hair: "#4a3728",
      armor: "#6b7280",
      armorDark: "#3f4654",
      accent: "#c0c8d4",
      weapon: "#d8dee9",
      weaponTip: "#8b9bb4"
    },
    weapon: "sword",
    // skill principal de ataque (arma)
    primarySkill: "sword",
    description: "Combate corpo a corpo. Treina Sword/Axe/Club e Shielding. Pouca magia.",
    // Tibia EK: +15 HP · +5 Mana · +25 Cap/lv · regen promo 1HP/4s · 2MP/6s
    baseHp: 80,
    baseMana: 20,
    hpPerLevel: 15,
    manaPerLevel: 5,
    capPerLevel: 25,
    startFighting: defaultFighting({ sword: 10, axe: 10, club: 10, shielding: 10, magic: 0 }),
    skillGain: {
      melee: 0.4,
      sword: 1,
      axe: 1,
      club: 1,
      shielding: 1,
      magic: 0.1
    }
  },
  mage: {
    id: "mage",
    name: "Mago",
    icon: "\u{1F525}",
    portrait: "assets/avatar-mago.png",
    role: "Magia de ataque",
    colors: {
      skin: "#e0b089",
      hair: "#2b2b2b",
      armor: "#3b2f6b",
      armorDark: "#241b45",
      accent: "#7c5cff",
      weapon: "#5b8cff",
      weaponTip: "#b56bff"
    },
    weapon: "staff",
    primarySkill: "magic",
    description: "Magias de fogo e energia. Magic Level \xE9 a for\xE7a. Fr\xE1gil no corpo a corpo.",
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
      shielding: 0.25,
      // lento: mages frágeis (~30 no global)
      magic: 1.2
    }
  },
  druid: {
    id: "druid",
    name: "Druida",
    icon: "\u{1F33F}",
    portrait: "assets/avatar-druid.png",
    role: "Cura \xB7 Support",
    colors: {
      skin: "#e0b089",
      hair: "#5c4030",
      armor: "#2f6b4a",
      armorDark: "#1d4530",
      accent: "#3dd68c",
      weapon: "#8fd3a8",
      weaponTip: "#e8f5e9"
    },
    weapon: "rod",
    // Cura e dano usam Magic Level (sem skill Healing)
    primarySkill: "magic",
    description: "Support: curas e gelo/terra por Magic Level. Fr\xE1gil \u2014 Shielding sobe devagar.",
    // Tibia ED: iguais ao sorcerer
    baseHp: 150,
    baseMana: 30,
    hpPerLevel: 5,
    manaPerLevel: 30,
    capPerLevel: 10,
    startFighting: defaultFighting({
      magic: 0,
      shielding: 10
    }),
    skillGain: {
      melee: 0.15,
      sword: 0.15,
      axe: 0.15,
      club: 0.15,
      shielding: 0.25,
      // lento como sorcerer
      magic: 1.2
    }
  },
  paladin: {
    id: "paladin",
    name: "Paladino",
    icon: "\u{1F3F9}",
    portrait: "assets/avatar-paladin.png",
    role: "Arco \xB7 Distance",
    colors: {
      skin: "#e0b089",
      hair: "#8b5a2b",
      armor: "#8b6914",
      armorDark: "#5c4510",
      accent: "#ffc857",
      weapon: "#c4a35a",
      weaponTip: "#fff3c4"
    },
    weapon: "bow",
    // Tibia: arco/flecha + Distance Fighting — sem escudo
    primarySkill: "distance",
    description: "Arco e flecha. Distance Fighting + ATK do arco. N\xE3o treina Shielding.",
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
      magic: 0
    }),
    skillGain: {
      distance: 1.15,
      melee: 0.1,
      sword: 0.2,
      axe: 0.2,
      club: 0.2,
      shielding: 0,
      magic: 0.45
    }
  }
};
var CLASS_LIST = [
  CLASSES.warrior,
  CLASSES.paladin,
  CLASSES.mage,
  CLASSES.druid
];
function weaponSkillKey(player) {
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

// client/src/data/hunts.ts
var HUNTS = [
  {
    id: "rats",
    name: "Por\xE3o dos Ratos",
    icon: "\u{1F400}",
    reqLevel: 1,
    monsterId: "rat",
    monsterLevel: 1,
    monsters: [
      { id: "rat", level: 1, weight: 4 },
      { id: "bug", level: 1, weight: 1 }
    ],
    description: "Por\xE3o de madeira e pedra. Ratos e algum inseto.",
    color: "#6b5b4b",
    xpBonus: 1,
    bg: "rats"
  },
  {
    id: "bugs",
    name: "Toca dos Insetos",
    icon: "\u{1F41B}",
    reqLevel: 3,
    monsterId: "bug",
    monsterLevel: 3,
    monsters: [
      { id: "bug", level: 3, weight: 4 },
      { id: "rat", level: 2, weight: 2 }
    ],
    description: "Caverna \xFAmida com ninhos e musgo.",
    color: "#4a6b3a",
    xpBonus: 1,
    bg: "bugs"
  },
  {
    id: "trolls",
    name: "Caverna dos Trolls",
    icon: "\u{1F479}",
    reqLevel: 8,
    monsterId: "troll",
    monsterLevel: 8,
    monsters: [
      { id: "troll", level: 8, weight: 4 },
      { id: "rat", level: 5, weight: 1 }
    ],
    description: "Caverna de pedra com ossos e tochas.",
    color: "#5a4a3a",
    xpBonus: 1.05,
    bg: "trolls"
  },
  {
    id: "rotworms",
    name: "T\xFAneis de Rotworm",
    icon: "\u{1FAB1}",
    reqLevel: 8,
    monsterId: "rotworm",
    monsterLevel: 8,
    monsters: [
      { id: "rotworm", level: 8, weight: 4 },
      { id: "bug", level: 6, weight: 1 }
    ],
    description: "T\xFAneis de terra e buracos de verme.",
    color: "#3a4a3a",
    xpBonus: 1.1,
    bg: "rotworms"
  },
  {
    id: "minotaurs",
    name: "Fortaleza Minotauro",
    icon: "\u{1F402}",
    reqLevel: 12,
    monsterId: "minotaur",
    monsterLevel: 12,
    monsters: [
      { id: "minotaur", level: 12, weight: 4 },
      { id: "orc", level: 11, weight: 1 }
    ],
    description: "P\xE1tio de pedra do labirinto minotauro.",
    color: "#4a3a2a",
    xpBonus: 1.1,
    bg: "minotaurs"
  },
  {
    id: "orcs",
    name: "Acampamento Orc",
    icon: "\u{1F47A}",
    reqLevel: 16,
    monsterId: "orc",
    monsterLevel: 16,
    monsters: [
      { id: "orc", level: 16, weight: 4 },
      { id: "troll", level: 12, weight: 1 }
    ],
    description: "Acampamento de guerra com fogueiras e estacas.",
    color: "#3a5a2a",
    xpBonus: 1.15,
    bg: "orcs"
  },
  {
    id: "dragons",
    name: "Covil do Drag\xE3o",
    icon: "\u{1F409}",
    reqLevel: 25,
    monsterId: "dragon",
    monsterLevel: 25,
    monsters: [
      { id: "dragon", level: 25, weight: 3 },
      { id: "minotaur", level: 18, weight: 1 }
    ],
    description: "Rocha vulc\xE2nica e lava. Perigo real.",
    color: "#5a2020",
    xpBonus: 1.2,
    bg: "dragons"
  }
];
function getHunt(id) {
  return HUNTS.find((h) => h.id === id) || null;
}
function isHuntUnlocked(hunt, playerLevel) {
  if (!hunt) return false;
  const need = Number(hunt.reqLevel) || 1;
  return (Number(playerLevel) || 1) >= need;
}
function getHuntMinLevel(hunt) {
  if (!hunt) return 1;
  return Math.max(1, Number(hunt.reqLevel) || 1);
}
var FREE_POTION_MAX_HUNT_LEVEL = 8;
function huntAllowsFreePotions(hunt) {
  if (!hunt) return true;
  return getHuntMinLevel(hunt) <= FREE_POTION_MAX_HUNT_LEVEL;
}
function getHuntMonsterPool(hunt) {
  if (!hunt) return [];
  if (Array.isArray(hunt.monsters) && hunt.monsters.length) {
    return hunt.monsters.map((m) => ({
      id: m.id,
      level: m.level ?? hunt.monsterLevel ?? 1,
      weight: Math.max(1, Number(m.weight) || 1)
    }));
  }
  if (hunt.monsterId) {
    return [
      {
        id: hunt.monsterId,
        level: hunt.monsterLevel ?? 1,
        weight: 1
      }
    ];
  }
  return [];
}
function pickHuntMonster(hunt) {
  const pool = getHuntMonsterPool(hunt);
  if (!pool.length) return null;
  let total = 0;
  for (const m of pool) total += m.weight;
  let r = Math.random() * total;
  for (const m of pool) {
    r -= m.weight;
    if (r <= 0) return m;
  }
  return pool[pool.length - 1];
}

// client/src/data/exerciseWeapons.ts
var EXERCISE_KINDS = {
  sword: {
    kind: "sword",
    skill: "sword",
    name: "Sword",
    icon: "\u{1F5E1}\uFE0F",
    classes: ["warrior"],
    desc: "Treina Sword Fighting"
  },
  axe: {
    kind: "axe",
    skill: "axe",
    name: "Axe",
    icon: "\u{1FA93}",
    classes: ["warrior"],
    desc: "Treina Axe Fighting"
  },
  club: {
    kind: "club",
    skill: "club",
    name: "Club",
    icon: "\u{1F528}",
    classes: ["warrior"],
    desc: "Treina Club Fighting"
  },
  distance: {
    kind: "distance",
    skill: "distance",
    name: "Distance",
    icon: "\u{1F3F9}",
    classes: ["paladin"],
    desc: "Treina Distance Fighting"
  },
  wand: {
    kind: "wand",
    skill: "magic",
    name: "Wand",
    icon: "\u{1FA84}",
    classes: ["mage", "paladin"],
    desc: "Treina Magic Level (sorcerer / paladin)"
  },
  rod: {
    kind: "rod",
    skill: "magic",
    name: "Rod",
    icon: "\u{1F33F}",
    classes: ["druid", "paladin"],
    desc: "Treina Magic Level (druid / paladin)"
  }
};
var EXERCISE_TIERS = [
  {
    id: "500",
    charges: 500,
    durationMin: 60,
    namePrefix: "Exercise",
    price: 500,
    sell: 50
  },
  {
    id: "1500",
    charges: 1500,
    durationMin: 160,
    // 2h40
    namePrefix: "Lasting Exercise",
    price: 1800,
    sell: 150
  },
  {
    id: "5000",
    charges: 5e3,
    durationMin: 420,
    // 7h
    namePrefix: "Durable Exercise",
    price: 6e3,
    sell: 400
  }
];
var EXERCISE_POINTS_PER_MINUTE = 220;
function exerciseCatalogId(kind, tierId) {
  return `exercise_${kind}_${tierId}`;
}
function formatDurationMin(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h <= 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h${String(m).padStart(2, "0")}`;
}
function secondsPerCharge(durationMin, charges) {
  const c = Math.max(1, charges);
  return Math.max(1, durationMin) * 60 / c;
}
function classCanUseExercise(classId, kind) {
  return EXERCISE_KINDS[kind]?.classes.includes(classId) ?? false;
}
function isExerciseItem(item) {
  if (!item) return false;
  if (item.exercise) return true;
  if (item.catalogId && String(item.catalogId).startsWith("exercise_")) return true;
  return false;
}
function durationMinForCharges(maxCharges) {
  const c = Math.max(1, Math.floor(Number(maxCharges) || 500));
  if (c >= 4e3) return 420;
  if (c >= 1200) return 160;
  return 60;
}
function normalizeExerciseItem(item) {
  if (!item || !isExerciseItem(item)) return item;
  item.exercise = true;
  const id = String(item.catalogId || "");
  const m = id.match(/^exercise_([a-z]+)_(\d+)$/);
  if (m) {
    const kind = m[1];
    const tier = EXERCISE_TIERS.find((t) => t.id === m[2]);
    if (EXERCISE_KINDS[kind]) {
      item.exerciseKind = kind;
      item.exerciseSkill = EXERCISE_KINDS[kind].skill;
      if (tier) {
        item.maxCharges = tier.charges;
        item.durationMin = tier.durationMin;
        if (item.charges == null) item.charges = tier.charges;
        item.charges = Math.min(Number(item.charges) || 0, tier.charges);
      }
    }
  }
  if (!item.exerciseKind && id.startsWith("exercise_")) {
    const kind = id.replace("exercise_", "").replace(/_\d+$/, "");
    if (EXERCISE_KINDS[kind]) {
      item.exerciseKind = kind;
      item.exerciseSkill = EXERCISE_KINDS[kind].skill;
    }
  }
  if (item.charges == null) item.charges = item.maxCharges ?? 500;
  if (item.maxCharges == null) item.maxCharges = item.charges;
  item.durationMin = durationMinForCharges(item.maxCharges);
  return item;
}
function buildExerciseCatalogEntries() {
  const out = [];
  for (const kind of Object.values(EXERCISE_KINDS)) {
    for (const tier of EXERCISE_TIERS) {
      const id = exerciseCatalogId(kind.kind, tier.id);
      const weaponType = kind.kind === "wand" ? "wand" : kind.kind === "rod" ? "rod" : kind.kind === "distance" ? "distance" : kind.kind;
      out.push({
        id,
        name: `${tier.namePrefix} ${kind.name}`,
        icon: kind.icon,
        slot: "weapon",
        weaponType,
        level: 0,
        rarity: tier.id === "500" ? "common" : tier.id === "1500" ? "uncommon" : "rare",
        stats: { atk: 1 },
        // quase sem dano de combate
        price: tier.price,
        sell: tier.sell,
        weight: 10,
        prefs: kind.classes,
        desc: `${kind.desc} \xB7 ${tier.charges} cargas \xB7 ${formatDurationMin(tier.durationMin)} \xB7 treino r\xE1pido`,
        shopOnly: true,
        exercise: true,
        exerciseKind: kind.kind,
        exerciseSkill: kind.skill,
        charges: tier.charges,
        maxCharges: tier.charges,
        durationMin: tier.durationMin,
        stack: void 0
      });
    }
  }
  return out;
}

// client/src/data/equipmentCatalog.ts
var DEFAULT_WEIGHT = {
  weapon: 45,
  shield: 40,
  helmet: 22,
  armor: 80,
  legs: 35,
  boots: 10,
  amulet: 5,
  ring: 1
};
function getEquipWeight(def) {
  if (def?.weight != null && Number(def.weight) >= 0) return Number(def.weight);
  return DEFAULT_WEIGHT[def?.slot || ""] ?? 10;
}
var EQUIPMENT_CATALOG = [
  // ─── SWORD (2) ───
  {
    id: "sword",
    name: "Sword",
    icon: "\u{1F5E1}\uFE0F",
    slot: "weapon",
    weaponType: "sword",
    level: 0,
    rarity: "common",
    stats: { atk: 14 },
    price: 25,
    sell: 8,
    weight: 35,
    prefs: ["warrior"],
    desc: "Espada b\xE1sica \xB7 Sword Fighting",
    dropMin: 0,
    dropMax: 12
  },
  {
    id: "spike_sword",
    name: "Spike Sword",
    icon: "\u{1F5E1}\uFE0F",
    slot: "weapon",
    weaponType: "sword",
    level: 12,
    rarity: "uncommon",
    stats: { atk: 24 },
    price: 220,
    sell: 70,
    weight: 50,
    prefs: ["warrior"],
    desc: "Espada cravada \xB7 ATK 24 \xB7 Lv.12+",
    dropMin: 8,
    dropMax: 20
  },
  // ─── AXE (2) ───
  {
    id: "hatchet",
    name: "Hatchet",
    icon: "\u{1FA93}",
    slot: "weapon",
    weaponType: "axe",
    level: 0,
    rarity: "common",
    stats: { atk: 15 },
    price: 30,
    sell: 10,
    weight: 35,
    prefs: ["warrior"],
    desc: "Machadinha \xB7 Axe Fighting",
    dropMin: 0,
    dropMax: 12
  },
  {
    id: "battle_axe",
    name: "Battle Axe",
    icon: "\u{1FA93}",
    slot: "weapon",
    weaponType: "axe",
    level: 12,
    rarity: "uncommon",
    stats: { atk: 25 },
    price: 240,
    sell: 75,
    weight: 80,
    prefs: ["warrior"],
    desc: "Machado de batalha \xB7 ATK 25 \xB7 Lv.12+",
    dropMin: 8,
    dropMax: 20
  },
  // ─── CLUB (2) ───
  {
    id: "club",
    name: "Club",
    icon: "\u{1F528}",
    slot: "weapon",
    weaponType: "club",
    level: 0,
    rarity: "common",
    stats: { atk: 13 },
    price: 20,
    sell: 7,
    weight: 25,
    prefs: ["warrior"],
    desc: "Clava simples \xB7 Club Fighting",
    dropMin: 0,
    dropMax: 12
  },
  {
    id: "morning_star",
    name: "Morning Star",
    icon: "\u{1F528}",
    slot: "weapon",
    weaponType: "club",
    level: 12,
    rarity: "uncommon",
    stats: { atk: 25 },
    price: 230,
    sell: 72,
    weight: 54,
    prefs: ["warrior"],
    desc: "Ma\xE7a estrela \xB7 ATK 25 \xB7 Lv.12+",
    dropMin: 8,
    dropMax: 20
  },
  // ─── DISTANCE / BOW (2) ───
  {
    id: "bow",
    name: "Bow",
    icon: "\u{1F3F9}",
    slot: "weapon",
    weaponType: "distance",
    level: 0,
    rarity: "common",
    stats: { atk: 18 },
    price: 50,
    sell: 15,
    weight: 31,
    prefs: ["paladin"],
    desc: "Arco \xB7 Distance Fighting",
    dropMin: 0,
    dropMax: 12
  },
  {
    id: "elvish_bow",
    name: "Elvish Bow",
    icon: "\u{1F3F9}",
    slot: "weapon",
    weaponType: "distance",
    level: 12,
    rarity: "uncommon",
    stats: { atk: 28 },
    price: 280,
    sell: 90,
    weight: 39,
    prefs: ["paladin"],
    desc: "Arco \xE9lfico \xB7 ATK 28 \xB7 Lv.12+",
    dropMin: 8,
    dropMax: 20
  },
  // Flechas: hotbar do paladin (data/arrows.ts) — infinitas, gold/tiro
  // ─── WAND (2) — sorcerer · tiro elemental (nomes Ashoria, não Tibia) ───
  {
    id: "wand_ember",
    name: "Wand Ember",
    icon: "\u{1FA84}",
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
    desc: "Wand inicial \xB7 fogo 2\u20135 \xB7 1 mana/tiro \xB7 alcance 3",
    dropMin: 0,
    dropMax: 12
  },
  {
    id: "wand_pyre",
    name: "Wand Pyre",
    icon: "\u{1FA84}",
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
    desc: "Wand de fogo \xB7 12\u201315 \xB7 2 mana/tiro \xB7 Lv.8+",
    dropMin: 6,
    dropMax: 20
  },
  // ─── ROD (2) — druid · tiro elemental ───
  {
    id: "rod_frost",
    name: "Rod Frost",
    icon: "\u{1F33F}",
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
    desc: "Rod inicial \xB7 gelo 2\u20135 \xB7 1 mana/tiro \xB7 alcance 3",
    dropMin: 0,
    dropMax: 12
  },
  {
    id: "rod_hail",
    name: "Rod Hail",
    icon: "\u{1F319}",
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
    desc: "Rod de gelo \xB7 12\u201315 \xB7 2 mana/tiro \xB7 Lv.8+",
    dropMin: 6,
    dropMax: 20
  },
  // ─── SHIELD (2) ───
  {
    id: "wooden_shield",
    name: "Wooden Shield",
    icon: "\u{1F6E1}\uFE0F",
    slot: "shield",
    level: 0,
    rarity: "common",
    stats: { def: 14 },
    price: 15,
    sell: 5,
    weight: 40,
    prefs: ["warrior"],
    desc: "Escudo de madeira \xB7 +14 DEF",
    dropMin: 0,
    dropMax: 14
  },
  {
    id: "brass_shield",
    name: "Brass Shield",
    icon: "\u{1F6E1}\uFE0F",
    slot: "shield",
    level: 10,
    rarity: "uncommon",
    stats: { def: 22, hp: 10 },
    price: 150,
    sell: 45,
    weight: 50,
    prefs: ["warrior"],
    desc: "Escudo de bronze \xB7 +22 DEF \xB7 Lv.10+",
    dropMin: 6,
    dropMax: 20
  },
  // ─── HELMET (2) ───
  {
    id: "leather_helmet",
    name: "Leather Helmet",
    icon: "\u{1FA96}",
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
    dropMax: 14
  },
  {
    id: "chain_helmet",
    name: "Chain Helmet",
    icon: "\u26D1\uFE0F",
    slot: "helmet",
    level: 10,
    rarity: "uncommon",
    stats: { def: 8, hp: 12 },
    price: 140,
    sell: 40,
    weight: 42,
    prefs: ["warrior", "paladin"],
    desc: "Elmo de malha \xB7 Lv.10+",
    dropMin: 6,
    dropMax: 20
  },
  // ─── ARMOR (2) ───
  {
    id: "leather_armor",
    name: "Leather Armor",
    icon: "\u{1F9BA}",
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
    dropMax: 14
  },
  {
    id: "chain_armor",
    name: "Chain Armor",
    icon: "\u{1F6E1}\uFE0F",
    slot: "armor",
    level: 10,
    rarity: "uncommon",
    stats: { def: 12, hp: 30 },
    price: 200,
    sell: 60,
    weight: 100,
    prefs: ["warrior", "paladin"],
    desc: "Cota de malha \xB7 Lv.10+",
    dropMin: 6,
    dropMax: 20
  },
  // ─── LEGS (2) ───
  {
    id: "leather_legs",
    name: "Leather Legs",
    icon: "\u{1F456}",
    slot: "legs",
    level: 0,
    rarity: "common",
    stats: { def: 3, hp: 8 },
    price: 18,
    sell: 5,
    weight: 18,
    prefs: [],
    desc: "Cal\xE7as de couro",
    dropMin: 0,
    dropMax: 14
  },
  {
    id: "chain_legs",
    name: "Chain Legs",
    icon: "\u{1F456}",
    slot: "legs",
    level: 10,
    rarity: "uncommon",
    stats: { def: 7, hp: 18 },
    price: 120,
    sell: 35,
    weight: 35,
    prefs: ["warrior", "paladin"],
    desc: "Grevas de malha \xB7 Lv.10+",
    dropMin: 6,
    dropMax: 20
  },
  // ─── BOOTS (2) ───
  {
    id: "leather_boots",
    name: "Leather Boots",
    icon: "\u{1F97E}",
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
    dropMax: 14
  },
  {
    id: "boots_of_haste",
    name: "Boots of Haste",
    icon: "\u{1F45F}",
    slot: "boots",
    level: 15,
    rarity: "rare",
    stats: { speed: 20, def: 2 },
    price: 400,
    sell: 120,
    weight: 8,
    prefs: ["paladin", "warrior"],
    desc: "Botas cl\xE1ssicas \xB7 +20 Speed \xB7 Lv.15+",
    dropMin: 12,
    dropMax: 20
  },
  // ─── AMULET (2) ───
  {
    id: "bronze_amulet",
    name: "Bronze Amulet",
    icon: "\u{1F4FF}",
    slot: "amulet",
    level: 0,
    rarity: "common",
    stats: { hp: 15, luck: 1 },
    price: 40,
    sell: 12,
    weight: 5,
    prefs: [],
    desc: "Amuleto de bronze \xB7 +15 HP",
    dropMin: 0,
    dropMax: 16
  },
  {
    id: "protection_amulet",
    name: "Protection Amulet",
    icon: "\u2728",
    slot: "amulet",
    level: 10,
    rarity: "uncommon",
    stats: { def: 3, hp: 25 },
    price: 180,
    sell: 55,
    weight: 6,
    prefs: [],
    desc: "Amuleto de prote\xE7\xE3o \xB7 Lv.10+",
    dropMin: 6,
    dropMax: 20
  },
  // ─── RING (2) ───
  {
    id: "time_ring",
    name: "Time Ring",
    icon: "\u{1F48D}",
    slot: "ring",
    level: 0,
    rarity: "common",
    stats: { speed: 5, luck: 2 },
    price: 80,
    sell: 25,
    weight: 1,
    prefs: [],
    desc: "Anel do tempo \xB7 +5 Speed",
    dropMin: 0,
    dropMax: 16
  },
  {
    id: "energy_ring",
    name: "Energy Ring",
    icon: "\u{1F48D}",
    slot: "ring",
    level: 10,
    rarity: "uncommon",
    stats: { mana: 20, critChance: 2 },
    price: 160,
    sell: 50,
    weight: 1,
    prefs: ["mage", "druid", "paladin"],
    desc: "Anel de energia \xB7 +20 Mana \xB7 Lv.10+",
    dropMin: 6,
    dropMax: 20
  },
  // Exercise weapons geradas em exerciseWeapons.ts (3 tiers × 6 kinds)
  ...buildExerciseCatalogEntries()
];
function shopEquipmentList() {
  return EQUIPMENT_CATALOG.filter((e) => {
    if (e.shopOnly) return true;
    return e.level <= 8 && (e.price == null || e.price >= 0);
  }).filter((e) => e.price != null && e.price > 0);
}
function lootPoolFor(monsterLevel, preferClass) {
  const ml = Math.max(0, monsterLevel);
  let pool = EQUIPMENT_CATALOG.filter(
    (e) => !e.shopOnly && (e.dropMin == null || ml >= e.dropMin) && (e.dropMax == null || ml <= e.dropMax + 4)
  );
  if (preferClass) {
    const pref = pool.filter(
      (e) => !e.prefs?.length || e.prefs.includes(preferClass)
    );
    if (pref.length) pool = pref;
  }
  return pool.length ? pool : EQUIPMENT_CATALOG.filter((e) => !e.shopOnly && e.level <= 5);
}

// client/src/data/shop.ts
var SHOP_FILTERS = [
  { id: "all", label: "Todos", icon: "\u{1F6D2}" },
  { id: "sword", label: "Sword", icon: "\u{1F5E1}\uFE0F" },
  { id: "axe", label: "Axe", icon: "\u{1FA93}" },
  { id: "club", label: "Club", icon: "\u{1F528}" },
  { id: "distance", label: "Distance", icon: "\u{1F3F9}" },
  { id: "wand", label: "Wand", icon: "\u{1FA84}" },
  { id: "rod", label: "Rod", icon: "\u{1F33F}" },
  { id: "shield", label: "Shield", icon: "\u{1F6E1}\uFE0F" },
  { id: "helmet", label: "Helmet", icon: "\u{1FA96}" },
  { id: "armor", label: "Armor", icon: "\u{1F9BA}" },
  { id: "legs", label: "Legs", icon: "\u{1F456}" },
  { id: "boots", label: "Boots", icon: "\u{1F97E}" },
  { id: "amulet", label: "Amulet", icon: "\u{1F4FF}" },
  { id: "ring", label: "Ring", icon: "\u{1F48D}" },
  { id: "exercise", label: "Exercise", icon: "\u2728" }
];
function formatShopDesc(e) {
  if (e.exercise || e.shopOnly) {
    const parts2 = [e.desc];
    if (e.charges) parts2.push(`${e.charges} cargas`);
    if (e.durationMin != null) {
      const h = Math.floor(e.durationMin / 60);
      const m = e.durationMin % 60;
      parts2.push(h > 0 ? m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h` : `${m}m`);
    }
    return parts2.join(" \xB7 ");
  }
  const parts = [e.desc];
  if (e.weight != null) parts.push(`${e.weight} oz`);
  if ((e.weaponType === "wand" || e.weaponType === "rod") && (e.dmgMin != null || e.dmgMax != null)) {
    const lo = e.dmgMin ?? 0;
    const hi = e.dmgMax ?? lo;
    const el2 = e.element || (e.weaponType === "rod" ? "ice" : "fire");
    const mana = e.manaPerShot ?? 1;
    parts.push(`${el2} ${lo}\u2013${hi}`);
    parts.push(`${mana} mana/tiro`);
  } else {
    if (e.stats?.atk != null) parts.push(`ATK ${e.stats.atk}`);
    if (e.stats?.def != null) parts.push(`DEF ${e.stats.def}`);
    if (e.stats?.hp) parts.push(`+${e.stats.hp} HP`);
    if (e.stats?.mana) parts.push(`+${e.stats.mana} Mana`);
    if (e.stats?.speed) parts.push(`+${e.stats.speed} Speed`);
  }
  return parts.join(" \xB7 ");
}
function shopFiltersFor(e) {
  const tags = [];
  if (e.shopOnly || e.id.startsWith("exercise_")) {
    tags.push("exercise");
  }
  if (e.weaponType) {
    tags.push(e.weaponType);
  } else if (e.slot === "shield" || e.slot === "helmet" || e.slot === "armor" || e.slot === "legs" || e.slot === "boots" || e.slot === "amulet" || e.slot === "ring") {
    tags.push(e.slot);
  }
  return tags;
}
function toShop(e) {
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
      durationMin: e.durationMin
    },
    desc: formatShopDesc(e),
    filters: shopFiltersFor(e)
  };
}
var SHOP_ITEMS = shopEquipmentList().map(toShop).sort((a, b) => {
  if (a.category !== b.category) return a.category === "basic" ? -1 : 1;
  return a.name.localeCompare(b.name);
});
function filterShopItems(filter = "all", items = SHOP_ITEMS) {
  if (filter === "all") return items;
  return items.filter((s) => s.filters.includes(filter));
}
function shopFilterCounts(items = SHOP_ITEMS) {
  const counts = {};
  for (const f of SHOP_FILTERS) {
    counts[f.id] = f.id === "all" ? items.length : filterShopItems(f.id, items).length;
  }
  return counts;
}
var NPC_BUY_RATE = 0.55;

// client/src/data/spells.ts
var SPELL_GROUP_DEFAULT_CD = {
  attack: 2,
  healing: 1,
  support: 2
};
function spellPrimaryGroup(spell) {
  if (!spell) return "support";
  if (spell.group) return spell.group;
  if (spell.effect?.kind === "heal" || spell.style === "heal") return "healing";
  if (spell.effect?.kind === "magic" || spell.effect?.kind === "melee_skill" || spell.effect?.kind === "distance_skill") {
    return "attack";
  }
  return "support";
}
function spellGroupCooldown(spell) {
  if (!spell) return 1;
  if (spell.groupCooldown != null) return Math.max(0, Number(spell.groupCooldown) || 0);
  return SPELL_GROUP_DEFAULT_CD[spellPrimaryGroup(spell)] ?? 1;
}
var SPELL_ID_ALIASES = {
  mag_heal_0: "exura",
  mag_heal_8: "exura_gran",
  dru_heal_0: "exura",
  dru_heal_8: "exura_gran",
  pal_heal_0: "exura",
  pal_heal_8: "exura_gran",
  // nomes longos legados
  light_healing: "exura",
  intense_healing: "exura_gran",
  ultimate_healing: "exura_vita"
};
function resolveSpellId(id) {
  if (!id) return null;
  const raw = String(id);
  return SPELL_ID_ALIASES[raw] || raw;
}
var SPELLS = {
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
    icon: "\u{1F49A}",
    unlockLevel: 8,
    mana: 20,
    cooldown: 1,
    group: "healing",
    groupCooldown: 1,
    style: "heal",
    basePower: 40,
    desc: "Light Healing \xB7 20 mana \xB7 Lv.8+ \xB7 cura pequena (ML)",
    effect: {
      kind: "heal",
      // max (lvl×0.2)+(ml×1.795)+11 · min …+(ml×1.4)+8
      xMax: 1.795,
      yMax: 11,
      xMin: 1.4,
      yMin: 8,
      skill: "magic"
    }
  },
  /** Intense Healing — exura gran · Lv.20 · 70 mana · Base Power 120 */
  exura_gran: {
    id: "exura_gran",
    classIds: ["mage", "druid", "paladin"],
    name: "exura gran",
    icon: "\u{1F49A}",
    unlockLevel: 20,
    mana: 70,
    cooldown: 1,
    group: "healing",
    groupCooldown: 1,
    style: "heal",
    basePower: 120,
    desc: "Intense Healing \xB7 70 mana \xB7 Lv.20+ \xB7 cura m\xE9dia (ML)",
    effect: {
      kind: "heal",
      // max (lvl×0.2)+(ml×5.59)+35 · min …+(ml×3.184)+20
      xMax: 5.59,
      yMax: 35,
      xMin: 3.184,
      yMin: 20,
      skill: "magic"
    }
  },
  /** Ultimate Healing — exura vita · Lv.30 · 160 mana · Base Power 250 · só mage/druid */
  exura_vita: {
    id: "exura_vita",
    classIds: ["mage", "druid"],
    name: "exura vita",
    icon: "\u{1F49A}",
    unlockLevel: 30,
    mana: 160,
    cooldown: 1,
    group: "healing",
    groupCooldown: 1,
    style: "heal",
    basePower: 250,
    desc: "Ultimate Healing \xB7 160 mana \xB7 Lv.30+ \xB7 cura grande (ML) \xB7 s\xF3 mage/druid",
    effect: {
      kind: "heal",
      // max (lvl×0.2)+(ml×10)+50 · min …+(ml×5.72)+35
      xMax: 10,
      yMax: 50,
      xMin: 5.72,
      yMin: 35,
      skill: "magic"
    }
  },
  // ========== KNIGHT (cura própria — não usa exura) ==========
  war_heal_0: {
    id: "war_heal_0",
    classId: "warrior",
    name: "Wound Cleansing",
    icon: "\u{1F49A}",
    unlockLevel: 8,
    mana: 40,
    cooldown: 1,
    group: "healing",
    groupCooldown: 1,
    style: "heal",
    desc: "Wound Cleansing \xB7 40 mana \xB7 Lv.8+ (cura knight)",
    effect: {
      kind: "heal",
      xMax: 4,
      yMax: 25,
      xMin: 2.2,
      yMin: 12,
      skill: "shielding"
    }
  },
  war_atk_0: {
    id: "war_atk_0",
    classId: "warrior",
    name: "Golpe",
    icon: "\u2694\uFE0F",
    unlockLevel: 0,
    mana: 6,
    cooldown: 2,
    group: "attack",
    groupCooldown: 2,
    style: "melee",
    desc: "Melee: 0.085\xD7Atk\xD7Skill + lvl/5",
    element: "physical",
    effect: { kind: "melee_skill", mult: 1.35 }
  },
  war_heal_8: {
    id: "war_heal_8",
    classId: "warrior",
    name: "Wound Cleansing",
    icon: "\u{1F49A}",
    unlockLevel: 8,
    mana: 40,
    cooldown: 1,
    group: "healing",
    groupCooldown: 1,
    style: "heal",
    desc: "Wound Cleansing: max (lvl\xD70.2)+(ml\xD77.95)+51",
    effect: {
      kind: "heal",
      xMax: 7.95,
      yMax: 51,
      xMin: 4,
      yMin: 25,
      skill: "shielding"
    }
  },
  war_atk_8: {
    id: "war_atk_8",
    classId: "warrior",
    name: "Berserk",
    icon: "\u{1F4A5}",
    unlockLevel: 8,
    mana: 22,
    cooldown: 4,
    group: "attack",
    groupCooldown: 2,
    style: "melee",
    desc: "Melee spell (mult no range f\xEDsico).",
    element: "physical",
    effect: { kind: "melee_skill", mult: 2 }
  },
  // ========== MAGE (ataques) ==========
  mag_atk_0: {
    id: "mag_atk_0",
    classId: "mage",
    name: "Flame Strike",
    icon: "\u{1F525}",
    unlockLevel: 0,
    mana: 20,
    cooldown: 2,
    group: "attack",
    groupCooldown: 2,
    style: "magic_fire",
    desc: "Flame Strike (20 mana) \xB7 max (lvl\xD70.2)+(ml\xD72.203)+13 \xB7 precisa de wand",
    element: "fire",
    effect: {
      kind: "magic",
      xMax: 2.203,
      yMax: 13,
      xMin: 1.403,
      yMin: 8,
      element: "fire"
    }
  },
  mag_atk_8: {
    id: "mag_atk_8",
    classId: "mage",
    name: "Energy Strike",
    icon: "\u26A1",
    unlockLevel: 8,
    mana: 40,
    cooldown: 2,
    group: "attack",
    groupCooldown: 2,
    style: "magic_energy",
    desc: "Strike forte (mesma fam\xEDlia Strike).",
    element: "energy",
    effect: {
      kind: "magic",
      xMax: 2.203,
      yMax: 13,
      xMin: 1.403,
      yMin: 8,
      element: "energy"
    }
  },
  // ========== DRUID (ataques + sio) ==========
  dru_atk_0: {
    id: "dru_atk_0",
    classId: "druid",
    name: "Ice Strike",
    icon: "\u2744\uFE0F",
    unlockLevel: 0,
    mana: 20,
    cooldown: 2,
    group: "attack",
    groupCooldown: 2,
    style: "magic_ice",
    desc: "Ice Strike (20 mana) \xB7 precisa de rod",
    element: "ice",
    effect: {
      kind: "magic",
      xMax: 2.203,
      yMax: 13,
      xMin: 1.403,
      yMin: 8,
      element: "ice"
    }
  },
  dru_atk_8: {
    id: "dru_atk_8",
    classId: "druid",
    name: "Terra Strike",
    icon: "\u{1F30D}",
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
      element: "poison"
    }
  },
  /** Heal Friend — exura sio (só druid, aliado) */
  exura_sio: {
    id: "exura_sio",
    classId: "druid",
    name: "exura sio",
    icon: "\u{1F33F}",
    unlockLevel: 18,
    mana: 80,
    cooldown: 1,
    group: "healing",
    groupCooldown: 1,
    style: "heal",
    desc: "Heal Friend \xB7 cura aliado (menor HP%)",
    effect: {
      kind: "heal",
      xMax: 10,
      yMax: 30,
      xMin: 5.5,
      yMin: 18,
      skill: "magic"
    }
  },
  // ========== PALADIN (ataques) ==========
  pal_atk_0: {
    id: "pal_atk_0",
    classId: "paladin",
    name: "Tiro R\xE1pido",
    icon: "\u{1F3F9}",
    unlockLevel: 0,
    mana: 7,
    cooldown: 2,
    group: "attack",
    groupCooldown: 2,
    style: "ranged",
    desc: "Distance: 0.09\xD7Atk\xD7Skill + lvl/5 \xB7 precisa de bow",
    element: "physical",
    effect: { kind: "distance_skill", mult: 1.25 }
  },
  pal_atk_8: {
    id: "pal_atk_8",
    classId: "paladin",
    name: "Tiro Certeiro",
    icon: "\u{1F3AF}",
    unlockLevel: 8,
    mana: 24,
    cooldown: 2,
    group: "attack",
    groupCooldown: 2,
    style: "ranged",
    desc: "Tiro pesado (Distance \xD7 mult).",
    element: "holy",
    effect: { kind: "distance_skill", mult: 1.85 }
  }
};
function getSpell(spellId) {
  const id = resolveSpellId(spellId);
  if (!id) return null;
  return SPELLS[id] || null;
}
function spellBelongsToClass(spell, classId) {
  if (!spell) return false;
  if (spell.classIds?.length) return spell.classIds.includes(classId);
  return spell.classId === classId;
}
function spellsForClass(classId) {
  return Object.values(SPELLS).filter((s) => spellBelongsToClass(s, classId));
}

// client/src/data/potions.ts
var POTIONS = {
  // ===== HP (3) =====
  pot_hp_0: {
    id: "pot_hp_0",
    name: "Po\xE7\xE3o de Vida Fraca",
    icon: "\u{1F9EA}",
    type: "hp",
    unlockLevel: 0,
    cost: 0,
    /** Só hunts com reqLevel ≤ 8 */
    freeMaxHuntLevel: FREE_POTION_MAX_HUNT_LEVEL,
    healMin: 30,
    healMax: 50,
    desc: `30\u201350 HP. Gr\xE1tis \xB7 s\xF3 hunts \u2264 Lv.${FREE_POTION_MAX_HUNT_LEVEL}. CD 1s.`
  },
  pot_hp_8: {
    id: "pot_hp_8",
    name: "Po\xE7\xE3o de Vida",
    icon: "\u{1F48A}",
    type: "hp",
    unlockLevel: 8,
    cost: 35,
    healMin: 70,
    healMax: 140,
    desc: "70\u2013140 HP. 35 gold. Qualquer hunt. CD 1s."
  },
  pot_hp_16: {
    id: "pot_hp_16",
    name: "Po\xE7\xE3o de Vida Forte",
    icon: "\u2764\uFE0F\u200D\u{1FA79}",
    type: "hp",
    unlockLevel: 16,
    cost: 80,
    healMin: 150,
    healMax: 250,
    desc: "150\u2013250 HP. 80 gold. Qualquer hunt. CD 1s."
  },
  // ===== MANA (3) =====
  pot_mana_0: {
    id: "pot_mana_0",
    name: "Po\xE7\xE3o de Mana Fraca",
    icon: "\u{1F499}",
    type: "mana",
    unlockLevel: 0,
    cost: 0,
    freeMaxHuntLevel: FREE_POTION_MAX_HUNT_LEVEL,
    manaMin: 20,
    manaMax: 35,
    desc: `20\u201335 Mana. Gr\xE1tis \xB7 s\xF3 hunts \u2264 Lv.${FREE_POTION_MAX_HUNT_LEVEL}. CD 1s.`
  },
  pot_mana_8: {
    id: "pot_mana_8",
    name: "Po\xE7\xE3o de Mana",
    icon: "\u{1F52E}",
    type: "mana",
    unlockLevel: 8,
    cost: 40,
    manaMin: 50,
    manaMax: 100,
    desc: "50\u2013100 Mana. 40 gold. Qualquer hunt. CD 1s."
  },
  pot_mana_16: {
    id: "pot_mana_16",
    name: "Po\xE7\xE3o de Mana Forte",
    icon: "\u{1F4A0}",
    type: "mana",
    unlockLevel: 16,
    cost: 90,
    manaMin: 110,
    manaMax: 180,
    desc: "110\u2013180 Mana. 90 gold. Qualquer hunt. CD 1s."
  }
};
function isFreePotion(potion) {
  if (!potion) return false;
  return (Number(potion.cost) || 0) <= 0;
}
function canUsePotionInContext(player, potion) {
  if (!potion) return { ok: false, reason: "none" };
  if (!isFreePotion(potion)) return { ok: true, reason: null };
  if (player?.location !== "instance" || !player?.currentHuntId) {
    return { ok: true, reason: null };
  }
  const hunt = getHunt(player.currentHuntId);
  if (huntAllowsFreePotions(hunt)) return { ok: true, reason: null };
  return {
    ok: false,
    reason: "hunt",
    msg: `Po\xE7\xE3o gr\xE1tis s\xF3 em hunts at\xE9 Lv.${FREE_POTION_MAX_HUNT_LEVEL} (esta: Lv.${hunt?.reqLevel ?? "?"})`
  };
}
var POTION_LIST = Object.values(POTIONS);
function isPotionOnGlobalCd(player, now = Date.now()) {
  const until = Number(player?.potionCdUntil) || 0;
  return until > now;
}

// client/src/data/arrows.ts
var ARROWS = {
  arrow_0: {
    id: "arrow_0",
    name: "Flecha Simples",
    icon: "\u27B3",
    unlockLevel: 0,
    cost: 0,
    atk: 5,
    desc: "+5 ATK. Gr\xE1tis."
  },
  arrow_8: {
    id: "arrow_8",
    name: "Flecha de A\xE7o",
    icon: "\u{1F3F9}",
    unlockLevel: 8,
    cost: 2,
    atk: 12,
    desc: "+12 ATK. 2 gold/tiro."
  },
  arrow_20: {
    id: "arrow_20",
    name: "Flecha de Obsidiana",
    icon: "\u{1F5A4}",
    unlockLevel: 20,
    cost: 5,
    atk: 20,
    desc: "+20 ATK. 5 gold/tiro."
  }
};
var ARROW_LIST = Object.values(ARROWS);
function getArrow(id) {
  if (!id) return null;
  return ARROWS[id] || null;
}

// client/src/systems/combatSetup.ts
function lvTag(unlockLevel) {
  const n = Number(unlockLevel) || 0;
  return `Lv.${n}`;
}
function isLocked(player, unlockLevel) {
  return (player?.level || 1) < (Number(unlockLevel) || 0);
}
var ATTACK_MOB_OPTIONS = [
  "1",
  "1+",
  "2+",
  "3+",
  "4+",
  "5+",
  "6+",
  "7+",
  "8+"
];
function normalizeAttackWhen(v) {
  if (v != null && ATTACK_MOB_OPTIONS.includes(String(v))) return String(v);
  return "1+";
}
function attackWhenMatches(aliveCount, when) {
  const w = normalizeAttackWhen(when);
  const n = Math.max(0, Math.floor(Number(aliveCount) || 0));
  if (w === "1") return n === 1;
  if (w === "1+") return n >= 1;
  const min = parseInt(w, 10);
  if (!Number.isFinite(min)) return n >= 1;
  return n >= min;
}
function cycleAttackWhen(current, delta = 1) {
  const cur = normalizeAttackWhen(current);
  let i = ATTACK_MOB_OPTIONS.indexOf(cur);
  if (i < 0) i = 1;
  const len = ATTACK_MOB_OPTIONS.length;
  i = (i + (delta >= 0 ? 1 : -1) + len) % len;
  return ATTACK_MOB_OPTIONS[i];
}
function defaultCombatSetup() {
  return {
    heal: [null, null, null, null],
    healPct: [90, 80, 70, 60],
    // usa se HP% do player <= valor
    mana: null,
    manaPct: 35,
    // usa se Mana% <= valor
    attack: [null, null, null, null],
    /** qtd de monstros: "1" | "1+" | "2+" … "8+" */
    attackWhen: ["1+", "1+", "1+", "1+"],
    /** id da flecha selecionada (paladin) */
    arrow: null
  };
}
function clampPct(n) {
  const v = Math.round(Number(n) / 5) * 5;
  return Math.max(5, Math.min(100, v || 5));
}
function migrateSlotId(slot) {
  if (!slot || typeof slot !== "string") return slot || null;
  if (slot.startsWith("spell:")) {
    const id = resolveSpellId(slot.slice(6));
    return id ? `spell:${id}` : slot;
  }
  return slot;
}
function normalizeCombatSetup(raw) {
  const d = defaultCombatSetup();
  if (!raw || typeof raw !== "object") return d;
  if (Array.isArray(raw.heal)) {
    for (let i = 0; i < 4; i++) d.heal[i] = migrateSlotId(raw.heal[i] || null);
  }
  if (Array.isArray(raw.healPct)) {
    for (let i = 0; i < 4; i++) d.healPct[i] = clampPct(raw.healPct[i] ?? d.healPct[i]);
  }
  d.mana = raw.mana || null;
  d.manaPct = clampPct(raw.manaPct ?? 40);
  if (Array.isArray(raw.attack)) {
    for (let i = 0; i < 4; i++) d.attack[i] = migrateSlotId(raw.attack[i] || null);
  }
  if (Array.isArray(raw.attackWhen)) {
    for (let i = 0; i < 4; i++) {
      d.attackWhen[i] = normalizeAttackWhen(raw.attackWhen[i] ?? d.attackWhen[i]);
    }
  } else if (Array.isArray(raw.attackPct)) {
    for (let i = 0; i < 4; i++) d.attackWhen[i] = "1+";
  }
  if (raw.arrow) {
    const id = String(raw.arrow).startsWith("arrow:") ? String(raw.arrow).slice(6) : String(raw.arrow);
    d.arrow = ARROWS[id] ? id : null;
  } else {
    d.arrow = null;
  }
  return d;
}
function healOptions(player) {
  const opts = [
    { value: "", label: "Vazio", icon: "\u2795", kind: "empty", locked: false, sub: "" }
  ];
  for (const p of POTION_LIST.filter((x) => x.type === "hp")) {
    const levelLock = isLocked(player, p.unlockLevel);
    const ctx = canUsePotionInContext(player, p);
    const freeBlock = isFreePotion(p) && !ctx.ok;
    const locked = levelLock || freeBlock;
    const freeTag = isFreePotion(p) ? ` \xB7 gr\xE1tis (hunts \u2264${FREE_POTION_MAX_HUNT_LEVEL})` : p.cost ? ` \xB7 ${p.cost}\u{1FA99}` : "";
    opts.push({
      value: `pot:${p.id}`,
      label: p.name,
      sub: freeBlock ? `\u{1F512} S\xF3 hunts \u2264 Lv.${FREE_POTION_MAX_HUNT_LEVEL}` : `${lvTag(p.unlockLevel)} \xB7 ${p.healMin}\u2013${p.healMax} HP${freeTag} \xB7 CD 1s`,
      icon: p.icon,
      kind: "pot",
      locked,
      unlockLevel: p.unlockLevel
    });
  }
  for (const s of spellsForClass(player.classId)) {
    if (s.effect?.kind !== "heal") continue;
    const locked = isLocked(player, s.unlockLevel);
    opts.push({
      value: `spell:${s.id}`,
      label: s.name,
      sub: `${lvTag(s.unlockLevel)} \xB7 Spell \xB7 ${s.mana} mana \xB7 CD ${s.cooldown}`,
      icon: s.icon,
      kind: "spell",
      locked,
      unlockLevel: s.unlockLevel
    });
  }
  return opts;
}
function manaOptions(player) {
  const opts = [
    { value: "", label: "Vazio", icon: "\u2795", kind: "empty", locked: false, sub: "" }
  ];
  for (const p of POTION_LIST.filter((x) => x.type === "mana")) {
    const levelLock = isLocked(player, p.unlockLevel);
    const ctx = canUsePotionInContext(player, p);
    const freeBlock = isFreePotion(p) && !ctx.ok;
    const locked = levelLock || freeBlock;
    const freeTag = isFreePotion(p) ? ` \xB7 gr\xE1tis (hunts \u2264${FREE_POTION_MAX_HUNT_LEVEL})` : p.cost ? ` \xB7 ${p.cost}\u{1FA99}` : "";
    opts.push({
      value: `pot:${p.id}`,
      label: p.name,
      sub: freeBlock ? `\u{1F512} S\xF3 hunts \u2264 Lv.${FREE_POTION_MAX_HUNT_LEVEL}` : `${lvTag(p.unlockLevel)} \xB7 ${p.manaMin}\u2013${p.manaMax} MP${freeTag} \xB7 CD 1s`,
      icon: p.icon,
      kind: "pot",
      locked,
      unlockLevel: p.unlockLevel
    });
  }
  return opts;
}
function attackOptions(player) {
  const opts = [
    { value: "", label: "Vazio", icon: "\u2795", kind: "empty", locked: false, sub: "" }
  ];
  for (const s of spellsForClass(player.classId)) {
    if (s.effect?.kind === "heal") continue;
    const locked = isLocked(player, s.unlockLevel);
    opts.push({
      value: `spell:${s.id}`,
      label: s.name,
      sub: `${lvTag(s.unlockLevel)} \xB7 ${s.mana} mana \xB7 CD ${s.cooldown}`,
      icon: s.icon,
      kind: "spell",
      locked,
      unlockLevel: s.unlockLevel
    });
  }
  return opts;
}
function arrowOptions(player) {
  const opts = [
    { value: "", label: "Vazio", icon: "\u2795", kind: "empty", locked: false, sub: "" }
  ];
  for (const a of ARROW_LIST) {
    const locked = isLocked(player, a.unlockLevel);
    opts.push({
      value: a.id,
      label: a.name,
      sub: `${lvTag(a.unlockLevel)} \xB7 +${a.atk} ATK${a.cost ? ` \xB7 ${a.cost}\u{1FA99}/tiro` : " \xB7 gr\xE1tis"}`,
      icon: a.icon,
      kind: "arrow",
      locked,
      unlockLevel: a.unlockLevel
    });
  }
  return opts;
}
function parseSlot(value) {
  if (!value) return null;
  if (value === "basic") return { kind: "basic" };
  if (value.startsWith("pot:")) {
    const id = value.slice(4);
    return { kind: "pot", id, potion: POTIONS[id] };
  }
  if (value.startsWith("spell:")) {
    const id = value.slice(6);
    const spell = getSpell(id) || SPELLS[id];
    return { kind: "spell", id: spell?.id || id, spell };
  }
  return null;
}
function slotDisplay(value) {
  if (!value) return { icon: "\u2795", label: "" };
  if (value === "basic") return { icon: "\u2694\uFE0F", label: "B\xE1sico" };
  const arrow = getArrow(value);
  if (arrow) return { icon: arrow.icon, label: arrow.name };
  const p = parseSlot(value);
  if (p?.kind === "pot" && p.potion) return { icon: p.potion.icon, label: p.potion.name };
  if (p?.kind === "spell" && p.spell) return { icon: p.spell.icon, label: p.spell.name };
  return { icon: "\u2753", label: "?" };
}
function getSelectedArrow(player) {
  const setup = normalizeCombatSetup(player?.combatSetup);
  return getArrow(setup.arrow);
}
function chargeArrowShot(player) {
  const arrow = getSelectedArrow(player);
  if (!arrow) return { ok: false, cost: 0, arrow: null, reason: "none" };
  if (player.level < arrow.unlockLevel) {
    return { ok: false, cost: 0, arrow, reason: "level" };
  }
  if (arrow.cost > 0) {
    if ((player.gold || 0) < arrow.cost) {
      return { ok: false, cost: 0, arrow, reason: "gold" };
    }
    player.gold -= arrow.cost;
  }
  return { ok: true, cost: arrow.cost || 0, arrow, reason: null };
}
function spellReady(player, spell) {
  if (!spell) return false;
  if (player.level < spell.unlockLevel) return false;
  if ((player.spellCds?.[spell.id] || 0) > 0) return false;
  const group = spellPrimaryGroup(spell);
  const gcds = player.spellGroupCds || {};
  if ((gcds[group] || 0) > 0) return false;
  if (player.mana < spell.mana) return false;
  return true;
}
function potReady(player, potion) {
  if (!potion) return false;
  if (player.level < potion.unlockLevel) return false;
  if (!canUsePotionInContext(player, potion).ok) return false;
  if (isPotionOnGlobalCd(player)) return false;
  if (potion.cost > 0 && player.gold < potion.cost) return false;
  return true;
}
function pickTurnActions(player, hpMax, manaMax, targetEnemy = null, aliveCount = 1) {
  const setup = normalizeCombatSetup(player.combatSetup);
  const hpPct = Math.round(player.hp / Math.max(1, hpMax) * 100);
  const manaPctNow = Math.round(player.mana / Math.max(1, manaMax) * 100);
  const mobs = Math.max(0, Math.floor(Number(aliveCount) || 0));
  const wandCost = Math.max(
    1,
    Math.floor(Number(player?.equipment?.weapon?.manaPerShot) || 1)
  );
  const needsManaToAttack = player.classId === "mage" || player.classId === "druid";
  const manaCritical = needsManaToAttack && (player.mana || 0) < wandCost;
  let heal = null;
  let mana = null;
  let attack = null;
  if (setup.mana) {
    const thr = setup.manaPct ?? 40;
    if (manaPctNow <= thr || manaCritical) {
      const p = parseSlot(setup.mana);
      if (p?.kind === "pot" && potReady(player, p.potion) && p.potion.type === "mana") {
        mana = { type: "mana", value: setup.mana, parsed: p };
      }
    }
  }
  for (let i = 0; i < 4; i++) {
    const slot = setup.heal[i];
    const thr = setup.healPct[i] ?? 70;
    if (!slot) continue;
    if (hpPct > thr) continue;
    const p = parseSlot(slot);
    if (!p) continue;
    if (p.kind === "pot" && potReady(player, p.potion) && p.potion.type === "hp") {
      heal = { type: "heal", value: slot, parsed: p };
      break;
    }
    if (p.kind === "spell" && spellReady(player, p.spell)) {
      heal = { type: "heal", value: slot, parsed: p };
      break;
    }
  }
  for (let i = 0; i < 4; i++) {
    const slot = setup.attack[i];
    if (!slot) continue;
    const when = setup.attackWhen?.[i] ?? "1+";
    if (!attackWhenMatches(mobs, when)) continue;
    const p = parseSlot(slot);
    if (!p) continue;
    if (p.kind === "basic") {
      attack = { type: "basic", value: "basic", parsed: p };
      break;
    }
    if (p.kind === "spell" && spellReady(player, p.spell)) {
      attack = { type: "attack", value: slot, parsed: p, index: i, when };
      break;
    }
  }
  if (!attack) {
    attack = { type: "basic", value: "basic", parsed: { kind: "basic" } };
  }
  return { heal, mana, attack };
}

// client/src/data/rarities.ts
var RARITIES = {
  common: {
    id: "common",
    name: "Comum",
    color: "#9aa3b2",
    weight: 520,
    statMult: 1,
    sellMult: 1
  },
  uncommon: {
    id: "uncommon",
    name: "Incomum",
    color: "#3dd68c",
    weight: 260,
    statMult: 1.25,
    sellMult: 2
  },
  rare: {
    id: "rare",
    name: "Raro",
    color: "#5b8cff",
    weight: 130,
    statMult: 1.55,
    sellMult: 4
  },
  epic: {
    id: "epic",
    name: "\xC9pico",
    color: "#b56bff",
    weight: 60,
    statMult: 2,
    sellMult: 8
  },
  legendary: {
    id: "legendary",
    name: "Lend\xE1rio",
    color: "#ff9f1c",
    weight: 25,
    statMult: 2.7,
    sellMult: 16
  },
  mythic: {
    id: "mythic",
    name: "M\xEDtico",
    color: "#ff4d9a",
    weight: 5,
    statMult: 3.6,
    sellMult: 40
  }
};
var RARITY_ORDER = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legendary",
  "mythic"
];
function rollRarity(luckBonus = 0) {
  const entries = RARITY_ORDER.map((id) => {
    const r = RARITIES[id];
    let w = r.weight;
    if (id === "common") w = Math.max(40, w - luckBonus * 8);
    else w = w + luckBonus * (RARITY_ORDER.indexOf(id) + 1);
    return { id, w };
  });
  const total = entries.reduce((s, e) => s + e.w, 0);
  let roll = Math.random() * total;
  for (const e of entries) {
    roll -= e.w;
    if (roll <= 0) return e.id;
  }
  return "common";
}

// client/src/data/items.ts
var SLOTS = [
  "helmet",
  "armor",
  "legs",
  "boots",
  "amulet",
  "ring",
  "weapon",
  "shield"
];
var SLOT_NAMES = {
  helmet: "Helmet",
  armor: "Armor",
  legs: "Legs",
  boots: "Boots",
  amulet: "Amuleto",
  ring: "Anel",
  weapon: "Arma",
  shield: "Escudo"
};
var SLOT_ICONS = {
  helmet: "\u{1FA96}",
  armor: "\u{1F9BA}",
  legs: "\u{1F456}",
  boots: "\u{1F97E}",
  amulet: "\u{1F4FF}",
  ring: "\u{1F48D}",
  weapon: "\u2694\uFE0F",
  shield: "\u{1F6E1}\uFE0F"
};
var PAPER_DOLL = [
  ["amulet", "helmet", null],
  ["weapon", "armor", "shield"],
  ["ring", "legs", null],
  [null, "boots", null]
];
var _uid = 1;
function nextItemId() {
  return `item_${Date.now()}_${_uid++}`;
}
function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}
function emptyEquipment() {
  const eq = {};
  for (const s of SLOTS) eq[s] = null;
  return eq;
}
var STARTER_GOLD = 500;
var STARTER_WEAPON_ID = {
  warrior: "sword",
  paladin: "bow",
  mage: "wand_ember",
  druid: "rod_frost"
};
var WAND_ROD_ID_ALIASES = {
  wand_of_vortex: "wand_ember",
  wand_of_dragonbreath: "wand_pyre",
  snakebit_rod: "rod_frost",
  moonlight_rod: "rod_hail"
};
function makeStarterWeapon(classId) {
  const id = STARTER_WEAPON_ID[classId] || STARTER_WEAPON_ID.warrior;
  const def = EQUIPMENT_CATALOG.find((e) => e.id === id);
  if (!def) return null;
  return instantiateEquip(def);
}
function starterEquipment(classId) {
  const eq = emptyEquipment();
  const w = makeStarterWeapon(classId);
  if (w) eq.weapon = w;
  return eq;
}
function hasRequiredWeapon(player) {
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
function patchWandRodItem(item) {
  if (!item) return item;
  const wt = String(item.weaponType || "").toLowerCase();
  if (wt !== "wand" && wt !== "rod") return item;
  if (item.catalogId && WAND_ROD_ID_ALIASES[item.catalogId]) {
    item.catalogId = WAND_ROD_ID_ALIASES[item.catalogId];
  }
  const def = item.catalogId ? EQUIPMENT_CATALOG.find((e) => e.id === item.catalogId) : null;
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
  if (item.stats && typeof item.stats === "object") {
    const s = { ...item.stats };
    delete s.atk;
    delete s.mana;
    item.stats = s;
  }
  return item;
}
function normalizeEquipment(eq) {
  const base = emptyEquipment();
  if (!eq || typeof eq !== "object") return base;
  for (const s of SLOTS) {
    if (eq[s]) base[s] = patchWandRodItem(eq[s]);
  }
  if (eq.accessory && !base.ring) base.ring = patchWandRodItem(eq.accessory);
  if (eq.armor && !base.armor) base.armor = eq.armor;
  if (eq.weapon && !base.weapon) base.weapon = patchWandRodItem(eq.weapon);
  return base;
}
function instantiateEquip(def) {
  const item = {
    uid: nextItemId(),
    name: def.name,
    icon: def.icon,
    slot: def.slot,
    weaponType: def.weaponType,
    rarity: def.rarity,
    level: def.level,
    stats: { ...def.stats || {} },
    sell: def.sell,
    weight: def.weight ?? getEquipWeight(def),
    catalogId: def.id,
    type: "equipment"
  };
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
function generateItem(monsterLevel, opts = {}) {
  const luck = opts.luck || 0;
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
function cloneShopEquipment(shopItem) {
  const base = shopItem.item;
  const item = {
    uid: nextItemId(),
    name: base.name,
    icon: base.icon,
    slot: base.slot,
    weaponType: base.weaponType,
    rarity: base.rarity,
    level: base.level ?? 0,
    stats: { ...base.stats || {} },
    sell: base.sell ?? 1,
    weight: base.weight ?? getEquipWeight(base),
    catalogId: base.catalogId,
    type: "equipment"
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
function makeConsumable(shopDef) {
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
    desc: shopDef.desc
  };
}
function formatStats(stats) {
  if (!stats) return "";
  const labels = {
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
    skillRateShielding: "SHIELD RATE%"
  };
  return Object.entries(stats).filter(([, v]) => v !== 0).map(([k, v]) => `${Number(v) > 0 ? "+" : ""}${v} ${labels[k] || k}`).join(" \xB7 ");
}
function formatItemTooltip(item, opts = {}) {
  if (!item) return "";
  const stackable = item.stackable || item.type === "creature_product";
  const cnt = stackable && item.count != null && item.count > 1 ? ` x${item.count}` : item.count != null && item.count > 1 ? ` x${item.count}` : "";
  const w = opts.weightOz != null ? opts.weightOz : item.weight != null ? Number(item.weight) : null;
  const parts = [`${item.name}${cnt}`];
  if (w != null && Number.isFinite(w)) parts.push(`${w} oz`);
  const isEx = !!item.exercise || item.catalogId && String(item.catalogId).startsWith("exercise_");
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
  } else if (isWandRod && (item.dmgMin != null || item.dmgMax != null)) {
    const lo = Number(item.dmgMin) || 0;
    const hi = Number(item.dmgMax) || lo;
    const el2 = item.element || (wt === "rod" ? "ice" : "fire");
    const mana = Number(item.manaPerShot) || 1;
    const rng = item.range != null ? ` \xB7 alcance ${item.range}` : "";
    parts.push(`${el2} ${lo}\u2013${hi} \xB7 ${mana} mana/tiro${rng}`);
  } else {
    if (stackable) parts.push("empilh\xE1vel");
    const st = formatStats(item.stats);
    if (st) parts.push(st);
    if (item.desc) parts.push(item.desc);
  }
  return parts.join(" \xB7 ");
}

// client/src/systems/stamina.ts
var STAMINA_MAX_MINUTES = 12 * 60;
var REGEN_REAL_MS_PER_STAMINA_MIN = 2 * 60 * 1e3;
var DRAIN_REAL_MS_PER_STAMINA_MIN = 60 * 1e3;
function ensureStaminaFields(player) {
  if (player.staminaMax == null) player.staminaMax = STAMINA_MAX_MINUTES;
  if (player.stamina == null) player.stamina = STAMINA_MAX_MINUTES;
  if (!player.staminaUpdatedAt) player.staminaUpdatedAt = Date.now();
  if (!player.activity) player.activity = "idle";
  return player;
}
function syncStamina(player, now = Date.now()) {
  ensureStaminaFields(player);
  const last = player.staminaUpdatedAt || now;
  const elapsed = Math.max(0, now - last);
  if (elapsed < 1e3) {
    player.staminaUpdatedAt = now;
    return { changed: false, delta: 0 };
  }
  const hunting = player.location === "instance" || player.activity === "hunting";
  let delta = 0;
  if (hunting) {
    const drain = Math.floor(elapsed / DRAIN_REAL_MS_PER_STAMINA_MIN);
    if (drain > 0) {
      const before = player.stamina;
      player.stamina = Math.max(0, player.stamina - drain);
      delta = player.stamina - before;
      player.staminaUpdatedAt = last + drain * DRAIN_REAL_MS_PER_STAMINA_MIN;
    } else {
      return { changed: false, delta: 0 };
    }
  } else {
    const gain = Math.floor(elapsed / REGEN_REAL_MS_PER_STAMINA_MIN);
    if (gain > 0) {
      const before = player.stamina;
      player.stamina = Math.min(player.staminaMax, player.stamina + gain);
      delta = player.stamina - before;
      player.staminaUpdatedAt = last + gain * REGEN_REAL_MS_PER_STAMINA_MIN;
    } else {
      return { changed: false, delta: 0 };
    }
  }
  if (player.stamina <= 0 || player.stamina >= player.staminaMax) {
    player.staminaUpdatedAt = now;
  }
  return { changed: delta !== 0, delta };
}
function getAccountXpMult(_player) {
  return 1;
}
function getXpBonusMult(player) {
  return getAccountXpMult(player);
}
function getXpBonusLabel(player) {
  const m = getXpBonusMult(player);
  const pct = Math.round(m * 100);
  if (m > 1.001) return `+${pct - 100}% XP`;
  if (m < 0.999) return `${pct}% XP`;
  return "100% XP";
}
function getXpBonusBreakdown(player) {
  const acc = getAccountXpMult(player);
  const total = acc;
  return {
    account: acc,
    stamina: 1,
    total,
    totalPct: Math.round(total * 100),
    accountPct: Math.round(acc * 100),
    staminaPct: 100,
    label: getXpBonusLabel(player)
  };
}
function formatStamina(minutes) {
  const m = Math.max(0, Math.floor(minutes || 0));
  const h = Math.floor(m / 60);
  const min = m % 60;
  return `${h}h ${String(min).padStart(2, "0")}m`;
}
function staminaPercent(player) {
  ensureStaminaFields(player);
  return Math.max(0, Math.min(100, player.stamina / player.staminaMax * 100));
}
function canEnterHunt(player) {
  ensureStaminaFields(player);
  syncStamina(player);
  return player.stamina > 0;
}
function setActivity(player, activity) {
  syncStamina(player);
  player.activity = activity;
  if (activity === "hunting") player.location = player.location || "instance";
  player.staminaUpdatedAt = Date.now();
}

// client/src/data/lure.ts
var LURE_OPTIONS = [
  { id: "1-2", min: 1, max: 2, label: "1\u20132" },
  { id: "2-3", min: 2, max: 3, label: "2\u20133" },
  { id: "3-4", min: 3, max: 4, label: "3\u20134" },
  { id: "4-5", min: 4, max: 5, label: "4\u20135" },
  { id: "5-6", min: 5, max: 6, label: "5\u20136" },
  { id: "6-7", min: 6, max: 7, label: "6\u20137" },
  { id: "7-8", min: 7, max: 8, label: "7\u20138" }
];
var DEFAULT_LURE_ID = "1-2";
var SQM_OFFSETS = [
  { dx: -1, dy: -1 },
  // 0 NW
  { dx: 0, dy: -1 },
  // 1 N
  { dx: 1, dy: -1 },
  // 2 NE
  { dx: -1, dy: 0 },
  // 3 W
  { dx: 1, dy: 0 },
  // 4 E
  { dx: -1, dy: 1 },
  // 5 SW
  { dx: 0, dy: 1 },
  // 6 S
  { dx: 1, dy: 1 }
  // 7 SE
];
function getLureOption(id) {
  return LURE_OPTIONS.find((o) => o.id === id) || LURE_OPTIONS[0];
}
function normalizeLureId(id) {
  return getLureOption(id).id;
}
function lureTargetCount(lureId) {
  return Math.min(8, getLureOption(lureId).max);
}
function rollLurePackSize(lureId) {
  const o = getLureOption(lureId);
  const n = Math.random() < 0.5 ? o.min : o.max;
  return Math.min(8, Math.max(1, n));
}

// client/src/data/gameDesign.ts
var PREMIUM_CRIT_CHANCE = 5;
var PREMIUM_CRIT_DAMAGE = 10;
function isPremiumAccount(player, user = null) {
  return !!(player?.isPremium || user?.isPremium || player?.premium);
}

// client/src/systems/formulas.ts
var FIST_ATTACK = 7;
var FIGHT_MODE_FULL = 1;
function rand(a, b) {
  return a + Math.random() * (b - a);
}
function levelTerm(level) {
  return Math.floor(Math.max(1, Number(level) || 1) * 0.2);
}
function getWeaponAttack(player, opts = {}) {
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
function getArmor(player) {
  const eq = normalizeEquipment(player?.equipment);
  let armor = 0;
  for (const slot of Object.keys(eq)) {
    const item = eq[slot];
    if (item?.stats?.def) armor += Number(item.stats.def) || 0;
  }
  return armor;
}
function getAttackSkill(player) {
  const cls = CLASSES[player.classId];
  const f = normalizeFighting(player.fighting || cls?.startFighting, player.classId);
  let key;
  if (cls?.primarySkill === "magic") key = "magic";
  else if (cls?.primarySkill === "distance") key = "distance";
  else key = weaponSkillKey(player);
  let value = Number(f[key] ?? (key === "magic" ? 0 : 10)) || 0;
  if (key === "distance") {
    value = Math.max(value, Number(f.distance) || 0, Number(f.melee) || 0);
  }
  return { key, value };
}
function physicalMaxDamage(weaponAtk, skill, level, opts = {}) {
  const atk = Math.max(1, Number(weaponAtk) || FIST_ATTACK);
  const sk = Math.max(0, Number(skill) || 0);
  const lv = Math.max(1, Number(level) || 1);
  const mode = opts.fightMode ?? FIGHT_MODE_FULL;
  const minPart = lv / 5;
  const factor = opts.distance ? 0.09 : 0.085;
  return factor * mode * atk * sk + minPart;
}
function physicalMinDamage(level, maxDamage, opts = {}) {
  const lv = Math.max(1, Number(level) || 1);
  if (opts.distance) {
    return Math.max(0, Math.round(lv / 5));
  }
  const floorMin = lv / 5;
  if (maxDamage != null && maxDamage > floorMin) {
    return Math.max(floorMin, maxDamage * 0.2);
  }
  return floorMin;
}
function rollPhysicalDamage(opts) {
  const mult = Math.max(0.05, opts.skillMult ?? 1);
  const maxRaw = physicalMaxDamage(opts.weaponAtk, opts.skill, opts.level, {
    distance: opts.distance,
    fightMode: opts.fightMode
  });
  const max = Math.max(1, maxRaw * mult);
  const minRaw = physicalMinDamage(opts.level, max, {
    distance: opts.distance
  });
  const min = Math.max(0, minRaw * (opts.distance ? 1 : mult));
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  const raw = rand(lo, hi);
  return {
    dmg: Math.max(1, Math.floor(raw)),
    min: Math.max(0, Math.floor(lo)),
    max: Math.max(1, Math.floor(hi))
  };
}
function magicDamageRange(opts) {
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
function rollMagicDamage(opts) {
  const { min, max } = magicDamageRange(opts);
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  return {
    dmg: Math.max(0, Math.floor(rand(lo, hi))),
    min: Math.max(0, Math.floor(lo)),
    max: Math.max(0, Math.floor(hi))
  };
}
function healRange(opts) {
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
function rollHeal(opts) {
  const { min, max } = healRange(opts);
  return Math.max(1, Math.floor(rand(Math.min(min, max), Math.max(min, max))));
}
function armorReductionRoll(armor) {
  const A = Math.max(0, Math.floor(Number(armor) || 0));
  if (A <= 0) return 0;
  const minR = Math.floor(A / 2);
  const maxR = A;
  return rand(minR, maxR);
}
function damageAfterDefense(rawDmg, armor, shielding, opts = {}) {
  let dmg = Math.max(0, Number(rawDmg) || 0);
  if (dmg <= 0) return 1;
  const red = armorReductionRoll(armor);
  dmg = Math.max(0, dmg - red);
  const sh = Math.max(0, Number(shielding) || 0);
  if (opts.hasShield !== false && sh > 0) {
    const shieldRed = Math.min(0.25, sh / 100 * 0.5);
    dmg *= 1 - shieldRed;
  }
  return Math.max(1, Math.floor(dmg));
}
function damageAfterMonsterDef(rawDmg, monsterDef) {
  const raw = Math.max(0, Number(rawDmg) || 0);
  if (raw <= 0) return 0;
  const d = Math.max(0, Math.floor(Number(monsterDef) || 0));
  if (d <= 0) return Math.max(1, Math.floor(raw));
  const red = armorReductionRoll(d);
  return Math.max(1, Math.floor(raw - red));
}
function applyCrit(dmg, critChance, critDamagePct) {
  if (critChance > 0 && Math.random() * 100 < critChance) {
    const mult = 1 + Math.max(0, critDamagePct) / 100;
    return { dmg: Math.max(1, Math.round(dmg * mult)), crit: true };
  }
  return { dmg, crit: false };
}
function magicLevelManaConstant(classId) {
  switch (classId) {
    case "warrior":
      return 3;
    case "paladin":
      return 1.4;
    case "mage":
    case "druid":
      return 1.1;
    default:
      return 1.1;
  }
}
function vocationSkillConstant(classId, skillKey) {
  if (skillKey === "magic") return magicLevelManaConstant(classId);
  const tables = {
    warrior: {
      sword: 1.1,
      axe: 1.1,
      club: 1.1,
      melee: 1.1,
      distance: 1.4,
      shielding: 1.1,
      fist: 1.1
    },
    paladin: {
      distance: 1.1,
      melee: 1.2,
      sword: 1.2,
      axe: 1.2,
      club: 1.2,
      shielding: 1.1,
      fist: 1.2
    },
    mage: {
      // sorcerer
      shielding: 1.5,
      melee: 2,
      sword: 2,
      axe: 2,
      club: 2,
      distance: 2,
      fist: 2
    },
    druid: {
      shielding: 1.5,
      melee: 1.8,
      sword: 1.8,
      axe: 1.8,
      club: 1.8,
      distance: 1.8,
      fist: 1.8
    }
  };
  const t = tables[classId] || tables.warrior;
  return t[skillKey] ?? 1.5;
}
function manaForNextMagicLevel(magicLevel, classId) {
  const ml = Math.max(0, Math.floor(Number(magicLevel) || 0));
  const b = magicLevelManaConstant(classId);
  const pow = Math.min(Math.pow(b, ml), 1e15);
  return Math.max(1, Math.floor(1600 * pow));
}
function skillOffset(skillKey) {
  if (skillKey === "magic") return 0;
  return 10;
}
function pointsForNextSkillLevel(skillValue, classId, skillKey) {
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
function triesForSkill(skillValue, classId = "warrior", skillKey = "sword") {
  const full = pointsForNextSkillLevel(skillValue, classId, skillKey);
  if (skillKey === "magic") return Math.max(0.01, full / 100);
  return Math.max(0.25, full / 100);
}
function getSkillTrainRate(player, skillKey) {
  let rate = 1;
  const eq = player?.equipment;
  if (!eq || typeof eq !== "object") return rate;
  for (const slot of Object.keys(eq)) {
    const st = eq[slot]?.stats;
    if (!st) continue;
    if (st.skillRate) rate += Number(st.skillRate) / 100;
    const keyMap = {
      sword: "skillRateSword",
      axe: "skillRateAxe",
      club: "skillRateClub",
      distance: "skillRateDistance",
      magic: "skillRateMagic",
      shielding: "skillRateShielding"
    };
    const specific = keyMap[skillKey];
    if (specific && st[specific]) rate += Number(st[specific]) / 100;
  }
  return Math.max(0.1, rate);
}
function getWandShotRange(player) {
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
    element: w?.element || (isRod ? "ice" : "fire")
  };
}
function previewPhysicalRange(player) {
  const { key, value } = getAttackSkill(player);
  if (key === "magic") {
    const r = getWandShotRange(player);
    return {
      min: r.min,
      max: r.max,
      skillKey: key
    };
  }
  const isDist = key === "distance";
  let sk = value;
  if (isDist) {
    const f = normalizeFighting(player.fighting, player.classId);
    sk = Math.max(value, Number(f.distance) || 0, Number(f.melee) || 0);
  }
  const max = physicalMaxDamage(getWeaponAttack(player), sk, player.level || 1, {
    distance: isDist
  });
  const min = physicalMinDamage(player.level || 1, max, { distance: isDist });
  return {
    min: Math.max(0, Math.floor(min)),
    max: Math.max(1, Math.floor(max)),
    skillKey: key
  };
}

// client/src/systems/vitals.ts
function getCapacityMax(classId, level) {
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
function capPerLevel(classId) {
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
function getHpMaxBase(classId, level) {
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
function getManaMaxBase(classId, level) {
  const L = Math.max(1, Math.floor(Number(level) || 1));
  switch (classId) {
    case "warrior":
      return 5 * (L + 10);
    case "paladin":
      return 15 * (L - 1) + 30;
    case "mage":
    case "druid":
      return 30 * (L - 1) + 30;
    default:
      return 30 * (L - 1) + 30;
  }
}
function getVitalsRegenPerSecond(classId) {
  switch (classId) {
    case "warrior":
      return { hp: 1 / 4, mana: 2 / 6 };
    case "paladin":
      return { hp: 1 / 6, mana: 2 / 3 };
    case "mage":
    case "druid":
      return { hp: 1 / 12, mana: 2 / 2 };
    default:
      return { hp: 1 / 12, mana: 1 / 2 };
  }
}

// client/src/systems/player.ts
function totalXpForLevel(level) {
  const x = Math.max(1, Math.floor(Number(level) || 1));
  if (x <= 1) return 0;
  const poly = x * x * x - 6 * x * x + 17 * x - 12;
  return Math.floor(50 * poly / 3);
}
function xpToNext(level) {
  const L = Math.max(1, Math.floor(Number(level) || 1));
  return totalXpForLevel(L + 1) - totalXpForLevel(L);
}
function normalizeLevelXp(player) {
  if (!player) return player;
  let lv = Math.floor(Number(player.level) || 1);
  if (lv < 1) lv = 1;
  if (lv > 2e3) lv = 2e3;
  player.level = lv;
  let xp = Number(player.xp) || 0;
  if (!Number.isFinite(xp) || xp < 0) xp = 0;
  player.xp = xp;
  return player;
}
function createPlayer(classId, name = "Her\xF3i") {
  const cls = CLASSES[classId];
  if (!cls) throw new Error(`Classe inv\xE1lida: ${classId}`);
  const cleanName = String(name || "Her\xF3i").trim().slice(0, 16) || "Her\xF3i";
  const fighting = normalizeFighting(cls.startFighting);
  const startHp = getHpMaxBase(classId, 1);
  const startMana = getManaMaxBase(classId, 1);
  const combatSetup = defaultCombatSetup();
  if (classId === "mage") combatSetup.attack[0] = "spell:mag_atk_0";
  else if (classId === "druid") combatSetup.attack[0] = "spell:dru_atk_0";
  else if (classId === "warrior") combatSetup.attack[0] = "spell:war_atk_0";
  else if (classId === "paladin") {
    combatSetup.attack[0] = "spell:pal_atk_0";
    combatSetup.arrow = "arrow_0";
  }
  combatSetup.heal[0] = classId === "warrior" ? "spell:war_heal_0" : "pot:pot_hp_0";
  combatSetup.mana = "pot:pot_mana_0";
  combatSetup.attackWhen = ["1+", "1+", "1+", "1+"];
  return {
    name: cleanName,
    classId,
    level: 1,
    xp: 0,
    gold: STARTER_GOLD,
    hp: startHp,
    mana: startMana,
    inventory: [],
    depot: [],
    equipment: starterEquipment(classId),
    fighting,
    skillProgress: emptySkillProgress(),
    spellCds: {},
    /** CD de grupo primário Tibia: attack / healing / support */
    spellGroupCds: { attack: 0, healing: 0, support: 0 },
    potionCds: {},
    /** Timestamp ms — CD global de poção (Tibia 1s) */
    potionCdUntil: 0,
    combatSetup,
    /** Lure da hunt: "1-2" … "7-8" */
    lureId: DEFAULT_LURE_ID,
    kills: 0,
    location: "hub",
    currentHuntId: null,
    autoBattle: true,
    battleSpeed: 1,
    buffs: { atk: 0, def: 0, turns: 0 },
    // stamina
    stamina: STAMINA_MAX_MINUTES,
    staminaMax: STAMINA_MAX_MINUTES,
    staminaUpdatedAt: Date.now(),
    activity: "idle"
    // idle | training | hunting
  };
}
function getVitals(player) {
  const lv = Math.max(1, player.level || 1);
  const eq = getEquipStats(player);
  const hpMax = Math.round(getHpMaxBase(player.classId, lv) + (eq.hp || 0));
  const manaMax = Math.round(getManaMaxBase(player.classId, lv) + (eq.mana || 0));
  return { hpMax, manaMax };
}
function isStackableItem(item) {
  if (!item) return false;
  if (item.stackable) return true;
  if (item.type === "creature_product") return true;
  return false;
}
function getItemWeight(item) {
  if (!item) return 0;
  const unit = item.weight != null && Number(item.weight) >= 0 ? Number(item.weight) : getEquipWeight(item);
  if (isStackableItem(item)) {
    const n = Math.max(1, Number(item.count) || 1);
    return Math.round(unit * n * 10) / 10;
  }
  return Math.max(0, unit);
}
function getPlayerCapacity(player) {
  return getCapacityMax(player.classId, player.level || 1);
}
function getUsedCapacity(player) {
  let used = 0;
  for (const it of player.inventory || []) used += getItemWeight(it);
  const eq = normalizeEquipment(player.equipment);
  for (const slot of Object.keys(eq)) {
    if (eq[slot]) used += getItemWeight(eq[slot]);
  }
  return Math.round(used * 10) / 10;
}
function getFreeCapacity(player) {
  return Math.max(0, getPlayerCapacity(player) - getUsedCapacity(player));
}
function canCarryItem(player, item) {
  const w = getItemWeight(item);
  return getFreeCapacity(player) + 1e-3 >= w;
}
function capacityInfo(player) {
  const max = getPlayerCapacity(player);
  const used = getUsedCapacity(player);
  return {
    max,
    used,
    free: Math.max(0, Math.round((max - used) * 10) / 10),
    perLevel: capPerLevel(player.classId),
    pct: Math.min(100, Math.round(used / Math.max(1, max) * 100))
  };
}
function getEquipStats(player) {
  const total = {
    hp: 0,
    mana: 0,
    atk: 0,
    def: 0,
    critChance: 0,
    critDamage: 0,
    speed: 0,
    luck: 0
  };
  const eq = normalizeEquipment(player.equipment);
  for (const slot of Object.keys(eq)) {
    const item = eq[slot];
    if (!item?.stats) continue;
    for (const [k, v] of Object.entries(item.stats)) {
      const n = Number(v) || 0;
      if (k === "crit") {
        total.critChance += n;
      } else if (k === "critChance" || k === "critDamage" || k === "speed") {
        total[k] = (total[k] || 0) + n;
      } else {
        total[k] = (total[k] || 0) + n;
      }
    }
  }
  return total;
}
function getFinalStats(player, user = null) {
  const cls = CLASSES[player.classId];
  const eq = getEquipStats(player);
  const { hpMax, manaMax } = getVitals(player);
  const f = normalizeFighting(player.fighting || cls.startFighting, player.classId);
  const { key: atkSkillKey, value: skillVal } = getAttackSkill(player);
  const weaponAtk = getWeaponAttack(player);
  const armor = getArmor(player);
  const dmgRange = previewPhysicalRange(player);
  let atkDisplay;
  if (atkSkillKey === "magic") {
    atkDisplay = (dmgRange.min + dmgRange.max) / 2;
  } else {
    const max = physicalMaxDamage(weaponAtk, skillVal, player.level || 1);
    atkDisplay = (max + max * 0.55) / 2;
  }
  let defDisplay = armor + (f.shielding || 10) * 0.35;
  if (player.buffs?.turns > 0) {
    atkDisplay *= 1 + (player.buffs.atk || 0);
    defDisplay *= 1 + (player.buffs.def || 0);
  }
  const speed = eq.speed || 0;
  const premium = isPremiumAccount(player, user);
  let critChance = (eq.critChance || 0) + (premium ? PREMIUM_CRIT_CHANCE : 0);
  let critDamage = (eq.critDamage || 0) + (premium ? PREMIUM_CRIT_DAMAGE : 0);
  critChance = Math.max(0, Math.min(100, Math.round(critChance * 10) / 10));
  critDamage = Math.max(0, Math.min(500, Math.round(critDamage * 10) / 10));
  return {
    hpMax,
    manaMax,
    atk: Math.round(atkDisplay * 10) / 10,
    def: Math.round(defDisplay * 10) / 10,
    weaponAtk,
    armor,
    dmgMin: dmgRange.min,
    dmgMax: dmgRange.max,
    crit: critChance,
    critChance,
    critDamage,
    speed: Math.round(speed * 10) / 10,
    luck: Math.round((eq.luck || 0) * 10) / 10,
    skillVal: Math.round(skillVal * 100) / 100,
    primarySkill: atkSkillKey,
    melee: Math.round((f.melee || 10) * 100) / 100,
    distance: Math.round((f.distance || 10) * 100) / 100,
    sword: Math.round((f.sword || 10) * 100) / 100,
    axe: Math.round((f.axe || 10) * 100) / 100,
    club: Math.round((f.club || 10) * 100) / 100,
    shielding: Math.round((f.shielding || 10) * 100) / 100,
    magic: Math.round((f.magic || 0) * 100) / 100,
    isPremium: premium,
    xpBonusMult: getXpBonusMult(player)
  };
}
function clampVitals(player) {
  const { hpMax, manaMax } = getVitals(player);
  if (player.hp == null || player.hp > hpMax) player.hp = hpMax;
  if (player.mana == null || player.mana > manaMax) player.mana = manaMax;
  if (player.hp < 0) player.hp = 0;
  if (player.mana < 0) player.mana = 0;
  return { hpMax, manaMax };
}
function fullHeal(player) {
  const { hpMax, manaMax } = getVitals(player);
  player.hp = hpMax;
  player.mana = manaMax;
}
function ensureVitalsRegenFields(player, now = Date.now()) {
  if (!player) return player;
  if (player.vitalsRegenAt == null) player.vitalsRegenAt = now;
  if (player._regenHpFrac == null) player._regenHpFrac = 0;
  if (player._regenManaFrac == null) player._regenManaFrac = 0;
  return player;
}
function syncVitalsRegen(player, now = Date.now()) {
  if (!player) return { changed: false, ticks: 0, hp: 0, mana: 0 };
  ensureVitalsRegenFields(player, now);
  if (player.hp == null || player.mana == null) {
    player.vitalsRegenAt = now;
    return { changed: false, ticks: 0, hp: 0, mana: 0 };
  }
  const last = Number(player.vitalsRegenAt) || now;
  const elapsed = Math.max(0, now - last);
  if (elapsed < 50) {
    return { changed: false, ticks: 0, hp: 0, mana: 0 };
  }
  const rate = getVitalsRegenPerSecond(player.classId);
  const sec = elapsed / 1e3;
  const { hpMax, manaMax } = getVitals(player);
  const hpBefore = Number(player.hp) || 0;
  const manaBefore = Number(player.mana) || 0;
  let hpAcc = (Number(player._regenHpFrac) || 0) + sec * rate.hp;
  let manaAcc = (Number(player._regenManaFrac) || 0) + sec * rate.mana;
  const hpGain = Math.floor(hpAcc);
  const manaGain = Math.floor(manaAcc);
  player._regenHpFrac = hpAcc - hpGain;
  player._regenManaFrac = manaAcc - manaGain;
  player.hp = Math.min(hpMax, hpBefore + hpGain);
  player.mana = Math.min(manaMax, manaBefore + manaGain);
  player.vitalsRegenAt = now;
  if (player.hp >= hpMax) player._regenHpFrac = 0;
  if (player.mana >= manaMax) player._regenManaFrac = 0;
  clampVitals(player);
  const dHp = (Number(player.hp) || 0) - hpBefore;
  const dMana = (Number(player.mana) || 0) - manaBefore;
  return {
    changed: dHp !== 0 || dMana !== 0,
    ticks: Math.floor(sec),
    hp: dHp,
    mana: dMana
  };
}
function triesForSkill2(skillValue, classId = "warrior", skillKey = "sword") {
  return triesForSkill(skillValue, classId, skillKey);
}
function skillProgressInfo(player, skillKey) {
  const cls = CLASSES[player.classId];
  const fighting = normalizeFighting(
    player.fighting || cls?.startFighting,
    player.classId
  );
  const progress = normalizeSkillProgress(player.skillProgress, player.classId);
  const key = skillKey;
  const rawVal = fighting[key] ?? (key === "magic" ? 0 : 10);
  const value = Math.round(Number(rawVal) * 100) / 100;
  const need = Math.max(0.25, triesForSkill2(value, player.classId, key));
  const cur = Math.max(0, Number(progress[key]) || 0);
  const fullPts = pointsForNextSkillLevel(value, player.classId, key);
  const frac = value - Math.floor(value);
  const tryFrac = Math.max(0, Math.min(0.999, cur / need));
  const pctToNextInt = Math.max(
    0,
    Math.min(100, Math.round((frac * 100 + tryFrac) * 10) / 10)
  );
  const pct = Math.max(0, Math.min(100, Math.round(tryFrac * 1e3) / 10));
  return {
    key,
    value,
    cur: Math.round(cur * 100) / 100,
    need: Math.round(need * 100) / 100,
    fullPts,
    pct,
    pctToNextInt,
    nextInt: Math.floor(value) + 1
  };
}
function trainSkill(player, skillKey, amount = 1, opts = {}) {
  const cls = CLASSES[player.classId];
  player.fighting = normalizeFighting(
    player.fighting || cls.startFighting,
    player.classId
  );
  player.skillProgress = normalizeSkillProgress(
    player.skillProgress,
    player.classId
  );
  const source = opts.source || "dummy";
  let add = 0;
  if (skillKey === "magic" && source === "mana") {
    add = Math.max(0, Number(amount) || 0);
  } else if (skillKey === "magic") {
    const sourceMult = source === "hunt" ? 0.8 : 1;
    const gainMult = cls.skillGain?.[skillKey] ?? 0.5;
    const itemRate = source === "exercise" ? 1 : getSkillTrainRate(player, skillKey);
    add = Math.max(0, amount * gainMult * itemRate * sourceMult);
  } else {
    const sourceMult = source === "hunt" ? 0.8 : 1;
    const gainMult = cls.skillGain?.[skillKey] ?? 0.5;
    const itemRate = source === "exercise" ? 1 : getSkillTrainRate(player, skillKey);
    const vocationMult = player.classId === "paladin" && skillKey === "distance" ? 1.15 : 1;
    add = Math.max(0, amount * gainMult * itemRate * sourceMult * vocationMult);
  }
  player.skillProgress[skillKey] = (player.skillProgress[skillKey] || 0) + add;
  let ups = 0;
  const maxUps = skillKey === "magic" ? 2e3 : 500;
  while (ups < maxUps) {
    const curSkill = player.fighting[skillKey] || 0;
    const need = triesForSkill2(curSkill, player.classId, skillKey);
    if (player.skillProgress[skillKey] < need) break;
    player.skillProgress[skillKey] -= need;
    player.fighting[skillKey] = Math.round((curSkill + 0.01) * 100) / 100;
    ups += 1;
  }
  return ups;
}
function trainMagicFromMana(player, manaSpent) {
  return trainSkill(player, "magic", manaSpent, { source: "mana" });
}
function gainXp(player, amount) {
  normalizeLevelXp(player);
  const raw = Math.max(0, Math.round(Number(amount) || 0));
  const mult = getXpBonusMult(player);
  const gained = Math.round(raw * mult);
  player.xp += gained;
  let leveled = 0;
  while (player.level < 2e3 && player.xp >= xpToNext(player.level)) {
    player.xp -= xpToNext(player.level);
    player.level += 1;
    leveled += 1;
    fullHeal(player);
  }
  return { leveled, gained, raw, mult };
}
function equipItem(player, itemUid) {
  const idx = player.inventory.findIndex((i) => i.uid === itemUid);
  if (idx < 0) return { ok: false, msg: "Item n\xE3o encontrado" };
  const item = player.inventory[idx];
  if (item.type === "consumable") return { ok: false, msg: "Use a po\xE7\xE3o no invent\xE1rio" };
  if (item.type === "creature_product" || item.stackable) {
    return { ok: false, msg: `${item.name} \xE9 loot de criatura \u2014 venda no NPC` };
  }
  if (!item.slot || !SLOT_NAMES[item.slot]) {
    return { ok: false, msg: "N\xE3o equip\xE1vel neste set" };
  }
  const needLv = Number(item.level) || 0;
  if ((player.level || 1) < needLv) {
    return { ok: false, msg: `Precisa de Nv.${needLv} para equipar ${item.name}` };
  }
  player.equipment = normalizeEquipment(player.equipment);
  const old = player.equipment[item.slot];
  player.equipment[item.slot] = item;
  player.inventory.splice(idx, 1);
  if (old) player.inventory.unshift(old);
  clampVitals(player);
  return { ok: true, msg: `Equipou ${item.name} (${SLOT_NAMES[item.slot]})` };
}
function unequipSlot(player, slot) {
  player.equipment = normalizeEquipment(player.equipment);
  const item = player.equipment[slot];
  if (!item) return { ok: false, msg: "Slot vazio" };
  player.equipment[slot] = null;
  player.inventory.unshift(item);
  clampVitals(player);
  return { ok: true, msg: `Desequipou ${item.name}` };
}
function useConsumable(player, itemUid) {
  const idx = player.inventory.findIndex((i) => i.uid === itemUid);
  if (idx < 0) return { ok: false, msg: "N\xE3o encontrado" };
  const item = player.inventory[idx];
  if (item.type !== "consumable") return { ok: false, msg: "N\xE3o \xE9 consum\xEDvel" };
  const { hpMax, manaMax } = getVitals(player);
  let msg = "";
  if (item.consumable === "hp" || item.healPct || item.healFlat) {
    const heal = item.healFlat ? item.healFlat : Math.round(hpMax * (item.healPct || 0.3));
    player.hp = Math.min(hpMax, player.hp + heal);
    msg = `+${heal} HP`;
  }
  if (item.consumable === "mana" || item.manaPct) {
    const m = Math.round(manaMax * (item.manaPct || 0.3));
    player.mana = Math.min(manaMax, player.mana + m);
    msg = msg ? `${msg}, +${m} Mana` : `+${m} Mana`;
  }
  player.inventory.splice(idx, 1);
  return { ok: true, msg: `Usou ${item.name}: ${msg}` };
}
function moveToDepot(player, itemUid) {
  const idx = player.inventory.findIndex((i) => i.uid === itemUid);
  if (idx < 0) return { ok: false, msg: "N\xE3o encontrado" };
  const item = player.inventory.splice(idx, 1)[0];
  player.depot = player.depot || [];
  player.depot.unshift(item);
  return { ok: true, msg: `Depositou ${item.name}` };
}
function withdrawFromDepot(player, itemUid) {
  player.depot = player.depot || [];
  const idx = player.depot.findIndex((i) => i.uid === itemUid);
  if (idx < 0) return { ok: false, msg: "N\xE3o est\xE1 no depot" };
  const item = player.depot[idx];
  if (!canCarryItem(player, item)) {
    return {
      ok: false,
      msg: `Sem CAP (${getItemWeight(item)} oz \xB7 livre ${getFreeCapacity(player)} oz)`
    };
  }
  player.depot.splice(idx, 1);
  player.inventory.unshift(item);
  return { ok: true, msg: `Retirou ${item.name}` };
}
function addToInventory(player, item) {
  player.inventory = player.inventory || [];
  player.depot = player.depot || [];
  if (isStackableItem(item) && item.catalogId) {
    const addCount = Math.max(1, Number(item.count) || 1);
    const existing = player.inventory.find(
      (i) => isStackableItem(i) && i.catalogId === item.catalogId
    );
    if (existing) {
      const unit = existing.weight != null ? Number(existing.weight) : item.weight != null ? Number(item.weight) : 0.5;
      const extraW = unit * addCount;
      if (getFreeCapacity(player) + 1e-3 < extraW) {
        const dep = player.depot.find(
          (i) => isStackableItem(i) && i.catalogId === item.catalogId
        );
        if (dep) {
          dep.count = (Number(dep.count) || 1) + addCount;
        } else {
          item.count = addCount;
          player.depot.unshift(item);
        }
        return { overflow: true, reason: "cap", stacked: true };
      }
      existing.count = (Number(existing.count) || 1) + addCount;
      return { overflow: false, stacked: true };
    }
  }
  if (!canCarryItem(player, item)) {
    player.depot.unshift(item);
    return { overflow: true, reason: "cap" };
  }
  player.inventory.unshift(item);
  return { overflow: false };
}
function migratePlayer(raw, classId, name) {
  const base = createPlayer(classId || raw?.classId || "warrior", name || raw?.name || "Her\xF3i");
  if (!raw || typeof raw !== "object") return base;
  const huntId = raw.currentHuntId != null && String(raw.currentHuntId).length ? String(raw.currentHuntId) : null;
  const wasHunting = !!huntId && (raw.location === "instance" || raw.activity === "hunting");
  const wasTraining = raw.activity === "training" && !!raw.trainSkillKey && !wasHunting;
  const player = {
    ...base,
    ...raw,
    name: name || raw.name || base.name,
    classId: classId || raw.classId || base.classId,
    equipment: normalizeEquipment(raw.equipment),
    fighting: normalizeFighting(
      raw.fighting || base.fighting,
      classId || raw.classId || base.classId
    ),
    skillProgress: normalizeSkillProgress(
      raw.skillProgress || base.skillProgress,
      classId || raw.classId || base.classId
    ),
    depot: (raw.depot || []).map((it) => patchWandRodItem(it)),
    inventory: (raw.inventory || []).map((it) => patchWandRodItem(it)),
    spellCds: raw.spellCds || {},
    spellGroupCds: {
      attack: 0,
      healing: 0,
      support: 0,
      ...raw.spellGroupCds && typeof raw.spellGroupCds === "object" ? raw.spellGroupCds : {}
    },
    potionCds: {},
    potionCdUntil: Number(raw.potionCdUntil) || 0,
    combatSetup: normalizeCombatSetup(raw.combatSetup),
    lureId: normalizeLureId(raw.lureId || DEFAULT_LURE_ID),
    location: wasHunting ? "instance" : "hub",
    currentHuntId: wasHunting ? huntId : null,
    activity: wasHunting ? "hunting" : wasTraining ? "training" : "idle",
    trainSkillKey: wasTraining ? raw.trainSkillKey : null,
    trainMode: wasTraining ? raw.trainMode || "dummy" : null,
    trainExerciseUid: wasTraining && raw.trainMode === "exercise" ? raw.trainExerciseUid || null : null,
    trainOfflineAt: raw.trainOfflineAt || raw.staminaUpdatedAt || Date.now(),
    exerciseTrainAt: raw.exerciseTrainAt || raw.trainOfflineAt || Date.now(),
    huntOfflineAt: raw.huntOfflineAt || raw.staminaUpdatedAt || Date.now(),
    offlineTrainLeft: raw.offlineTrainLeft,
    offlineTrainMax: raw.offlineTrainMax,
    offlineTrainDay: raw.offlineTrainDay,
    // sessões de analyzer (sobrevivem F5) — nested + flat
    savedHuntSession: wasHunting ? raw.savedHuntSession || null : null,
    savedTrainSession: wasTraining ? raw.savedTrainSession || null : null,
    trainSessionStartedAt: wasTraining ? raw.trainSessionStartedAt ?? null : null,
    trainSessionSkillStart: wasTraining ? raw.trainSessionSkillStart ?? null : null,
    trainSessionSkillBest: wasTraining ? raw.trainSessionSkillBest ?? null : null,
    trainSessionMode: wasTraining ? raw.trainSessionMode ?? null : null,
    trainSessionSkillKey: wasTraining ? raw.trainSessionSkillKey ?? null : null,
    savedInstanceKills: wasHunting ? Number(raw.savedInstanceKills) || 0 : 0,
    buffs: { atk: 0, def: 0, turns: 0 }
  };
  ensureStaminaFields(player);
  ensureVitalsRegenFields(player);
  if (!wasHunting) {
    syncStamina(player);
  }
  if (player.hp != null && player.mana != null) {
    syncVitalsRegen(player);
  }
  delete player.skills;
  delete player.skillPoints;
  delete player.gems;
  delete player.highestZoneIndex;
  delete player.currentZoneId;
  delete player.accessory;
  normalizeLevelXp(player);
  {
    const { hpMax, manaMax } = getVitals(player);
    if (player.hp == null) player.hp = hpMax;
    if (player.mana == null) player.mana = manaMax;
    if ((player.classId === "mage" || player.classId === "druid") && Number(player.mana) <= 5 && manaMax > 5) {
      player.mana = manaMax;
    }
  }
  clampVitals(player);
  return player;
}

// client/src/data/monsters.ts
var MONSTER_TEMPLATES = {
  rat: {
    id: "rat",
    name: "Rato",
    icon: "\u{1F400}",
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
      heal: 100
    },
    lootPreview: [
      { name: "Gold Coin", icon: "\u{1FA99}", chance: "0\u20134" },
      { name: "Cheese", icon: "\u{1F9C0}", chance: "comum" }
    ],
    notes: "Criatura trivial. Ideal para iniciantes."
  },
  bug: {
    id: "bug",
    name: "Bug",
    icon: "\u{1F41B}",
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
      ice: 100
    }
  },
  troll: {
    id: "troll",
    name: "Troll",
    icon: "\u{1F479}",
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
      ice: 100
    }
  },
  minotaur: {
    id: "minotaur",
    name: "Minotauro",
    icon: "\u{1F402}",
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
      ice: 100
    }
  },
  rotworm: {
    id: "rotworm",
    name: "Rotworm",
    icon: "\u{1FAB1}",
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
      ice: 100
    }
  },
  orc: {
    id: "orc",
    name: "Orc",
    icon: "\u{1F47A}",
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
      ice: 100
    }
  },
  dragon: {
    id: "dragon",
    name: "Drag\xE3o",
    icon: "\u{1F409}",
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
      ice: 110
    }
  }
};
function getMonsterElements(templateId) {
  const t = MONSTER_TEMPLATES[templateId];
  return t?.elements || { physical: 100 };
}
function createMonster(templateId, level = 0) {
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
    elements: t.elements ? { ...t.elements } : void 0,
    level,
    hp,
    hpMax: hp,
    atk,
    def,
    xp,
    gold,
    lootChance: t.lootChance,
    isBoss: !!t.isBoss,
    isElite: false
  };
}

// client/src/data/creatureProducts.ts
var CREATURE_PRODUCTS = {
  troll_skin: {
    id: "troll_skin",
    name: "Pele de Troll",
    icon: "\u{1F7EB}",
    weight: 1.05,
    sell: 12,
    desc: "Pele grossa de troll \xB7 usada em melhorias"
  },
  rat_tail: {
    id: "rat_tail",
    name: "Rabo de Rato",
    icon: "\u{1F400}",
    weight: 0.5,
    sell: 2,
    desc: "Rabo de rato \xB7 lixo de ca\xE7ador"
  },
  bug_carapace: {
    id: "bug_carapace",
    name: "Carapa\xE7a de Bug",
    icon: "\u{1FAB2}",
    weight: 0.8,
    sell: 5,
    desc: "Casca de inseto \xB7 leve e r\xEDgida"
  },
  minotaur_leather: {
    id: "minotaur_leather",
    name: "Couro de Minotauro",
    icon: "\u{1F402}",
    weight: 2.5,
    sell: 25,
    desc: "Couro resistente de minotauro"
  },
  orc_tooth: {
    id: "orc_tooth",
    name: "Dente de Orc",
    icon: "\u{1F9B7}",
    weight: 0.6,
    sell: 8,
    desc: "Dente afiado de orc"
  },
  dragon_scale: {
    id: "dragon_scale",
    name: "Escama de Drag\xE3o",
    icon: "\u{1F409}",
    weight: 3.5,
    sell: 80,
    desc: "Escama flamejante \xB7 valiosa"
  },
  rotworm_tooth: {
    id: "rotworm_tooth",
    name: "Dente de Rotworm",
    icon: "\u{1F9B4}",
    weight: 0.7,
    sell: 10,
    desc: "Dente de rotworm"
  }
};
var CREATURE_LOOT_TABLE = {
  troll: [{ productId: "troll_skin", chance: 0.62, min: 1, max: 2 }],
  rat: [{ productId: "rat_tail", chance: 0.55, min: 1, max: 1 }],
  bug: [{ productId: "bug_carapace", chance: 0.5, min: 1, max: 1 }],
  minotaur: [{ productId: "minotaur_leather", chance: 0.45, min: 1, max: 1 }],
  orc: [{ productId: "orc_tooth", chance: 0.5, min: 1, max: 2 }],
  dragon: [{ productId: "dragon_scale", chance: 0.4, min: 1, max: 2 }],
  rotworm: [{ productId: "rotworm_tooth", chance: 0.48, min: 1, max: 1 }]
};
function getCreatureDropsForMonster(templateId) {
  return CREATURE_LOOT_TABLE[templateId] || [];
}
function instantiateCreatureProduct(productId, count = 1) {
  const def = CREATURE_PRODUCTS[productId];
  if (!def) throw new Error(`Produto de criatura: ${productId}`);
  const n = Math.max(1, Math.floor(count));
  return {
    uid: `cp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    name: def.name,
    icon: def.icon,
    type: "creature_product",
    stackable: true,
    catalogId: def.id,
    count: n,
    /** peso por unidade */
    weight: def.weight,
    sell: def.sell,
    desc: def.desc
  };
}
function rollCreatureCount(min, max) {
  const a = Math.max(1, Math.floor(min));
  const b = Math.max(a, Math.floor(max));
  return a + Math.floor(Math.random() * (b - a + 1));
}

// client/src/data/elements.ts
function elementMultiplier(profile, element) {
  if (!profile) return 1;
  const key = String(element || "physical").toLowerCase();
  const pct = profile[key];
  if (pct == null) return 1;
  return Math.max(0, Number(pct) / 100);
}

// client/src/systems/combat.ts
var _enemyUid = 1;
function spawnHuntMonster(huntId, sqm = 0) {
  const hunt = getHunt(huntId);
  if (!hunt) return null;
  const pick2 = pickHuntMonster(hunt);
  const base = pick2 ? createMonster(pick2.id, pick2.level) : createMonster(hunt.monsterId, hunt.monsterLevel);
  if (!base) return null;
  return {
    ...base,
    uid: `mob_${Date.now()}_${_enemyUid++}`,
    sqm: Math.max(0, Math.min(7, sqm))
  };
}
function ensureEnemies(state2) {
  if (!Array.isArray(state2.enemies)) state2.enemies = [];
  if (!state2.sqmCooldown || typeof state2.sqmCooldown !== "object") {
    state2.sqmCooldown = {};
  }
  if (state2.enemies.length) {
    if (!state2.enemy || !state2.enemies.find((e) => e.uid === state2.enemy.uid)) {
      state2.enemy = pickPrimaryTarget(state2.enemies);
    }
  } else {
    state2.enemy = null;
  }
  return state2.enemies;
}
function pickPrimaryTarget(enemies) {
  const alive = (enemies || []).filter((e) => e && e.hp > 0);
  if (!alive.length) return null;
  alive.sort((a, b) => a.hp / a.hpMax - b.hp / b.hpMax);
  return alive[0];
}
function freeSqms(enemies) {
  const used = new Set((enemies || []).filter((e) => e.hp > 0).map((e) => e.sqm));
  const free = [];
  for (let i = 0; i < 8; i++) if (!used.has(i)) free.push(i);
  return free;
}
var HUNT_SPAWN_BASE_SEC = 13;
var HUNT_SPAWN_SPEED_PER_SEC = 20;
var HUNT_SPAWN_MAX_REDUCE_SEC = 5;
function getHuntSpawnCooldownSec(player) {
  const speed = Number(getFinalStats(player).speed) || 0;
  const reduce = Math.min(
    HUNT_SPAWN_MAX_REDUCE_SEC,
    Math.floor(speed / HUNT_SPAWN_SPEED_PER_SEC)
  );
  return HUNT_SPAWN_BASE_SEC - reduce;
}
function tickBuffs(player) {
  if (player.buffs?.turns > 0) {
    player.buffs.turns -= 1;
    if (player.buffs.turns <= 0) player.buffs = { atk: 0, def: 0, turns: 0 };
  }
}
function ensureSpellGroupCds(player) {
  if (!player.spellGroupCds || typeof player.spellGroupCds !== "object") {
    player.spellGroupCds = { attack: 0, healing: 0, support: 0 };
  }
  for (const g of ["attack", "healing", "support"]) {
    if (player.spellGroupCds[g] == null) player.spellGroupCds[g] = 0;
  }
  return player.spellGroupCds;
}
function tickSpellCds(player) {
  if (!player.spellCds) player.spellCds = {};
  for (const k of Object.keys(player.spellCds)) {
    if (player.spellCds[k] > 0) player.spellCds[k] -= 1;
  }
  const gcds = ensureSpellGroupCds(player);
  for (const g of Object.keys(gcds)) {
    if (gcds[g] > 0) gcds[g] -= 1;
  }
  if (!player.potionCds) player.potionCds = {};
  for (const k of Object.keys(player.potionCds)) {
    if (player.potionCds[k] > 0) player.potionCds[k] -= 1;
  }
}
function dealPhysicalToEnemy(player, enemy, log2, fx2, opts = {}) {
  const stats = getFinalStats(player);
  const skillKey = opts.skillKey || getAttackSkill(player).key;
  const f = normalizeFighting(player.fighting, player.classId);
  let skillVal = Number(f[skillKey]);
  if (!Number.isFinite(skillVal) || skillVal <= 0) {
    skillVal = skillKey === "magic" ? 0 : 10;
  }
  if (skillKey === "distance") {
    skillVal = Math.max(skillVal, Number(f.distance) || 0, Number(f.melee) || 0);
  }
  const includeArrow = opts.includeArrow !== false;
  const weaponAtk = getWeaponAttack(player, { includeArrow });
  const isDistance = skillKey === "distance";
  const rolled = rollPhysicalDamage({
    weaponAtk,
    skill: skillVal,
    level: player.level || 1,
    skillMult: opts.skillMult ?? 1,
    distance: isDistance
  });
  const element = opts.element || "physical";
  let dmg = damageAfterMonsterDef(rolled.dmg, enemy.def || 0);
  dmg = applyElementToEnemy(enemy, dmg, element);
  const critR = applyCrit(dmg, stats.critChance ?? 0, stats.critDamage ?? 0);
  dmg = Math.max(0, critR.dmg);
  enemy.hp = Math.max(0, (Number(enemy.hp) || 0) - dmg);
  const source = opts.source || "Ataque b\xE1sico";
  if (critR.crit) log2(`${source} CR\xCDTICO! -${dmg} [${element}]`, "crit");
  else log2(`${source}: -${dmg} [${element}]`, "dmg");
  fx2?.({
    type: "player_attack",
    style: opts.style || "melee",
    dmg,
    crit: critR.crit
  });
  return {
    side: "dealt",
    dmg,
    crit: critR.crit,
    element,
    source,
    target: enemy.name
  };
}
function applyElementToEnemy(enemy, dmg, element) {
  const profile = enemy?.elements || getMonsterElements(enemy?.templateId || "");
  const mult = elementMultiplier(profile, element);
  return Math.max(0, Math.floor(Number(dmg) * mult));
}
function dealMagicToEnemy(player, enemy, log2, fx2, opts = {}) {
  const stats = getFinalStats(player);
  const f = normalizeFighting(player.fighting, player.classId);
  const rolled = rollMagicDamage({
    level: player.level || 1,
    magicLevel: f.magic || 0,
    xMax: opts.xMax ?? opts.x ?? opts.skillMult ?? 2.203,
    yMax: opts.yMax ?? opts.y ?? opts.base ?? 13,
    xMin: opts.xMin ?? 1.403,
    yMin: opts.yMin ?? 8
  });
  const element = opts.element || "energy";
  let dmg = damageAfterMonsterDef(rolled.dmg, (enemy.def || 0) * 0.25);
  dmg = applyElementToEnemy(enemy, dmg, element);
  const critR = applyCrit(dmg, stats.critChance ?? 0, stats.critDamage ?? 0);
  dmg = critR.dmg;
  enemy.hp -= dmg;
  const source = opts.source || "Magia";
  if (critR.crit) log2(`${source} CR\xCDTICO! -${dmg} [${element}]`, "crit");
  else log2(`${source}: -${dmg} [${element}]`, "dmg");
  fx2?.({
    type: "player_attack",
    style: opts.style || "magic_energy",
    dmg,
    crit: critR.crit
  });
  return {
    side: "dealt",
    dmg,
    crit: critR.crit,
    element,
    source,
    target: enemy.name
  };
}
function wandStyleForElement(element) {
  switch (String(element || "").toLowerCase()) {
    case "fire":
      return "magic_fire";
    case "ice":
      return "magic_ice";
    case "earth":
      return "magic_earth";
    case "holy":
      return "magic_holy";
    case "energy":
    default:
      return "magic_energy";
  }
}
function dealWandShotToEnemy(player, enemy, log2, fx2, weapon) {
  const stats = getFinalStats(player);
  const loRaw = weapon?.dmgMin != null ? Number(weapon.dmgMin) : 2;
  const hiRaw = weapon?.dmgMax != null ? Number(weapon.dmgMax) : 5;
  const lo = Math.max(0, Math.floor(Number.isFinite(loRaw) ? loRaw : 2));
  const hi = Math.max(lo, Math.floor(Number.isFinite(hiRaw) ? hiRaw : 5));
  const rolled = lo + Math.floor(Math.random() * (hi - lo + 1));
  const wt = String(weapon?.weaponType || "").toLowerCase();
  const element = weapon?.element || (wt === "rod" || player.classId === "druid" ? "ice" : "fire");
  let dmg = damageAfterMonsterDef(rolled, (enemy.def || 0) * 0.15);
  dmg = applyElementToEnemy(enemy, dmg, element);
  const critR = applyCrit(dmg, stats.critChance ?? 0, stats.critDamage ?? 0);
  dmg = critR.dmg;
  enemy.hp -= dmg;
  const source = weapon?.name || (wt === "rod" ? "Rod" : "Wand");
  const style = wandStyleForElement(element);
  if (critR.crit) log2(`${source} CR\xCDTICO! -${dmg} [${element}]`, "crit");
  else log2(`${source}: -${dmg} [${element}]`, "dmg");
  fx2?.({
    type: "player_attack",
    style,
    dmg,
    crit: critR.crit
  });
  return {
    side: "dealt",
    dmg,
    crit: critR.crit,
    element,
    source,
    target: enemy.name
  };
}
function applyHeal(player, spellEffect, spellName, log2, fx2, state2 = null) {
  const f = normalizeFighting(player.fighting, player.classId);
  const skillKey = spellEffect.skill || "magic";
  const ml = skillKey === "shielding" ? Math.max(0, (f.magic || 0) + Math.max(0, (f.shielding || 10) - 10) * 0.05) : f.magic || 0;
  const heal = rollHeal({
    level: player.level || 1,
    magicLevel: ml,
    xMax: spellEffect.xMax ?? spellEffect.x ?? spellEffect.skillMult ?? 1.795,
    yMax: spellEffect.yMax ?? spellEffect.y ?? spellEffect.base ?? 11,
    xMin: spellEffect.xMin ?? 1.4,
    yMin: spellEffect.yMin ?? 8,
    vocationBonus: spellEffect.vocationBonus ?? 1
  });
  let target = player;
  let targetLabel = player.name;
  if (state2?.partyCombat?.length) {
    let best = null;
    let bestPct = 2;
    for (const ally of state2.partyCombat) {
      if (!ally || ally.hp == null) continue;
      const { hpMax: hpMax2 } = getVitals(ally);
      const pct = ally.hp / Math.max(1, hpMax2);
      if (pct < bestPct) {
        bestPct = pct;
        best = ally;
      }
    }
    if (best) {
      target = best;
      targetLabel = best.name || "Aliado";
    }
  }
  const { hpMax } = getVitals(target);
  target.hp = Math.min(hpMax, (target.hp || 0) + heal);
  const who = target === player ? "" : ` \u2192 ${targetLabel}`;
  log2(`\u{1F49A} ${spellName}${who}: +${heal} HP`, "heal");
  fx2?.({ type: "player_attack", style: "heal", heal });
  if (skillKey === "shielding") {
    trainSkill(player, "shielding", 1, { source: "hunt" });
  }
  return { side: "heal", heal, target: targetLabel, source: spellName };
}
function basicAttack(player, enemy, log2, fx2) {
  const cls = CLASSES[player.classId];
  const { key: atkSkill } = getAttackSkill(player);
  const events = [];
  if (!hasRequiredWeapon(player)) {
    const need = player.classId === "mage" ? "wand" : player.classId === "druid" ? "rod" : player.classId === "paladin" ? "arco" : "arma (sword/axe/club)";
    log2(`Sem ${need} equipada \u2014 n\xE3o pode atacar!`, "dmg");
    return { events, noWeapon: true };
  }
  if (atkSkill === "magic") {
    const weapon = player.equipment?.weapon;
    const manaCost = Math.max(1, Math.floor(Number(weapon?.manaPerShot) || 1));
    if ((player.mana || 0) < manaCost) {
      log2("Mana insuficiente para atacar com a wand/rod!", "dmg");
      return { events, noMana: true };
    }
    player.mana -= manaCost;
    trainMagicFromMana(player, manaCost);
    events.push(dealWandShotToEnemy(player, enemy, log2, fx2, weapon));
    if (Math.random() < 0.2) trainSkill(player, "shielding", 1, { source: "hunt" });
  } else if (atkSkill === "distance" || cls.weapon === "bow") {
    const charge = chargeArrowShot(player);
    let supplyCost = 0;
    if (!charge.ok) {
      if (charge.reason === "none") {
        log2("Selecione uma flecha no hotbar!", "dmg");
      } else if (charge.reason === "gold") {
        log2("Ouro insuficiente para flechas!", "dmg");
      }
      return { events, supplyCost: 0, noAmmo: true };
    }
    supplyCost = charge.cost || 0;
    events.push(
      dealPhysicalToEnemy(player, enemy, log2, fx2, {
        skillKey: "distance",
        skillMult: 1,
        style: "ranged",
        element: "physical",
        source: `Tiro (${charge.arrow.name})`,
        includeArrow: true
      })
    );
    trainSkill(player, "distance", 1, { source: "hunt" });
    return { events, supplyCost };
  } else {
    const sk = weaponSkillKey(player);
    events.push(
      dealPhysicalToEnemy(player, enemy, log2, fx2, {
        skillKey: sk,
        skillMult: 1,
        style: "melee",
        element: "physical",
        source: "Ataque b\xE1sico"
      })
    );
    trainSkill(player, sk, 1, { source: "hunt" });
    if (Math.random() < 0.4) trainSkill(player, "shielding", 1, { source: "hunt" });
  }
  return { events };
}
function castSpell(player, enemy, spellId, log2, fx2, state2 = null) {
  const resolvedId = resolveSpellId(spellId) || spellId;
  const def = getSpell(resolvedId) || SPELLS[spellId];
  if (!def) return { ok: false, events: [] };
  if (def.classIds?.length ? !def.classIds.includes(player.classId) : def.classId && def.classId !== player.classId) {
    return { ok: false, events: [] };
  }
  if (player.level < def.unlockLevel) return { ok: false, events: [] };
  if (!player.spellCds) player.spellCds = {};
  const group = spellPrimaryGroup(def);
  const gcds = ensureSpellGroupCds(player);
  if ((player.spellCds[resolvedId] || player.spellCds[spellId] || 0) > 0) {
    return { ok: false, events: [], onCd: true };
  }
  if ((gcds[group] || 0) > 0) {
    return { ok: false, events: [], onCd: true, groupCd: group };
  }
  if (player.mana < def.mana) {
    log2("Mana insuficiente!", "dmg");
    return { ok: false, noMana: true, events: [] };
  }
  const e0 = def.effect;
  if ((e0?.kind === "magic" || e0?.kind === "distance_skill" || e0?.kind === "melee_skill") && (player.classId === "mage" || player.classId === "druid" || player.classId === "paladin" || player.classId === "warrior") && !hasRequiredWeapon(player) && e0?.kind !== "heal") {
    const need = player.classId === "mage" ? "wand" : player.classId === "druid" ? "rod" : player.classId === "paladin" ? "arco" : "arma";
    log2(`Sem ${need} equipada \u2014 n\xE3o pode usar ${def.name}!`, "dmg");
    return { ok: false, noWeapon: true, events: [] };
  }
  player.mana -= def.mana;
  player.spellCds[resolvedId] = def.cooldown;
  gcds[group] = spellGroupCooldown(def);
  trainMagicFromMana(player, def.mana);
  log2(`${def.icon} ${def.name}!`, "skill");
  const e = def.effect;
  const element = def.element || e.element || "physical";
  const events = [];
  if (e.kind === "melee_skill") {
    const sk = weaponSkillKey(player);
    events.push(
      dealPhysicalToEnemy(player, enemy, log2, fx2, {
        skillKey: sk,
        skillMult: e.mult || 1.3,
        style: "melee",
        element,
        source: def.name
      })
    );
    trainSkill(player, sk, 2, { source: "hunt" });
  } else if (e.kind === "distance_skill") {
    const charge = chargeArrowShot(player);
    let supplyCost = 0;
    if (!charge.ok) {
      if (charge.reason === "none") log2("Selecione uma flecha no hotbar!", "dmg");
      else if (charge.reason === "gold") log2("Ouro insuficiente para flechas!", "dmg");
      events.push(
        dealPhysicalToEnemy(player, enemy, log2, fx2, {
          skillKey: "distance",
          skillMult: (e.mult || 1.3) * 0.35,
          style: "ranged",
          element,
          source: `${def.name} (sem flecha)`,
          includeArrow: false
        })
      );
    } else {
      supplyCost = charge.cost || 0;
      events.push(
        dealPhysicalToEnemy(player, enemy, log2, fx2, {
          skillKey: "distance",
          skillMult: e.mult || 1.3,
          style: "ranged",
          element,
          source: def.name,
          includeArrow: true
        })
      );
    }
    trainSkill(player, "distance", 2, { source: "hunt" });
    return { ok: true, events, supplyCost };
  } else if (e.kind === "magic") {
    events.push(
      dealMagicToEnemy(player, enemy, log2, fx2, {
        xMax: e.xMax ?? e.x ?? e.mult ?? 2.203,
        yMax: e.yMax ?? e.y ?? e.base ?? 13,
        xMin: e.xMin ?? 1.403,
        yMin: e.yMin ?? 8,
        element: e.element || element,
        style: def.style || "magic_fire",
        source: def.name
      })
    );
  } else if (e.kind === "heal") {
    events.push(applyHeal(player, e, def.name, log2, fx2, state2));
  }
  return { ok: true, events };
}
function usePotionDirect(player, potion, log2, fx2) {
  if (!potion) return { ok: false, msg: "Po\xE7\xE3o inv\xE1lida" };
  if (player.level < potion.unlockLevel) {
    return { ok: false, msg: `Precisa de Nv.${potion.unlockLevel}` };
  }
  const ctx = canUsePotionInContext(player, potion);
  if (!ctx.ok) {
    return { ok: false, msg: ctx.msg || "Po\xE7\xE3o gr\xE1tis indispon\xEDvel nesta hunt" };
  }
  const now = Date.now();
  if ((Number(player.potionCdUntil) || 0) > now) {
    return { ok: false, msg: "Po\xE7\xE3o em cooldown (1s global)" };
  }
  if (potion.cost > 0 && player.gold < potion.cost) {
    return { ok: false, msg: "Ouro insuficiente" };
  }
  const { hpMax, manaMax } = getVitals(player);
  const isMana = potion.type === "mana";
  if (isMana) {
    if (player.mana >= manaMax) return { ok: false, msg: "Mana j\xE1 est\xE1 cheia" };
  } else if (player.hp >= hpMax) {
    return { ok: false, msg: "HP j\xE1 est\xE1 cheio" };
  }
  let amount;
  if (isMana) {
    const lo = potion.manaMin ?? 20;
    const hi = potion.manaMax ?? 35;
    amount = lo + Math.floor(Math.random() * (hi - lo + 1));
  } else {
    const lo = potion.healMin ?? 30;
    const hi = potion.healMax ?? 50;
    amount = lo + Math.floor(Math.random() * (hi - lo + 1));
  }
  if (potion.cost > 0) player.gold -= potion.cost;
  if (isMana) {
    player.mana = Math.min(manaMax, player.mana + amount);
  } else {
    player.hp = Math.min(hpMax, player.hp + amount);
  }
  player.potionCdUntil = now + 1e3;
  player.potionCds = {};
  const label = isMana ? "Mana" : "HP";
  const costTxt = potion.cost ? ` (\u2212${potion.cost}\u{1FA99})` : " (gr\xE1tis)";
  log2?.(
    `${potion.icon} ${potion.name}: +${amount} ${label}${costTxt}`,
    "heal"
  );
  if (!isMana) fx2?.({ type: "heal", amount });
  return {
    ok: true,
    cost: potion.cost || 0,
    amount,
    msg: `+${amount} ${label}`
  };
}
function enemyAttack(player, enemy, log2, fx2, opts = {}) {
  const f = normalizeFighting(player.fighting, player.classId);
  const armor = getArmor(player);
  const raw = (enemy.atk || 5) * (0.85 + Math.random() * 0.3);
  const dmg = damageAfterDefense(raw, armor, f.shielding || 10);
  player.hp -= dmg;
  if (player.hp < 0) player.hp = 0;
  const element = enemy.attackElement || "physical";
  log2(`${enemy.name}: -${dmg} [${element}]`, "dmg");
  fx2?.({ type: "enemy_attack", dmg, enemyUid: enemy.uid, enemy, sqm: enemy.sqm });
  if (!opts.skipShieldTrain) {
    const cid = player.classId;
    if (cid === "warrior") {
      trainSkill(player, "shielding", 1, { source: "hunt" });
    } else if (cid === "mage" || cid === "druid") {
      if (Math.random() < 0.35) trainSkill(player, "shielding", 1, { source: "hunt" });
    }
  }
  return {
    side: "taken",
    dmg,
    crit: false,
    element,
    source: enemy.name,
    target: player.name,
    enemyUid: enemy.uid,
    sqm: enemy.sqm
  };
}
function combatTick(state2, log2, fx2) {
  const player = state2.player;
  if (player.location !== "instance" || !player.currentHuntId) {
    return { idle: true };
  }
  player.lureId = normalizeLureId(player.lureId);
  const enemies = ensureEnemies(state2);
  const lureMax = lureTargetCount(player.lureId);
  const now = Date.now();
  const damageEvents = [];
  for (let i = enemies.length - 1; i >= 0; i--) {
    if (enemies[i].hp <= 0) {
      const kill = onKill(state2, enemies[i], log2, fx2);
      return { ...kill, damageEvents };
    }
  }
  ensureEnemies(state2);
  const alive = state2.enemies.filter((e) => e.hp > 0).length;
  if (alive === 0) {
    if (!state2._lurePrimed) {
      state2._lurePrimed = true;
      state2.packCooldownUntil = 0;
      const spawned2 = spawnFullPack(state2, player, log2, fx2);
      if (spawned2) {
        return { spawned: true, enemy: state2.enemy, enemies: state2.enemies };
      }
    }
    const readyAt = state2.packCooldownUntil || 0;
    if (readyAt > now) {
      tickSpellCds(player);
      const { manaMax: manaMax2 } = getVitals(player);
      player.mana = Math.min(manaMax2, player.mana + Math.max(1, Math.floor(manaMax2 * 0.01)));
      return {
        waiting: true,
        spawnInMs: readyAt - now,
        spawnCooldownSec: getHuntSpawnCooldownSec(player)
      };
    }
    state2.packCooldownUntil = 0;
    const spawned = spawnFullPack(state2, player, log2, fx2);
    if (spawned) {
      return { spawned: true, enemy: state2.enemy, enemies: state2.enemies };
    }
    return { waiting: true, spawnInMs: 0 };
  }
  const enemy = pickPrimaryTarget(state2.enemies);
  state2.enemy = enemy;
  if (!enemy) return { idle: true };
  const { hpMax, manaMax } = getVitals(player);
  const actions = pickTurnActions(player, hpMax, manaMax, enemy, alive);
  if (actions.mana) {
    const p = actions.mana.parsed;
    if (p?.kind === "pot") {
      const potR = usePotionDirect(player, p.potion, log2, fx2);
      if (potR.ok && potR.cost > 0) {
        damageEvents.push({ side: "supply", cost: potR.cost });
      }
    }
  }
  if (actions.heal) {
    const p = actions.heal.parsed;
    if (p?.kind === "pot") {
      const potR = usePotionDirect(player, p.potion, log2, fx2);
      if (potR.ok && potR.cost > 0) {
        damageEvents.push({ side: "supply", cost: potR.cost });
      }
    } else if (p?.kind === "spell") {
      const r = castSpell(player, enemy, p.id, log2, fx2, state2);
      if (r.events?.length) damageEvents.push(...r.events);
    }
  }
  if (enemy.hp > 0) {
    let attacked = false;
    if (actions.attack?.type === "attack" && actions.attack.parsed?.kind === "spell") {
      const r = castSpell(player, enemy, actions.attack.parsed.id, log2, fx2, state2);
      if (r.events?.length) {
        damageEvents.push(...r.events);
        attacked = true;
      }
      if (r.supplyCost > 0) damageEvents.push({ side: "supply", cost: r.supplyCost });
    }
    if (!attacked && enemy.hp > 0) {
      const r2 = basicAttack(player, enemy, log2, fx2);
      if (r2.events?.length) damageEvents.push(...r2.events);
      if (r2.supplyCost > 0) damageEvents.push({ side: "supply", cost: r2.supplyCost });
    }
  }
  if (enemy.hp <= 0) {
    const kill = onKill(state2, enemy, log2, fx2);
    return { ...kill, damageEvents };
  }
  let shieldTrained = false;
  for (const mob of state2.enemies) {
    if (!mob || mob.hp <= 0) continue;
    const taken = enemyAttack(player, mob, log2, fx2, {
      skipShieldTrain: shieldTrained
    });
    if (taken) {
      taken.sqm = mob.sqm;
      taken.enemyUid = mob.uid;
      damageEvents.push(taken);
      if (!shieldTrained && player.classId !== "paladin") shieldTrained = true;
    }
    if (player.hp <= 0) break;
  }
  tickBuffs(player);
  tickSpellCds(player);
  player.mana = Math.min(manaMax, player.mana + Math.max(1, Math.floor(manaMax * 0.02)));
  if (player.hp <= 0) {
    return { ...onDeath(state2, log2), damageEvents };
  }
  return {
    ongoing: true,
    damageEvents,
    packSize: state2.enemies.filter((e) => e.hp > 0).length,
    lureMax
  };
}
function spawnFullPack(state2, player, log2, fx2) {
  ensureEnemies(state2);
  const want = rollLurePackSize(player.lureId);
  const free = freeSqms(state2.enemies);
  for (let i = free.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [free[i], free[j]] = [free[j], free[i]];
  }
  const n = Math.min(want, free.length);
  if (n <= 0) return false;
  log2(`\u{1F4E6} Wave \xB7 Lure ${player.lureId} \xB7 ${n} monstro(s)`, "skill");
  let last = null;
  for (let i = 0; i < n; i++) {
    const sqm = free[i];
    const mob = spawnHuntMonster(player.currentHuntId, sqm);
    if (!mob) continue;
    state2.enemies.push(mob);
    last = mob;
    log2(`${mob.icon} ${mob.name} (Nv.${mob.level}) \xB7 SQM ${sqm + 1}`, null);
    fx2?.({ type: "spawn", enemy: mob, sqm: mob.sqm });
  }
  state2.enemy = pickPrimaryTarget(state2.enemies);
  state2.sqmCooldown = {};
  return !!last;
}
function onKill(state2, enemy, log2, fx2) {
  const player = state2.player;
  const hunt = getHunt(player.currentHuntId);
  const xpBonus = hunt?.xpBonus || 1;
  const rawXp = Math.round(enemy.xp * xpBonus);
  const gold = enemy.gold;
  player.gold += gold;
  player.kills += 1;
  state2.instanceKills = (state2.instanceKills || 0) + 1;
  const xpResult = gainXp(player, rawXp);
  const leveled = xpResult.leveled || 0;
  const gained = xpResult.gained ?? rawXp;
  const raw = xpResult.raw ?? rawXp;
  clampVitals(player);
  const multTxt = xpResult.mult && xpResult.mult !== 1 ? ` (\xD7${xpResult.mult.toFixed(2)})` : "";
  log2(`\u2620\uFE0F ${enemy.name} \xB7 +${gained} XP${multTxt} \xB7 +${gold} \u{1FA99}`, "loot");
  if (leveled > 0) log2(`\u{1F389} Level up! Agora Nv.${player.level}`, "heal");
  fx2?.({ type: "death" });
  const stats = getFinalStats(player);
  let lootSell = 0;
  const creatureDrops = getCreatureDropsForMonster(enemy.templateId);
  for (const drop of creatureDrops) {
    if (Math.random() >= drop.chance) continue;
    const n = rollCreatureCount(drop.min, drop.max);
    const item = instantiateCreatureProduct(drop.productId, n);
    const unitSell = item.sell || 0;
    lootSell += unitSell * n;
    const r = addToInventory(player, item);
    const stackNote = r.stacked ? " (stack)" : "";
    const capNote = r.overflow ? " (foi pro depot \u2014 sem CAP)" : "";
    log2(
      `\u{1F4E6} ${item.icon || ""} ${item.name}${n > 1 ? ` x${n}` : ""}${stackNote}${capNote}`,
      "loot"
    );
  }
  let dropChance = enemy.lootChance + stats.luck * 8e-3;
  if (creatureDrops.length) dropChance *= 0.75;
  if (Math.random() < dropChance) {
    const item = generateItem(enemy.level, {
      luck: stats.luck,
      preferClass: player.classId
    });
    lootSell += item.sell || 0;
    const r = addToInventory(player, item);
    log2(
      `\u{1F4E6} ${item.name}${r.overflow ? " (foi pro depot \u2014 sem CAP)" : ""}`,
      "loot"
    );
  }
  const { hpMax } = getVitals(player);
  player.hp = Math.min(hpMax, player.hp + Math.round(hpMax * 0.05));
  tickSpellCds(player);
  tickBuffs(player);
  ensureEnemies(state2);
  const sqm = enemy.sqm ?? 0;
  state2.enemies = state2.enemies.filter((e) => e.uid !== enemy.uid);
  state2.enemy = pickPrimaryTarget(state2.enemies);
  const remaining = state2.enemies.filter((e) => e.hp > 0).length;
  const cdSec = getHuntSpawnCooldownSec(player);
  const cdMs = Math.round(cdSec * 1e3);
  if (remaining === 0) {
    state2.packCooldownUntil = Date.now() + cdMs;
    const reduce = Math.min(
      HUNT_SPAWN_MAX_REDUCE_SEC,
      Math.floor((stats.speed || 0) / HUNT_SPAWN_SPEED_PER_SEC)
    );
    log2(
      `\u23F3 Box limpo \xB7 pr\xF3xima wave em ${cdSec}s (base 13s \xB7 Spd ${stats.speed} \u2212${reduce}s) \xB7 Lure ${player.lureId}`,
      null
    );
  }
  return {
    killed: true,
    leveled,
    enemy,
    /** XP com bônus (stamina etc.) */
    xp: gained,
    /** XP base sem bônus de conta/stamina */
    rawXp: raw,
    gold,
    lootSell,
    spawnCooldownSec: cdSec,
    spawnInMs: remaining === 0 ? cdMs : 0,
    sqm,
    packCleared: remaining === 0,
    /** tracking do analyzer por tipo */
    monsterId: enemy.templateId || enemy.id || enemy.name,
    monsterName: enemy.name,
    monsterIcon: enemy.icon || "\u{1F480}"
  };
}
function onDeath(state2, log2) {
  const player = state2.player;
  const loss = Math.min(player.gold, Math.round(player.gold * 0.08) + 3);
  player.gold = Math.max(0, player.gold - loss);
  player.location = "hub";
  player.currentHuntId = null;
  player.activity = "idle";
  player.staminaUpdatedAt = Date.now();
  state2.enemy = null;
  state2.enemies = [];
  state2.sqmCooldown = {};
  state2._lurePrimed = false;
  state2.packCooldownUntil = 0;
  state2.instanceKills = 0;
  state2.huntSpawnAt = 0;
  fullHeal(player);
  const { hpMax } = getVitals(player);
  player.hp = Math.round(hpMax * 0.6);
  log2(`\u{1F480} Voc\xEA morreu! -${loss} ouro. O templo te reviveu na cidade.`, "dmg");
  return { died: true, goldLost: loss };
}
function enterHunt(player, huntId) {
  const hunt = getHunt(huntId);
  if (!hunt) return { ok: false, msg: "Hunt inv\xE1lida" };
  const need = Math.max(1, Number(hunt.reqLevel) || 1);
  if ((player.level || 1) < need) {
    return { ok: false, msg: `Level m\xEDnimo ${need} para entrar em ${hunt.name}` };
  }
  player.location = "instance";
  player.currentHuntId = huntId;
  player.activity = "hunting";
  player.lureId = normalizeLureId("1-2");
  player.staminaUpdatedAt = Date.now();
  player.huntOfflineAt = Date.now();
  return { ok: true, hunt };
}
function leaveHunt(player) {
  player.location = "hub";
  player.currentHuntId = null;
  player.activity = "idle";
  player.staminaUpdatedAt = Date.now();
  player.huntOfflineAt = Date.now();
  return { ok: true };
}
function tickIntervalMs(_player) {
  return 1100;
}

// client/src/api/client.ts
var TOKEN_KEY = "ashoria_token";
var CHAR_KEY = "ashoria_active_character";
var LEGACY_TOKEN_KEY = "barhero_token";
var LEGACY_CHAR_KEY = "barhero_active_character";
function migrateLegacyStorage() {
  if (!localStorage.getItem(TOKEN_KEY)) {
    const old = localStorage.getItem(LEGACY_TOKEN_KEY);
    if (old) {
      localStorage.setItem(TOKEN_KEY, old);
      localStorage.removeItem(LEGACY_TOKEN_KEY);
    }
  }
  if (!localStorage.getItem(CHAR_KEY)) {
    const old = localStorage.getItem(LEGACY_CHAR_KEY);
    if (old) {
      localStorage.setItem(CHAR_KEY, old);
      localStorage.removeItem(LEGACY_CHAR_KEY);
    }
  }
}
migrateLegacyStorage();
function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}
function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(LEGACY_TOKEN_KEY);
}
function getActiveCharacterId() {
  const v = localStorage.getItem(CHAR_KEY);
  return v ? Number(v) : null;
}
function setActiveCharacterId(id) {
  if (id != null) localStorage.setItem(CHAR_KEY, String(id));
  else localStorage.removeItem(CHAR_KEY);
  localStorage.removeItem(LEGACY_CHAR_KEY);
}
function clearSession() {
  setToken(null);
  setActiveCharacterId(null);
  localStorage.removeItem(LEGACY_TOKEN_KEY);
  localStorage.removeItem(LEGACY_CHAR_KEY);
}
async function request(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...options.headers || {}
  };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(`/api${path}`, {
      ...options,
      headers,
      body: options.body != null ? JSON.stringify(options.body) : void 0
    });
  } catch {
    const err = new Error(
      "Servidor offline. Rode npm start e abra http://localhost:3000"
    );
    err.status = 0;
    throw err;
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = { ok: false, error: "Resposta inv\xE1lida do servidor" };
  }
  if (!res.ok) {
    const err = new Error(data.error || `HTTP ${res.status}`);
    err.status = res.status;
    err.details = data.details;
    throw err;
  }
  return data;
}
function register({ email, username, password }) {
  return request("/auth/register", {
    method: "POST",
    body: { email, username, password }
  });
}
function login({ login: login2, password }) {
  return request("/auth/login", {
    method: "POST",
    body: { login: login2, password }
  });
}
function me() {
  return request("/auth/me");
}
function listCharacters() {
  return request("/characters");
}
function createCharacter({ name, classId }) {
  return request("/characters", {
    method: "POST",
    body: { name, classId }
  });
}
function getCharacter(id) {
  return request(`/characters/${id}`);
}
function saveCharacter(id, { player, zoneKills }) {
  return request(`/characters/${id}/save`, {
    method: "PUT",
    body: { player, zoneKills }
  });
}
function deleteCharacter(id) {
  return request(`/characters/${id}`, { method: "DELETE" });
}
function health() {
  return request("/health");
}

// client/src/systems/save.ts
var saveTimer = null;
var lastSavePromise = null;
function scheduleServerSave(state2, { immediate = false } = {}) {
  if (!state2.player || !state2.characterId) return;
  clearTimeout(saveTimer);
  const run = () => {
    lastSavePromise = saveCharacter(state2.characterId, {
      player: state2.player,
      zoneKills: state2.instanceKills || 0
    }).then((res) => {
      state2.lastSavedAt = res.savedAt;
      return res;
    }).catch((err) => {
      console.warn("[save] falhou:", err.message);
      throw err;
    });
    return lastSavePromise;
  };
  if (immediate) return run();
  saveTimer = setTimeout(run, 15e3);
  return lastSavePromise;
}
async function flushSave(state2) {
  clearTimeout(saveTimer);
  if (!state2.player || !state2.characterId) return null;
  if (state2.huntSession && state2.player.location === "instance") {
    state2.player.savedHuntSession = state2.huntSession;
  }
  if (state2.trainSession && state2.player.activity === "training") {
    const s = state2.trainSession;
    state2.player.savedTrainSession = {
      startedAt: s.startedAt,
      skillKey: s.skillKey,
      mode: s.mode,
      skillStart: s.skillStart,
      skillBest: s.skillBest
    };
    state2.player.trainSessionStartedAt = s.startedAt;
    state2.player.trainSessionSkillStart = s.skillStart;
    state2.player.trainSessionSkillBest = s.skillBest;
    state2.player.trainSessionMode = s.mode;
    state2.player.trainSessionSkillKey = s.skillKey;
  }
  state2.player.savedInstanceKills = state2.instanceKills || 0;
  return saveCharacter(state2.characterId, {
    player: state2.player,
    zoneKills: state2.instanceKills || 0
  });
}
function clearLocalLegacy() {
  localStorage.removeItem("barhero_save_v1");
  localStorage.removeItem("barhero_save_v2");
  localStorage.removeItem("ashoria_save_v1");
  localStorage.removeItem("ashoria_save_v2");
}

// client/src/systems/offlineTrain.ts
var OFFLINE_TRAIN_MAX_MINUTES = 12 * 60;
var DUMMY_POINTS_PER_MINUTE = 150;
var DUMMY_POINTS_PER_TICK = 10 / 30;
var SKILL_SOURCE = {
  /** Dummy online / offline */
  dummy: 1,
  /** Hunt: 20% a menos que o dummy */
  hunt: 0.8
};
function dayKey(d = /* @__PURE__ */ new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function ensureOfflineTrainFields(player) {
  if (!player) return player;
  if (player.offlineTrainMax == null) {
    player.offlineTrainMax = OFFLINE_TRAIN_MAX_MINUTES;
  }
  if (player.offlineTrainLeft == null) {
    player.offlineTrainLeft = OFFLINE_TRAIN_MAX_MINUTES;
  }
  if (!player.offlineTrainDay) {
    player.offlineTrainDay = dayKey();
  }
  const today = dayKey();
  if (player.offlineTrainDay !== today) {
    player.offlineTrainDay = today;
    player.offlineTrainLeft = player.offlineTrainMax;
  }
  if (player.trainOfflineAt == null) {
    player.trainOfflineAt = Date.now();
  }
  return player;
}
function formatOfflineTrainLeft(player) {
  ensureOfflineTrainFields(player);
  const m = Math.max(0, Math.floor(player.offlineTrainLeft || 0));
  const h = Math.floor(m / 60);
  const min = m % 60;
  return `${h}h ${String(min).padStart(2, "0")}m`;
}
function syncOfflineTraining(player, now = Date.now()) {
  ensureOfflineTrainFields(player);
  const key = player.trainSkillKey;
  if (player.trainMode === "exercise") {
    player.trainOfflineAt = now;
    return {
      applied: false,
      minutes: 0,
      points: 0,
      skillKey: null,
      exhausted: false,
      ups: 0
    };
  }
  if (player.activity !== "training" || !key) {
    player.trainOfflineAt = now;
    return {
      applied: false,
      minutes: 0,
      points: 0,
      skillKey: null,
      exhausted: false,
      ups: 0
    };
  }
  const last = Number(player.trainOfflineAt) || now;
  const elapsedMs = Math.max(0, now - last);
  if (elapsedMs < 5e3) {
    return {
      applied: false,
      minutes: 0,
      points: 0,
      skillKey: key,
      exhausted: false,
      ups: 0
    };
  }
  const left = Math.max(0, Number(player.offlineTrainLeft) || 0);
  if (left <= 0) {
    player.trainOfflineAt = now;
    return {
      applied: false,
      minutes: 0,
      points: 0,
      skillKey: key,
      exhausted: true,
      ups: 0
    };
  }
  const elapsedMin = elapsedMs / 6e4;
  const useMin = Math.min(elapsedMin, left);
  const points = useMin * DUMMY_POINTS_PER_MINUTE * SKILL_SOURCE.dummy;
  let ups = 0;
  ups += trainSkill(player, key, points, { source: "dummy" });
  if (key !== "shielding") {
    const cid = player.classId;
    if (cid === "warrior") {
      ups += trainSkill(player, "shielding", points, { source: "dummy" });
    } else if (cid === "mage" || cid === "druid") {
      ups += trainSkill(player, "shielding", points * 0.35, { source: "dummy" });
    }
  }
  player.offlineTrainLeft = Math.max(0, left - useMin);
  player.trainOfflineAt = last + useMin * 6e4;
  return {
    applied: useMin > 0,
    minutes: useMin,
    points,
    skillKey: key,
    exhausted: player.offlineTrainLeft <= 0,
    ups,
    label: FIGHTING_LABELS[key] || key
  };
}
function markOfflineTrainClock(player, now = Date.now()) {
  ensureOfflineTrainFields(player);
  player.trainOfflineAt = now;
}
function offlineTrainToast(result) {
  if (!result.applied || !result.minutes) {
    if (result.exhausted && result.skillKey) {
      return "Cota de treino offline esgotada (12h/dia). Volta amanh\xE3 ou treina online.";
    }
    return null;
  }
  const h = Math.floor(result.minutes / 60);
  const m = result.minutes % 60;
  const t = h > 0 ? `${h}h ${m}m` : `${m}m`;
  return `Treino offline: ${t} em ${result.label} + Shielding (+${Math.round(result.points)} pts)`;
}

// client/src/systems/exerciseTrain.ts
function ensureExerciseTrainFields(player) {
  if (!player) return player;
  if (player.trainMode == null) player.trainMode = null;
  if (player.trainExerciseUid == null) player.trainExerciseUid = null;
  if (player.exerciseTrainAt == null) player.exerciseTrainAt = Date.now();
  return player;
}
function markExerciseTrainClock(player, now = Date.now()) {
  ensureExerciseTrainFields(player);
  player.exerciseTrainAt = now;
}
function findExerciseItem(player, uid) {
  if (!player || !uid) return null;
  const inv = player.inventory || [];
  let item = inv.find((i) => i.uid === uid);
  if (item) return normalizeExerciseItem(item);
  const w = player.equipment?.weapon;
  if (w?.uid === uid) return normalizeExerciseItem(w);
  return null;
}
function listUsableExerciseItems(player) {
  if (!player) return [];
  const cid = player.classId;
  const bag = [...player.inventory || []];
  if (player.equipment?.weapon) bag.push(player.equipment.weapon);
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const raw of bag) {
    if (!raw?.uid || seen.has(raw.uid)) continue;
    if (!isExerciseItem(raw)) continue;
    const item = normalizeExerciseItem(raw);
    const kind = item.exerciseKind;
    if (!kind || !classCanUseExercise(cid, kind)) continue;
    if ((Number(item.charges) || 0) <= 0) continue;
    seen.add(item.uid);
    out.push(item);
  }
  out.sort((a, b) => (b.charges || 0) - (a.charges || 0));
  return out;
}
function removeOrUpdateExerciseItem(player, item) {
  if (!item) return;
  let charges = Number(item.charges);
  if (!Number.isFinite(charges) || charges < 0) charges = 0;
  if (charges > 0 && charges < 5e-4) charges = 0;
  item.charges = charges;
  if (charges > 0) return;
  if (player.equipment?.weapon?.uid === item.uid) {
    player.equipment.weapon = null;
    return;
  }
  const idx = (player.inventory || []).findIndex((i) => i.uid === item.uid);
  if (idx >= 0) player.inventory.splice(idx, 1);
}
function applyExerciseTraining(player, elapsedMs) {
  ensureExerciseTrainFields(player);
  const uid = player.trainExerciseUid;
  const item = findExerciseItem(player, uid);
  if (!item) {
    return {
      applied: false,
      chargesUsed: 0,
      points: 0,
      skillKey: null,
      exhausted: true,
      ups: 0,
      reason: "missing",
      usedMs: 0
    };
  }
  normalizeExerciseItem(item);
  const skillKey = item.exerciseSkill || player.trainSkillKey;
  let charges = Math.max(0, Number(item.charges) || 0);
  if (charges <= 0) {
    removeOrUpdateExerciseItem(player, item);
    return {
      applied: false,
      chargesUsed: 0,
      points: 0,
      skillKey,
      exhausted: true,
      ups: 0,
      reason: "empty",
      usedMs: 0
    };
  }
  const maxC = Math.max(1, Number(item.maxCharges) || charges);
  const durationMin = Math.max(1, Number(item.durationMin) || 60);
  const msPerCharge = secondsPerCharge(durationMin, maxC) * 1e3;
  const maxMsLeft = charges * msPerCharge;
  const cappedElapsed = Math.min(Math.max(0, elapsedMs), 12 * 60 * 60 * 1e3);
  const effectiveMs = Math.min(cappedElapsed, maxMsLeft);
  if (effectiveMs <= 0) {
    return {
      applied: false,
      chargesUsed: 0,
      points: 0,
      skillKey,
      exhausted: false,
      ups: 0,
      usedMs: 0
    };
  }
  const useCharges = effectiveMs / msPerCharge;
  const usedMin = effectiveMs / 6e4;
  const points = usedMin * EXERCISE_POINTS_PER_MINUTE;
  item.charges = Math.max(0, Math.round((charges - useCharges) * 1e4) / 1e4);
  if (item.charges < 5e-4) item.charges = 0;
  removeOrUpdateExerciseItem(player, item);
  let ups = 0;
  if (skillKey && points > 0) {
    ups += trainSkill(player, skillKey, points, { source: "exercise" });
  }
  return {
    applied: effectiveMs > 0,
    chargesUsed: Math.round(useCharges * 1e3) / 1e3,
    points,
    skillKey,
    exhausted: (item.charges || 0) <= 0,
    ups,
    label: FIGHTING_LABELS[skillKey] || skillKey,
    minutes: usedMin,
    itemName: item.name,
    chargesLeft: Math.floor(item.charges || 0),
    usedMs: effectiveMs,
    msPerCharge,
    durationMin,
    maxCharges: maxC
  };
}
var _exerciseSyncLock = false;
function syncExerciseTraining(player, now = Date.now()) {
  ensureExerciseTrainFields(player);
  if (player.activity !== "training" || player.trainMode !== "exercise" || !player.trainExerciseUid) {
    if (player.exerciseTrainAt == null) player.exerciseTrainAt = now;
    return {
      applied: false,
      chargesUsed: 0,
      points: 0,
      skillKey: null,
      exhausted: false,
      ups: 0
    };
  }
  if (_exerciseSyncLock) {
    return {
      applied: false,
      chargesUsed: 0,
      points: 0,
      skillKey: player.trainSkillKey,
      exhausted: false,
      ups: 0,
      skipped: true
    };
  }
  _exerciseSyncLock = true;
  try {
    const last = Number(player.exerciseTrainAt) || now;
    let elapsedMs = Math.max(0, now - last);
    if (elapsedMs < 200) {
      return {
        applied: false,
        chargesUsed: 0,
        points: 0,
        skillKey: player.trainSkillKey,
        exhausted: false,
        ups: 0
      };
    }
    const r = applyExerciseTraining(player, elapsedMs);
    if (r.exhausted && r.usedMs > 0 && r.usedMs < elapsedMs) {
      player.exerciseTrainAt = last + r.usedMs;
    } else {
      player.exerciseTrainAt = now;
    }
    if (r.exhausted) {
      player.activity = "idle";
      player.trainMode = null;
      player.trainExerciseUid = null;
      player.trainSkillKey = null;
    }
    return r;
  } finally {
    _exerciseSyncLock = false;
  }
}
function exerciseTrainToast(result) {
  if (!result) return null;
  if (result.exhausted && result.reason === "missing") {
    return "Varinha de treino n\xE3o encontrada \u2014 treino parado.";
  }
  if (result.exhausted && !result.applied) {
    return "Exercise weapon sem cargas \u2014 treino parado.";
  }
  if (!result.applied || !result.chargesUsed) return null;
  const pts = Math.round(result.points || 0);
  const left = result.chargesLeft ?? 0;
  return `Exercise: \u2212${result.chargesUsed} cargas \xB7 +${pts} pts ${result.label || ""} \xB7 restam ${left}`;
}
function exerciseEtaText(item) {
  if (!item) return "\u2014";
  normalizeExerciseItem(item);
  const charges = Math.max(0, Number(item.charges) || 0);
  const maxC = Math.max(1, Number(item.maxCharges) || charges || 1);
  const durationMin = Math.max(1, Number(item.durationMin) || 60);
  const leftMin = charges / maxC * durationMin;
  const h = Math.floor(leftMin / 60);
  const m = Math.floor(leftMin % 60);
  if (h > 0) return `${h}h ${String(m).padStart(2, "0")}m`;
  return `${m}m`;
}

// client/src/systems/offlineHunt.ts
var OFFLINE_HUNT_MAX_MS = 12 * 60 * 60 * 1e3;
var MS_PER_MOB = 2200;
function ensureHuntOfflineFields(player) {
  if (!player) return player;
  if (player.huntOfflineAt == null) {
    player.huntOfflineAt = Date.now();
  }
  return player;
}
function markHuntOfflineClock(player, now = Date.now()) {
  ensureHuntOfflineFields(player);
  player.huntOfflineAt = now;
}
function avgMobStats(hunt) {
  const pool = getHuntMonsterPool(hunt);
  if (!pool.length) {
    return { xp: 10, gold: 3, lootChance: 0.05 };
  }
  let wTotal = 0;
  let xp = 0;
  let gold = 0;
  let lootChance = 0;
  for (const m of pool) {
    const w = Math.max(1, Number(m.weight) || 1);
    let mob;
    try {
      mob = createMonster(m.id, m.level);
    } catch {
      continue;
    }
    wTotal += w;
    xp += mob.xp * w;
    gold += mob.gold * w;
    lootChance += (mob.lootChance || 0) * w;
  }
  if (wTotal <= 0) return { xp: 10, gold: 3, lootChance: 0.05 };
  return {
    xp: xp / wTotal,
    gold: gold / wTotal,
    lootChance: lootChance / wTotal
  };
}
function estimateKillsPerMinute(player) {
  const lure = getLureOption(player.lureId);
  const avgPack = (lure.min + lure.max) / 2;
  let cdSec = HUNT_SPAWN_BASE_SEC;
  try {
    cdSec = getHuntSpawnCooldownSec(player);
  } catch {
  }
  const combatMs = avgPack * MS_PER_MOB;
  const cycleMs = combatMs + cdSec * 1e3;
  if (cycleMs <= 0) return 1;
  return avgPack / cycleMs * 6e4;
}
function syncOfflineHunting(player, now = Date.now()) {
  ensureStaminaFields(player);
  ensureHuntOfflineFields(player);
  const hunting = (player.activity === "hunting" || player.location === "instance") && !!player.currentHuntId;
  if (!hunting) {
    player.huntOfflineAt = now;
    return {
      applied: false,
      minutes: 0,
      kills: 0,
      xp: 0,
      rawXp: 0,
      gold: 0,
      lootGold: 0,
      leveled: 0,
      ups: 0,
      staminaOut: false,
      leftHunt: false
    };
  }
  const hunt = getHunt(player.currentHuntId);
  if (!hunt) {
    player.location = "hub";
    player.currentHuntId = null;
    player.activity = "idle";
    player.huntOfflineAt = now;
    player.staminaUpdatedAt = now;
    return {
      applied: false,
      minutes: 0,
      kills: 0,
      xp: 0,
      rawXp: 0,
      gold: 0,
      lootGold: 0,
      leveled: 0,
      ups: 0,
      staminaOut: false,
      leftHunt: true
    };
  }
  player.location = "instance";
  player.activity = "hunting";
  const last = Number(player.huntOfflineAt) || now;
  const elapsedMs = Math.min(OFFLINE_HUNT_MAX_MS, Math.max(0, now - last));
  if (elapsedMs < 1e4) {
    return {
      applied: false,
      minutes: 0,
      kills: 0,
      xp: 0,
      rawXp: 0,
      gold: 0,
      lootGold: 0,
      leveled: 0,
      ups: 0,
      staminaOut: false,
      leftHunt: false
    };
  }
  const elapsedMin = elapsedMs / 6e4;
  const sta = Math.max(0, Number(player.stamina) || 0);
  const useMin = Math.min(elapsedMin, sta);
  if (useMin <= 0) {
    player.location = "hub";
    player.currentHuntId = null;
    player.activity = "idle";
    player.stamina = 0;
    player.staminaUpdatedAt = now;
    player.huntOfflineAt = now;
    return {
      applied: false,
      minutes: 0,
      kills: 0,
      xp: 0,
      rawXp: 0,
      gold: 0,
      lootGold: 0,
      leveled: 0,
      ups: 0,
      staminaOut: true,
      leftHunt: true
    };
  }
  const kpm = estimateKillsPerMinute(player);
  const kills = Math.max(0, Math.floor(kpm * useMin));
  const avg = avgMobStats(hunt);
  const xpBonus = hunt.xpBonus || 1;
  let totalRaw = 0;
  let totalGained = 0;
  let totalGold = 0;
  let totalLoot = 0;
  let leveled = 0;
  let ups = 0;
  const block = Math.max(1, Math.min(5, useMin));
  let leftMin = useMin;
  let leftKills = kills;
  while (leftMin > 0 && leftKills >= 0) {
    const chunkMin = Math.min(block, leftMin);
    const chunkKills = leftMin === chunkMin ? leftKills : Math.floor(kills * chunkMin / useMin);
    const n = Math.max(0, chunkKills);
    for (let i = 0; i < n; i++) {
      const raw = Math.round(avg.xp * xpBonus);
      const r = gainXp(player, raw);
      totalRaw += r.raw ?? raw;
      totalGained += r.gained ?? raw;
      leveled += r.leveled || 0;
      totalGold += Math.round(avg.gold);
    }
    if (n > 0) {
      const sk = weaponSkillKey(player);
      const pts = n * 3 * SKILL_SOURCE.hunt;
      if (sk) ups += trainSkill(player, sk, pts, { source: "hunt" });
      if (player.classId === "warrior") {
        ups += trainSkill(player, "shielding", pts * 0.6, { source: "hunt" });
      } else if (player.classId === "mage" || player.classId === "druid") {
        ups += trainSkill(player, "shielding", pts * 0.2, { source: "hunt" });
      }
    }
    const luck = Number(getFinalStats(player).luck) || 0;
    const dropP = Math.min(0.55, (avg.lootChance || 0.05) + luck * 8e-3);
    totalLoot += Math.round(n * dropP * (avg.gold * 2.5 + 8));
    player.stamina = Math.max(0, (player.stamina || 0) - chunkMin);
    leftMin -= chunkMin;
    leftKills -= n;
    if (player.stamina <= 0) break;
  }
  player.gold = Math.max(0, Math.floor((player.gold || 0) + totalGold + totalLoot));
  player.kills = Math.max(0, Math.floor((player.kills || 0) + kills));
  player.staminaUpdatedAt = now;
  player.huntOfflineAt = last + useMin * 6e4;
  let leftHunt = false;
  let staminaOut = false;
  if (player.stamina <= 0) {
    player.stamina = 0;
    player.location = "hub";
    player.currentHuntId = null;
    player.activity = "idle";
    player.huntOfflineAt = now;
    leftHunt = true;
    staminaOut = true;
  }
  clampVitals(player);
  return {
    applied: kills > 0 || useMin > 0,
    minutes: useMin,
    kills,
    xp: totalGained,
    rawXp: totalRaw,
    gold: totalGold,
    lootGold: totalLoot,
    leveled,
    ups,
    staminaOut,
    leftHunt,
    huntName: hunt.name,
    huntIcon: hunt.icon
  };
}
function offlineHuntToast(result) {
  if (!result) return null;
  if (result.staminaOut && !result.applied) {
    return "Stamina esgotada offline \u2014 voltou ao templo.";
  }
  if (!result.applied || !result.minutes) return null;
  const h = Math.floor(result.minutes / 60);
  const m = result.minutes % 60;
  const t = h > 0 ? `${h}h ${m}m` : `${m}m`;
  const name = result.huntName || "Hunt";
  const parts = [
    `Hunt offline (${name}): ${t}`,
    `${result.kills} kills`,
    `+${Math.floor(result.xp)} XP`,
    `+${Math.floor(result.gold + (result.lootGold || 0))} \u{1FA99}`
  ];
  if (result.leveled > 0) parts.push(`+${result.leveled} level`);
  if (result.staminaOut) parts.push("stamina acabou \u2192 cidade");
  return parts.join(" \xB7 ");
}

// client/src/data/partyFormation.ts
var PARTY_MAX = 4;
var FORMATION_SLOTS = [
  {
    id: "tank",
    dx: 0,
    dy: 0,
    role: "melee",
    prefer: ["warrior"]
  },
  {
    id: "support_l",
    dx: -1.55,
    dy: 1.15,
    role: "ranged",
    prefer: ["mage", "druid"]
  },
  {
    id: "support_r",
    dx: 1.55,
    dy: 1.15,
    role: "ranged",
    prefer: ["mage", "druid"]
  },
  {
    id: "backline",
    dx: 0,
    dy: 1.65,
    role: "hybrid",
    prefer: ["paladin", "mage", "druid"]
  }
];
function assignFormationSlots(members) {
  const list = (members || []).slice(0, PARTY_MAX);
  if (!list.length) return [];
  const used = /* @__PURE__ */ new Set();
  const out = [];
  const takeSlot = (pred) => {
    const i = FORMATION_SLOTS.findIndex((s, idx) => !used.has(idx) && pred(s));
    if (i < 0) {
      const j = FORMATION_SLOTS.findIndex((_, idx) => !used.has(idx));
      return j;
    }
    return i;
  };
  for (const p of list.filter((m) => m.classId === "warrior")) {
    const i = takeSlot((s) => s.id === "tank" || s.role === "melee");
    if (i < 0) break;
    used.add(i);
    out.push({ player: p, slotIndex: i });
  }
  for (const p of list.filter(
    (m) => m.classId === "mage" || m.classId === "druid"
  )) {
    const i = takeSlot(
      (s) => s.id === "support_l" || s.id === "support_r" || s.role === "ranged"
    );
    if (i < 0) break;
    used.add(i);
    out.push({ player: p, slotIndex: i });
  }
  for (const p of list) {
    if (out.some((o) => o.player === p)) continue;
    const i = takeSlot(() => true);
    if (i < 0) break;
    used.add(i);
    out.push({ player: p, slotIndex: i });
  }
  return out;
}
function soloFormation(player) {
  if (!player) return [];
  return [{ player, slotIndex: 0, isActive: true }];
}

// client/src/visual/sprites.ts
var SPRITE_DEFS = {
  // ── heróis ──
  druid: { id: "druid", src: "assets/sprites/druid_sheet.jpg", frames: 4, drawH: 72 },
  mage: { id: "mage", src: "assets/sprites/mage_sheet.jpg", frames: 4, drawH: 72 },
  warrior: { id: "warrior", src: "assets/sprites/warrior_sheet.jpg", frames: 4, drawH: 72 },
  paladin: { id: "paladin", src: "assets/sprites/paladin_sheet.jpg", frames: 4, drawH: 72 },
  // ── monstros ──
  rat: { id: "rat", src: "assets/sprites/rat_sheet.jpg", frames: 4, drawH: 48 },
  bug: { id: "bug", src: "assets/sprites/bug_sheet.jpg", frames: 4, drawH: 48 },
  troll: { id: "troll", src: "assets/sprites/troll_sheet.jpg", frames: 4, drawH: 64 },
  rotworm: { id: "rotworm", src: "assets/sprites/rotworm_sheet.jpg", frames: 4, drawH: 52 },
  minotaur: { id: "minotaur", src: "assets/sprites/minotaur_sheet.jpg", frames: 4, drawH: 68 },
  orc: { id: "orc", src: "assets/sprites/orc_sheet.jpg", frames: 4, drawH: 64 },
  dragon: { id: "dragon", src: "assets/sprites/dragon_sheet.jpg", frames: 4, drawH: 80 },
  // ── FX ──
  ice_fx: {
    id: "ice_fx",
    src: "assets/sprites/ice_fx_sheet.jpg",
    frames: 6,
    keyBlack: true,
    drawH: 44
  },
  fire_fx: {
    id: "fire_fx",
    src: "assets/sprites/fire_fx_sheet.jpg",
    frames: 6,
    keyBlack: true,
    drawH: 44
  }
};
var HUNT_BG = {
  rats: "assets/sprites/bg_rats.jpg",
  bugs: "assets/sprites/bg_bugs.jpg",
  trolls: "assets/sprites/bg_trolls.jpg",
  rotworms: "assets/sprites/bg_rotworms.jpg",
  minotaurs: "assets/sprites/bg_minotaurs.jpg",
  orcs: "assets/sprites/bg_orcs.jpg",
  dragons: "assets/sprites/bg_dragons.jpg",
  forest: "assets/sprites/bg_rats.jpg",
  city: "assets/sprites/bg_rats.jpg"
};
var HERO_FRAME = { idleA: 0, idleB: 1, cast: 2, attack: 3 };
var MOB_FRAME = { idleA: 0, idleB: 1, attack: 2, hurt: 3 };
function heroSheetId(classId) {
  switch (classId) {
    case "druid":
      return "druid";
    case "mage":
      return "mage";
    case "warrior":
      return "warrior";
    case "paladin":
      return "paladin";
    default:
      return null;
  }
}
var HERO_IDS = /* @__PURE__ */ new Set(["druid", "mage", "warrior", "paladin"]);
var FX_IDS = /* @__PURE__ */ new Set(["ice_fx", "fire_fx"]);
function mobSheetId(templateId) {
  if (!templateId || HERO_IDS.has(templateId) || FX_IDS.has(templateId)) return null;
  if (SPRITE_DEFS[templateId]) return templateId;
  return null;
}
var cache = {};
var loading = {};
function isChromaKey(r, g, b) {
  if (r >= 160 && b >= 160 && g <= 145 && r + b > g * 2.1) return true;
  if (r >= 200 && b >= 170 && g >= 100 && g <= 200 && r > g + 20 && b > g) return true;
  if (r > 180 && b > 150 && g < 160 && Math.abs(r - b) < 80) return true;
  if (r > 220 && b > 180 && g > 80 && g < 190 && r > g) return true;
  return false;
}
function isNearBlack(r, g, b) {
  return r < 35 && g < 35 && b < 45;
}
function processChroma(img, keyBlack) {
  const c = document.createElement("canvas");
  c.width = img.naturalWidth || img.width;
  c.height = img.naturalHeight || img.height;
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0);
  const imageData = ctx.getImageData(0, 0, c.width, c.height);
  const d = imageData.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    if (isChromaKey(r, g, b) || keyBlack && isNearBlack(r, g, b)) {
      d[i + 3] = 0;
    }
  }
  ctx.putImageData(imageData, 0, 0);
  return c;
}
function getSheet(id) {
  return cache[id] || null;
}
function ensureSheet(id) {
  if (cache[id]?.ready) return Promise.resolve(cache[id]);
  if (loading[id]) return loading[id];
  const def = SPRITE_DEFS[id];
  if (!def) return Promise.resolve(null);
  loading[id] = new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      try {
        const canvas = processChroma(img, !!def.keyBlack);
        const prepared = {
          id,
          canvas,
          frames: def.frames,
          frameW: Math.floor(canvas.width / def.frames),
          frameH: canvas.height,
          drawH: def.drawH,
          ready: true
        };
        cache[id] = prepared;
        resolve(prepared);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = def.src;
  });
  return loading[id];
}
function preloadCoreSprites() {
  const ids = Object.keys(SPRITE_DEFS);
  return Promise.all(ids.map((id) => ensureSheet(id))).then(() => void 0);
}
function drawSpriteFrame(ctx, sheet, frameIndex, dx, dy, opts = {}) {
  if (!sheet?.ready) return;
  const fi = Math.max(0, Math.min(sheet.frames - 1, Math.floor(frameIndex)));
  const scale = opts.scale ?? 1;
  const drawH = sheet.drawH * scale;
  const aspect = sheet.frameW / Math.max(1, sheet.frameH);
  const drawW = drawH * aspect;
  ctx.save();
  if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
  ctx.translate(dx, dy);
  if (opts.flipX) ctx.scale(-1, 1);
  ctx.drawImage(
    sheet.canvas,
    fi * sheet.frameW,
    0,
    sheet.frameW,
    sheet.frameH,
    -drawW / 2,
    -drawH,
    drawW,
    drawH
  );
  ctx.restore();
}
function idleFrameIndex(t, a = 0, b = 1) {
  return Math.floor(t * 0.45) % 2 === 0 ? a : b;
}
var bgCache = {};
var bgLoading = {};
var currentBgKey = "rats";
function ensureBackground(huntId) {
  const key = huntId && HUNT_BG[huntId] ? huntId : currentBgKey || "rats";
  currentBgKey = key;
  if (bgCache[key]) return Promise.resolve(bgCache[key]);
  if (bgLoading[key]) return bgLoading[key];
  const src = HUNT_BG[key] || HUNT_BG.rats;
  bgLoading[key] = new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      bgCache[key] = img;
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
  return bgLoading[key];
}
function preloadAllBackgrounds() {
  return Promise.all(Object.keys(HUNT_BG).map((k) => ensureBackground(k))).then(
    () => void 0
  );
}
function getBackgroundImage(huntId) {
  const key = huntId || currentBgKey || "rats";
  return bgCache[key] || bgCache.rats || null;
}
function setBackgroundHunt(huntId) {
  currentBgKey = huntId && HUNT_BG[huntId] ? huntId : "rats";
  ensureBackground(currentBgKey);
}

// client/src/visual/arena.ts
var MONSTER_PALETTES = {
  rat: { body: "#8a7060", dark: "#4a3830", eye: "#ffcc00", shape: "beast" },
  bug: { body: "#6dbf4c", dark: "#3d7a28", eye: "#ff2222", shape: "spider" },
  troll: { body: "#7a8f5c", dark: "#3a4a28", eye: "#ffaa00", shape: "brute" },
  minotaur: { body: "#8b6914", dark: "#4a3808", eye: "#ff4400", shape: "brute" },
  rotworm: { body: "#6a5a40", dark: "#3a3020", eye: "#aaff00", shape: "beast" },
  orc: { body: "#5a8f3c", dark: "#3a5f24", eye: "#ffaa00", shape: "humanoid" },
  dragon: { body: "#c04545", dark: "#702020", eye: "#ffee55", shape: "dragon" },
  slime: { body: "#5ecf6a", dark: "#2f8a3c", eye: "#1a1a1a", shape: "slime" },
  // dummy de treino (madeira)
  trainer: { body: "#a67c52", dark: "#5c4030", eye: "#2a1810", shape: "brute" }
};
var SQM_PX = 86;
var FORMATION_PX = 78;
var HERO_BOX_SCALE = 1.95;
var MOB_BOX_SCALE = 1.4;
var ALLY_BOX_SCALE = 1.75;
var BattleArena = class {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.w = canvas.width;
    this.h = canvas.height;
    this.player = null;
    this.enemy = null;
    this.enemies = [];
    this.party = [];
    this.zoneId = "forest";
    this.boxMode = true;
    this.pullX = this.w / 2;
    this.pullY = this.h * 0.48;
    this.playerX = this.pullX;
    this.enemyX = this.w - 70;
    this.groundY = this.h - 36;
    this.centerY = this.pullY;
    this.pOffset = { x: 0, y: 0 };
    this.eOffset = { x: 0, y: 0 };
    this.pFlash = 0;
    this.eFlash = 0;
    this.pShake = 0;
    this.eShake = 0;
    this.mobFx = {};
    this.idleT = 0;
    this.projectiles = [];
    this.floats = [];
    this.fx = [];
    this.slash = null;
    this.spawnAnims = {};
    this.heroAnim = null;
    this.mobAnim = {};
    this._raf = null;
    this._running = false;
    preloadCoreSprites();
    preloadAllBackgrounds();
  }
  layout() {
    if (!this.w || this.w < 32) {
      this.w = this.canvas.width / (window.devicePixelRatio || 1) || this.canvas.width;
    }
    if (!this.h || this.h < 32) {
      this.h = this.canvas.height / (window.devicePixelRatio || 1) || this.canvas.height;
    }
    if (this.boxMode) {
      this.pullX = this.w / 2;
      this.pullY = this.h * 0.52;
      this.centerY = this.pullY;
      this.groundY = this.pullY + 28;
      const active = this.activePartyMember();
      const pos = this.formationPos(active?.slotIndex ?? 0);
      this.playerX = pos.x;
      this.centerY = pos.y;
    } else {
      this.playerX = Math.floor(this.w * 0.28);
      this.enemyX = Math.floor(this.w * 0.72);
      this.groundY = this.h - Math.max(40, Math.floor(this.h * 0.12));
      this.centerY = this.groundY;
      this.pullX = this.playerX;
      this.pullY = this.groundY;
    }
  }
  activePartyMember() {
    if (this.party?.length) {
      return this.party.find((m) => m.isActive) || this.party[0];
    }
    return null;
  }
  /** Posição em px de um slot de formação (0=tank … 3=backline). */
  formationPos(slotIndex = 0) {
    const slot = FORMATION_SLOTS[slotIndex] || FORMATION_SLOTS[0];
    return {
      x: this.pullX + slot.dx * FORMATION_PX,
      y: this.pullY + slot.dy * FORMATION_PX * 0.78
    };
  }
  /** Posição em px de um SQM 0–7 ao redor do TANK (pull center). */
  sqmPos(sqm) {
    const o = SQM_OFFSETS[sqm] || SQM_OFFSETS[0];
    return {
      x: this.pullX + o.dx * SQM_PX,
      y: this.pullY + o.dy * SQM_PX * 0.72
    };
  }
  primaryEnemy() {
    if (this.enemy && this.enemy.hp > 0) return this.enemy;
    return (this.enemies || []).find((e) => e.hp > 0) || null;
  }
  enemyPos(enemy) {
    if (!enemy) return { x: this.enemyX, y: this.groundY };
    if (this.boxMode && enemy.sqm != null) {
      const p = this.sqmPos(enemy.sqm);
      return { x: p.x, y: p.y };
    }
    return { x: this.enemyX, y: this.groundY };
  }
  start() {
    if (this._running) return;
    this._running = true;
    const loop = () => {
      this._raf = requestAnimationFrame(loop);
      this.tick();
      this.draw();
    };
    loop();
  }
  stop() {
    this._running = false;
    if (this._raf) cancelAnimationFrame(this._raf);
  }
  setPlayer(player) {
    this.player = player;
    if (player) {
      this.party = soloFormation(player).map((m) => ({
        ...m,
        isActive: true
      }));
    } else {
      this.party = [];
    }
  }
  /**
   * Party futura (até 4). Ordena slots via assignFormationSlots.
   * @param {any[]} members — lista de players
   * @param {string|number} activeId — characterId / name do ativo
   */
  setParty(members, activeId = null) {
    const assigned = assignFormationSlots(members || []);
    this.party = assigned.map((m) => ({
      ...m,
      isActive: activeId != null ? m.player?.id === activeId || m.player?.name === activeId || m.player === activeId : m.slotIndex === 0
    }));
    const active = this.party.find((m) => m.isActive) || this.party[0];
    this.player = active?.player || this.player;
    this.layout();
  }
  setEnemy(enemy) {
    this.enemy = enemy;
    if (enemy && !this.enemies?.length) this.enemies = enemy.hp > 0 ? [enemy] : [];
  }
  setEnemies(list) {
    this.enemies = Array.isArray(list) ? list.filter((e) => e && e.hp > 0) : [];
    this.enemy = this.enemies[0] || null;
  }
  setBoxMode(on) {
    this.boxMode = !!on;
    this.layout();
  }
  setZone(zoneId) {
    this.zoneId = zoneId || "rats";
    setBackgroundHunt(this.zoneId);
    ensureBackground(this.zoneId);
  }
  /** Eventos vindos do combate */
  play(event) {
    if (!event) return;
    const target = event.enemy || this.primaryEnemy();
    const pos = this.enemyPos(target);
    switch (event.type) {
      case "player_attack":
        this.animatePlayerAttack(event);
        break;
      case "enemy_attack":
        this.animateEnemyAttack(event);
        break;
      case "float":
        this.addFloat(event.side || "enemy", event.text, event.color, event.crit, target);
        break;
      case "heal":
        this.addFloat("player", `+${event.amount}`, "#3dd68c");
        this.burst(this.playerX, this.centerY - 40, "#3dd68c", 6);
        break;
      case "spawn": {
        const mob = event.enemy || target;
        const p = this.enemyPos(mob);
        if (mob?.uid) this.spawnAnims[mob.uid] = { t: 0 };
        this.burst(p.x, p.y - 10, "#6a9cff", 14);
        this.burst(p.x, p.y - 20, "#ffffff", 8);
        this.burst(p.x, p.y - 14, "#ffc857", 5);
        break;
      }
      case "death":
        this.burst(pos.x, pos.y - 35, "#ffc857", 14);
        if (target?.uid) {
          if (!this.mobFx[target.uid]) this.mobFx[target.uid] = {};
          this.mobFx[target.uid].flash = 1;
        }
        break;
      case "player_hit":
        this.pFlash = 1;
        this.pShake = 8;
        if (event.dmg) this.addFloat("player", `-${event.dmg}`, "#ff8b98");
        break;
      case "enemy_hit":
        if (target?.uid) {
          if (!this.mobFx[target.uid]) this.mobFx[target.uid] = {};
          this.mobFx[target.uid].flash = 1;
          this.mobFx[target.uid].shake = 8;
        }
        this.eFlash = 1;
        this.eShake = 8;
        if (event.dmg != null) {
          this.addFloat("enemy", `-${event.dmg}`, event.crit ? "#ffc857" : "#ff8b98", event.crit, target);
        }
        break;
      default:
        break;
    }
  }
  animatePlayerAttack(ev) {
    const style = ev.style || "melee";
    const cls = this.player ? CLASSES[this.player.classId] : null;
    const weapon = cls?.weapon || "sword";
    const target = this.primaryEnemy();
    const tp = this.enemyPos(target);
    const uid = target?.uid;
    const hitFx = () => {
      if (uid) {
        if (!this.mobFx[uid]) this.mobFx[uid] = {};
        this.mobFx[uid].flash = 1;
        this.mobFx[uid].shake = 10;
      }
      this.eFlash = 1;
      this.eShake = 10;
      if (ev.dmg != null) {
        this.addFloat("enemy", `-${ev.dmg}`, ev.crit ? "#ffc857" : "#fff", ev.crit, target);
      }
      this.burst(tp.x, tp.y - 35, ev.crit ? "#ffc857" : "#ffffff", ev.crit ? 12 : 6);
    };
    if (style === "melee" || weapon === "sword" && style !== "ranged" && !String(style).startsWith("magic")) {
      const dx = tp.x - this.playerX;
      this.pOffset.x = Math.sign(dx || 1) * 18;
      this.pOffset.y = (tp.y - this.centerY) * 0.15;
      this.heroAnim = { mode: "cast", t: 0, dur: 0.22 };
      this.slash = { x: tp.x - 10, y: tp.y - 30, life: 1, rot: -0.6 };
      setTimeout(() => {
        this.heroAnim = { mode: "attack", t: 0, dur: 0.28 };
        this.pOffset.x = 0;
        this.pOffset.y = 0;
        hitFx();
      }, 120);
    } else if (style.startsWith("magic") || style === "heal" || weapon === "staff" || weapon === "rod") {
      const color = style === "magic_fire" ? "#ff6b35" : style === "magic_ice" ? "#7ad7ff" : style === "magic_earth" ? "#8fd3a8" : style === "magic_holy" ? "#ffe08a" : style === "heal" ? "#3dd68c" : "#b56bff";
      if (style === "heal") {
        this.burst(this.playerX, this.centerY - 40, color, 10);
        if (ev.heal) this.addFloat("player", `+${ev.heal}`, color);
        if (ev.dmg) {
          this.spawnProjectile(this.playerX, this.centerY - 45, tp.x, tp.y - 40, color, hitFx);
        }
      } else {
        this.heroAnim = { mode: "cast", t: 0, dur: 0.55 };
        const kind = style === "magic_ice" ? "ice" : style === "magic_fire" ? "fire" : "bolt";
        this.pOffset.x = 6;
        this.spawnProjectile(
          this.playerX + 8,
          this.centerY - 48,
          tp.x,
          tp.y - 40,
          color,
          () => {
            this.pOffset.x = 0;
            this.heroAnim = { mode: "attack", t: 0, dur: 0.35 };
            hitFx();
            if (uid) {
              this.mobAnim[uid] = { mode: "hurt", t: 0, dur: 0.4 };
            }
          },
          kind
        );
      }
    } else {
      this.heroAnim = { mode: "cast", t: 0, dur: 0.35 };
      this.pOffset.x = 4;
      this.spawnProjectile(
        this.playerX + 10,
        this.centerY - 44,
        tp.x,
        tp.y - 38,
        "#ffc857",
        () => {
          this.pOffset.x = 0;
          this.heroAnim = { mode: "attack", t: 0, dur: 0.3 };
          hitFx();
        },
        "arrow"
      );
    }
  }
  animateEnemyAttack(ev) {
    const uid = ev.enemyUid;
    const mob = uid && this.enemies.find((e) => e.uid === uid) || this.primaryEnemy();
    const pos = this.enemyPos(mob);
    if (uid) {
      if (!this.mobFx[uid]) this.mobFx[uid] = {};
      this.mobFx[uid].lunge = 1;
      this.mobAnim[uid] = { mode: "attack", t: 0, dur: 0.45 };
    }
    setTimeout(() => {
      if (uid && this.mobFx[uid]) this.mobFx[uid].lunge = 0;
      this.pFlash = 1;
      this.pShake = 10;
      if (ev.dmg != null) this.addFloat("player", `-${ev.dmg}`, "#ff8b98");
      this.burst(this.playerX, this.centerY - 35, "#ff8b98", 6);
    }, 100);
    void pos;
  }
  spawnProjectile(x0, y0, x1, y1, color, onHit, kind = "orb") {
    this.projectiles.push({
      x: x0,
      y: y0,
      x1,
      y1,
      t: 0,
      speed: 0.08,
      color,
      onHit,
      kind,
      done: false
    });
  }
  addFloat(side, text, color, crit = false, enemy = null) {
    let baseX = this.playerX;
    let baseY = this.centerY - 40;
    if (side !== "player") {
      const p = this.enemyPos(enemy || this.primaryEnemy());
      baseX = p.x;
      baseY = p.y - 40;
    }
    this.floats.push({
      x: baseX + (Math.random() * 20 - 10),
      y: baseY,
      text,
      color,
      crit,
      life: 1,
      vy: -1.2
    });
  }
  burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1 + Math.random() * 2.5;
      this.fx.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 1,
        life: 1,
        color,
        size: 2 + Math.random() * 2
      });
    }
  }
  tick() {
    this.idleT += 0.05;
    this.layout();
    for (const uid of Object.keys(this.spawnAnims)) {
      const a = this.spawnAnims[uid];
      a.t += 0.05;
      if (a.t >= 1) delete this.spawnAnims[uid];
    }
    for (const uid of Object.keys(this.mobFx)) {
      const m = this.mobFx[uid];
      if (m.flash) m.flash *= 0.85;
      if (m.shake) m.shake *= 0.8;
      if (m.lunge) m.lunge *= 0.75;
    }
    this.pOffset.x *= 0.85;
    this.pOffset.y *= 0.85;
    this.eOffset.x *= 0.85;
    this.eOffset.y *= 0.85;
    this.pFlash *= 0.85;
    this.eFlash *= 0.85;
    this.pShake *= 0.8;
    this.eShake *= 0.8;
    if (this.slash) {
      this.slash.life -= 0.12;
      this.slash.rot += 0.25;
      if (this.slash.life <= 0) this.slash = null;
    }
    if (this.heroAnim) {
      this.heroAnim.t += 0.05;
      if (this.heroAnim.t >= this.heroAnim.dur) this.heroAnim = null;
    }
    for (const uid of Object.keys(this.mobAnim)) {
      const a = this.mobAnim[uid];
      a.t += 0.05;
      if (a.t >= a.dur) delete this.mobAnim[uid];
    }
    for (const p of this.projectiles) {
      if (p.done) continue;
      p.t += p.speed;
      if (p.t >= 1) {
        p.t = 1;
        p.done = true;
        if (p.onHit) p.onHit();
      }
    }
    this.projectiles = this.projectiles.filter((p) => !p.done || p.t < 1.05);
    for (const f of this.floats) {
      f.y += f.vy;
      f.life -= 0.02;
    }
    this.floats = this.floats.filter((f) => f.life > 0);
    for (const pt of this.fx) {
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vy += 0.08;
      pt.life -= 0.04;
    }
    this.fx = this.fx.filter((p) => p.life > 0);
  }
  draw() {
    const ctx = this.ctx;
    const { w, h } = this;
    this.layout();
    ctx.clearRect(0, 0, w, h);
    this.drawBackground(ctx, w, h);
    this.drawGround(ctx, w, h);
    const pBob = Math.sin(this.idleT) * 2;
    const mobs = (this.enemies || []).filter((e) => e && e.hp > 0);
    const drawList = mobs.map((e) => ({ e, pos: this.enemyPos(e) })).sort((a, b) => a.pos.y - b.pos.y);
    const partyDraw = (this.party?.length ? this.party : this.player ? soloFormation(this.player) : []).map((m) => {
      const pos = this.boxMode ? this.formationPos(m.slotIndex) : { x: this.playerX, y: this.centerY };
      return { m, pos };
    });
    for (const { pos } of partyDraw) {
      this.drawShadow(pos.x, pos.y + 10, 22);
    }
    for (const { e, pos } of drawList) {
      this.drawShadow(pos.x, pos.y + 10, e.isBoss ? 26 : 20);
    }
    const pullY = this.pullY;
    for (const { e, pos } of drawList) {
      if (pos.y <= pullY) this.drawOneMob(ctx, e, pos, pBob);
    }
    const partySorted = [...partyDraw].sort((a, b) => a.pos.y - b.pos.y);
    for (const { m, pos } of partySorted) {
      const isActive = m.isActive || m.player === this.player;
      const bob = Math.sin(this.idleT + (m.slotIndex || 0)) * 2;
      let px = pos.x + (isActive ? this.pOffset.x : 0);
      let py = pos.y + bob + (isActive ? this.pOffset.y : 0);
      if (isActive && this.pShake) {
        px += (Math.random() - 0.5) * this.pShake;
      }
      const scale = this.boxMode ? isActive ? HERO_BOX_SCALE : ALLY_BOX_SCALE : 1;
      const flash = isActive ? this.pFlash : 0;
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(scale, scale);
      if (!isActive) ctx.globalAlpha = 0.92;
      this.drawHero(ctx, 0, 0, m.player, flash);
      ctx.restore();
    }
    for (const { e, pos } of drawList) {
      if (pos.y > pullY) this.drawOneMob(ctx, e, pos, pBob);
    }
    if (this.slash) {
      ctx.save();
      ctx.globalAlpha = this.slash.life;
      ctx.translate(this.slash.x, this.slash.y);
      ctx.rotate(this.slash.rot);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 18, -0.8, 0.8);
      ctx.stroke();
      ctx.strokeStyle = "#ffc857";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 14, -0.6, 0.6);
      ctx.stroke();
      ctx.restore();
    }
    for (const p of this.projectiles) {
      const x = p.x + (p.x1 - p.x) * p.t;
      const y = p.y + (p.y1 - p.y) * p.t - Math.sin(p.t * Math.PI) * 18;
      if (p.kind === "ice" || p.kind === "fire") {
        const fxSheet = getSheet(p.kind === "ice" ? "ice_fx" : "fire_fx");
        if (fxSheet) {
          const fi = p.t < 0.85 ? Math.min(2, Math.floor(p.t * 3.2)) : Math.min(5, 3 + Math.floor((p.t - 0.85) * 20));
          drawSpriteFrame(ctx, fxSheet, fi, x, y + 16, { scale: 0.85 });
        } else {
          ctx.save();
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 14;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(x, y, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (p.kind === "arrow") {
        ctx.save();
        const ang = Math.atan2(p.y1 - p.y, p.x1 - p.x);
        ctx.translate(x, y);
        ctx.rotate(ang);
        ctx.fillStyle = p.color;
        ctx.fillRect(-8, -1.5, 16, 3);
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(2, -4);
        ctx.lineTo(2, 4);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.save();
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 12;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(x - 1, y - 1, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    for (const pt of this.fx) {
      ctx.globalAlpha = pt.life;
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
      ctx.globalAlpha = 1;
    }
    for (const f of this.floats) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, f.life * 1.4);
      ctx.font = f.crit ? "bold 14px JetBrains Mono, monospace" : "bold 12px JetBrains Mono, monospace";
      ctx.textAlign = "center";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(0,0,0,0.7)";
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      if (f.crit) {
        ctx.font = "9px JetBrains Mono, monospace";
        ctx.fillStyle = "#ffc857";
        ctx.fillText("CRIT!", f.x, f.y - 14);
      }
      ctx.restore();
    }
    for (const { m, pos } of partySorted) {
      const isActive = m.isActive || m.player === this.player;
      const pl = m.player;
      const nameY = pos.y - (this.boxMode ? 96 : 72) + pBob;
      this.drawNameplate(
        pos.x + (isActive ? this.pOffset.x : 0),
        nameY,
        pl.name || "Her\xF3i",
        pl.hp,
        pl._hpMax || 100,
        isActive ? "#5b8cff" : "#8aa0c0"
      );
    }
    for (const { e, pos } of drawList) {
      this.drawNameplate(
        pos.x,
        pos.y - (e.isBoss ? 92 : 78),
        e.name,
        e.hp,
        e.hpMax,
        e.isBoss ? "#ff9f1c" : "#ff5b6e"
      );
    }
  }
  drawOneMob(ctx, e, pos, pBob) {
    const fx2 = this.mobFx[e.uid] || {};
    const bob = Math.sin(this.idleT + (e.sqm || 0) * 0.7) * 2;
    let ex = pos.x + (fx2.shake ? (Math.random() - 0.5) * fx2.shake : 0);
    let ey = pos.y + bob;
    if (fx2.lunge) {
      ex += (this.playerX - pos.x) * 0.12 * fx2.lunge;
      ey += (this.centerY - pos.y) * 0.12 * fx2.lunge;
    }
    const flash = fx2.flash || 0;
    const spawn = this.spawnAnims[e.uid];
    const baseScale = this.boxMode ? MOB_BOX_SCALE : 1;
    if (spawn) {
      const t = Math.min(1, spawn.t);
      const ease = 1 - Math.pow(1 - t, 3);
      const scale = (0.25 + ease * 0.75) * baseScale;
      const alpha = Math.min(1, t * 1.5);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(ex, ey + 22 * (1 - ease));
      ctx.scale(scale, scale);
      this.drawMonster(ctx, 0, 0, e, flash);
      ctx.restore();
    } else if (this.boxMode) {
      ctx.save();
      ctx.translate(ex, ey);
      ctx.scale(baseScale, baseScale);
      this.drawMonster(ctx, 0, 0, e, flash);
      ctx.restore();
    } else {
      this.drawMonster(ctx, ex, ey, e, flash);
    }
  }
  drawBoxGrid(ctx) {
    ctx.save();
    ctx.strokeStyle = "rgba(106, 156, 255, 0.16)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 8; i++) {
      const p = this.sqmPos(i);
      ctx.strokeRect(p.x - 30, p.y - 16, 60, 40);
    }
    ctx.strokeStyle = "rgba(93, 206, 122, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(this.pullX - 34, this.pullY - 18, 68, 46);
    ctx.strokeStyle = "rgba(180, 140, 255, 0.12)";
    ctx.lineWidth = 1;
    for (let i = 1; i < FORMATION_SLOTS.length; i++) {
      const p = this.formationPos(i);
      ctx.strokeRect(p.x - 22, p.y - 12, 44, 32);
    }
    ctx.restore();
  }
  drawBackground(ctx, w, h) {
    const bg = getBackgroundImage(this.zoneId);
    if (bg) {
      const iw = bg.naturalWidth || bg.width;
      const ih = bg.naturalHeight || bg.height;
      const scale = Math.max(w / iw, h / ih) * 1.02;
      const dw = iw * scale;
      const dh = ih * scale;
      const ox = (w - dw) / 2;
      const oy = (h - dh) / 2;
      ctx.drawImage(bg, ox, oy, dw, dh);
      const vig = ctx.createRadialGradient(
        w / 2,
        h * 0.52,
        Math.min(w, h) * 0.28,
        w / 2,
        h * 0.52,
        Math.max(w, h) * 0.7
      );
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(0.65, "rgba(0,0,0,0.08)");
      vig.addColorStop(1, "rgba(0,0,0,0.42)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
      return;
    }
    ensureBackground(this.zoneId);
    ctx.fillStyle = "#3a342c";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#4a4034";
    const tile = 32;
    for (let y = 0; y < h; y += tile) {
      for (let x = 0; x < w; x += tile) {
        if ((x / tile + y / tile) % 2 === 0) {
          ctx.fillRect(x, y, tile, tile);
        }
      }
    }
  }
  drawTree(x, ground, scale) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, ground);
    ctx.scale(scale, scale);
    ctx.fillStyle = "#5a3a22";
    ctx.fillRect(-5, -32, 10, 32);
    ctx.fillStyle = "#2d6b3a";
    ctx.beginPath();
    ctx.arc(0, -44, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3d8a4a";
    ctx.beginPath();
    ctx.arc(-10, -36, 14, 0, Math.PI * 2);
    ctx.arc(10, -36, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  drawGround(ctx, w, h) {
    void ctx;
    void w;
    void h;
  }
  drawShadow(x, yOrR, rMaybe) {
    const ctx = this.ctx;
    let y = this.groundY + 4;
    let r = 18;
    if (rMaybe != null) {
      y = yOrR;
      r = rMaybe;
    } else {
      r = yOrR;
    }
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(x, y, r, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawNameplate(x, y, name, hp, hpMax, color) {
    const ctx = this.ctx;
    const pct = Math.max(0, Math.min(1, hp / hpMax));
    const bw = 52;
    ctx.font = "9px JetBrains Mono, monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(x - bw / 2 - 2, y - 12, bw + 4, 20);
    ctx.fillStyle = "#e8ecf4";
    ctx.fillText(name.length > 12 ? name.slice(0, 11) + "\u2026" : name, x, y);
    ctx.fillStyle = "#1a1f2a";
    ctx.fillRect(x - bw / 2, y + 3, bw, 5);
    ctx.fillStyle = color;
    ctx.fillRect(x - bw / 2, y + 3, bw * pct, 5);
  }
  drawHero(ctx, x, y, player, flash) {
    const cls = CLASSES[player.classId] || CLASSES.warrior;
    const sid = heroSheetId(player.classId);
    if (sid) {
      const sheet = getSheet(sid);
      if (sheet) {
        let frame = idleFrameIndex(this.idleT, HERO_FRAME.idleA, HERO_FRAME.idleB);
        if (this.heroAnim?.mode === "cast") frame = HERO_FRAME.cast;
        else if (this.heroAnim?.mode === "attack") frame = HERO_FRAME.attack;
        ctx.save();
        if (flash > 0.2) ctx.filter = `brightness(${1 + flash * 2})`;
        drawSpriteFrame(ctx, sheet, frame, x, y, {
          scale: 1 / HERO_BOX_SCALE * 1.15
        });
        ctx.restore();
        return;
      }
      ensureSheet(sid);
    }
    const c = cls.colors;
    const s = 3;
    ctx.save();
    ctx.translate(x, y);
    if (flash > 0.2) {
      ctx.filter = `brightness(${1 + flash * 2})`;
    }
    ctx.fillStyle = c.armorDark;
    ctx.fillRect(-4 * s, -6 * s, 3 * s, 6 * s);
    ctx.fillRect(1 * s, -6 * s, 3 * s, 6 * s);
    ctx.fillStyle = c.armor;
    ctx.fillRect(-5 * s, -14 * s, 10 * s, 9 * s);
    ctx.fillStyle = c.accent;
    ctx.fillRect(-2 * s, -12 * s, 4 * s, 3 * s);
    ctx.fillStyle = c.skin;
    ctx.fillRect(-3 * s, -20 * s, 6 * s, 6 * s);
    ctx.fillStyle = c.hair;
    ctx.fillRect(-3 * s, -22 * s, 6 * s, 3 * s);
    ctx.fillRect(-4 * s, -20 * s, 1 * s, 3 * s);
    ctx.fillStyle = "#1a1a1a";
    ctx.fillRect(-2 * s, -18 * s, 1 * s, 1 * s);
    ctx.fillRect(1 * s, -18 * s, 1 * s, 1 * s);
    this.drawWeapon(ctx, cls.weapon, c, s);
    if (cls.weapon === "sword") {
      ctx.fillStyle = c.accent;
      ctx.fillRect(-8 * s, -13 * s, 3 * s, 7 * s);
      ctx.fillStyle = c.armorDark;
      ctx.fillRect(-7 * s, -11 * s, 1 * s, 3 * s);
    }
    ctx.restore();
  }
  drawWeapon(ctx, weapon, c, s) {
    ctx.fillStyle = c.weapon;
    if (weapon === "sword") {
      ctx.fillRect(5 * s, -18 * s, 2 * s, 12 * s);
      ctx.fillStyle = c.weaponTip;
      ctx.fillRect(5 * s, -20 * s, 2 * s, 3 * s);
      ctx.fillStyle = "#c4a35a";
      ctx.fillRect(4 * s, -8 * s, 4 * s, 2 * s);
    } else if (weapon === "staff" || weapon === "rod") {
      ctx.fillRect(5 * s, -22 * s, 2 * s, 16 * s);
      ctx.fillStyle = c.weaponTip;
      ctx.beginPath();
      ctx.arc(6 * s, -22 * s, 3 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.arc(6 * s, -22 * s, 1.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (weapon === "bow") {
      ctx.strokeStyle = c.weapon;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(7 * s, -12 * s, 8 * s, -1.1, 1.1);
      ctx.stroke();
      ctx.strokeStyle = c.weaponTip;
      ctx.beginPath();
      ctx.moveTo(7 * s, -20 * s);
      ctx.lineTo(7 * s, -4 * s);
      ctx.stroke();
    }
  }
  drawMonster(ctx, x, y, enemy, flash) {
    const tid = enemy.templateId || enemy.id;
    const sheetId = mobSheetId(tid);
    if (sheetId) {
      const sheet = getSheet(sheetId);
      if (sheet) {
        const anim = this.mobAnim[enemy.uid];
        let frame = idleFrameIndex(
          this.idleT + (enemy.uid || 0) * 0.3,
          MOB_FRAME.idleA,
          MOB_FRAME.idleB
        );
        if (anim?.mode === "hurt") frame = MOB_FRAME.hurt;
        else if (anim?.mode === "attack") frame = MOB_FRAME.attack;
        else if (flash > 0.35) frame = MOB_FRAME.hurt;
        ctx.save();
        if (flash > 0.2) ctx.filter = `brightness(${1 + flash * 2.5})`;
        const sc = enemy.isBoss ? 1.3 : enemy.isElite ? 1.12 : 1;
        drawSpriteFrame(ctx, sheet, frame, x, y, {
          scale: sc / MOB_BOX_SCALE * 1,
          flipX: (enemy.sqm || 0) % 2 === 1
        });
        ctx.restore();
        return;
      }
      ensureSheet(sheetId);
    }
    const pal = MONSTER_PALETTES[tid] || MONSTER_PALETTES.rat;
    const scale = enemy.isBoss ? 1.35 : enemy.isElite ? 1.15 : 1;
    const s = 3 * scale;
    ctx.save();
    ctx.translate(x, y);
    if (flash > 0.2) ctx.filter = `brightness(${1 + flash * 2.5})`;
    const shape = enemy.shape || pal.shape;
    if (shape === "slime") {
      ctx.fillStyle = pal.body;
      ctx.beginPath();
      ctx.ellipse(0, -4 * s, 8 * s, 7 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.dark;
      ctx.beginPath();
      ctx.ellipse(0, -2 * s, 5 * s, 3 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.eye;
      ctx.fillRect(-3 * s, -7 * s, 2 * s, 2 * s);
      ctx.fillRect(2 * s, -7 * s, 2 * s, 2 * s);
      if (enemy.isBoss) {
        ctx.fillStyle = "#ffd700";
        ctx.fillRect(-3 * s, -12 * s, 6 * s, 2 * s);
        ctx.fillRect(-1 * s, -14 * s, 2 * s, 2 * s);
      }
    } else if (shape === "beast" || shape === "dragon") {
      ctx.fillStyle = pal.body;
      ctx.fillRect(-7 * s, -10 * s, 12 * s, 8 * s);
      ctx.fillRect(4 * s, -14 * s, 6 * s, 5 * s);
      ctx.fillStyle = pal.dark;
      ctx.fillRect(-8 * s, -8 * s, 4 * s, 3 * s);
      ctx.fillStyle = pal.eye;
      ctx.fillRect(7 * s, -13 * s, 2 * s, 2 * s);
      if (shape === "dragon") {
        ctx.fillStyle = pal.dark;
        ctx.fillRect(2 * s, -18 * s, 2 * s, 5 * s);
        ctx.fillRect(8 * s, -18 * s, 2 * s, 5 * s);
      }
    } else if (shape === "bat") {
      ctx.fillStyle = pal.body;
      ctx.beginPath();
      ctx.moveTo(0, -8 * s);
      ctx.lineTo(-12 * s, -14 * s);
      ctx.lineTo(-4 * s, -6 * s);
      ctx.lineTo(0, -4 * s);
      ctx.lineTo(4 * s, -6 * s);
      ctx.lineTo(12 * s, -14 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = pal.eye;
      ctx.fillRect(-2 * s, -8 * s, 1 * s, 1 * s);
      ctx.fillRect(1 * s, -8 * s, 1 * s, 1 * s);
    } else if (shape === "spider") {
      ctx.fillStyle = pal.body;
      ctx.beginPath();
      ctx.arc(0, -6 * s, 6 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.dark;
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const a = -0.8 + i * 0.35;
        ctx.beginPath();
        ctx.moveTo(-4 * s, -6 * s);
        ctx.lineTo(-12 * s, -6 * s - Math.sin(a) * 10 * s);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(4 * s, -6 * s);
        ctx.lineTo(12 * s, -6 * s - Math.sin(a) * 10 * s);
        ctx.stroke();
      }
      ctx.fillStyle = pal.eye;
      ctx.fillRect(-2 * s, -8 * s, 1 * s, 1 * s);
      ctx.fillRect(1 * s, -8 * s, 1 * s, 1 * s);
    } else if (shape === "ghost") {
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = pal.body;
      ctx.beginPath();
      ctx.arc(0, -10 * s, 7 * s, Math.PI, 0);
      ctx.lineTo(7 * s, -2 * s);
      ctx.lineTo(4 * s, -5 * s);
      ctx.lineTo(0, -2 * s);
      ctx.lineTo(-4 * s, -5 * s);
      ctx.lineTo(-7 * s, -2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = pal.eye;
      ctx.fillRect(-3 * s, -12 * s, 2 * s, 2 * s);
      ctx.fillRect(1 * s, -12 * s, 2 * s, 2 * s);
      ctx.globalAlpha = 1;
    } else {
      const tall = shape === "brute" ? 1.15 : 1;
      ctx.fillStyle = pal.body;
      ctx.fillRect(-4 * s, -14 * s * tall, 8 * s, 10 * s * tall);
      ctx.fillStyle = pal.dark;
      ctx.fillRect(-3 * s, -6 * s, 2 * s, 6 * s);
      ctx.fillRect(1 * s, -6 * s, 2 * s, 6 * s);
      ctx.fillStyle = pal.body;
      ctx.fillRect(-3 * s, -20 * s * tall, 6 * s, 6 * s);
      ctx.fillStyle = pal.eye;
      ctx.fillRect(-2 * s, -18 * s * tall, 1 * s, 1 * s);
      ctx.fillRect(1 * s, -18 * s * tall, 1 * s, 1 * s);
      ctx.fillStyle = "#ccc";
      ctx.fillRect(5 * s, -18 * s, 2 * s, 12 * s);
    }
    if (enemy.isElite) {
      ctx.fillStyle = "#ffc857";
      ctx.font = "10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("\u2605", 0, -24 * s);
    }
    ctx.restore();
  }
};

// client/src/main.ts
var PARTY_MAX2 = 4;
var state = {
  user: null,
  characterId: null,
  player: null,
  enemy: null,
  instanceKills: 0,
  /** Stats da sessão de hunt (analyzer) */
  huntSession: null,
  /** Aba do painel de combate: dealt | taken | log */
  combatLogTab: "dealt",
  leavingHunt: false,
  leaveCountdown: null,
  logLines: [],
  timer: null,
  lastTick: 0,
  selectedClass: null,
  previewT: 0,
  arena: null,
  hubPanel: "hunts",
  /** filtro ativo na loja (sword, exercise…) */
  shopFilter: "all",
  characters: [],
  partyIds: [],
  /** char id aberto no drawer (detalhe carregado) */
  drawerCharId: null,
  drawerDetail: null,
  // full player state for paper doll
  /** Treino no dummy / exercise */
  trainSkillKey: null,
  trainMode: null,
  // "dummy" | "exercise"
  trainPickerStep: "mode",
  // mode | dummy-skill | exercise-item
  trainArena: null,
  trainHitTimer: null,
  trainTickTimer: null,
  /** sessão visual de treino (máx 12h) */
  trainSession: null,
  /** timestamp ms em que o próximo monstro pode nascer (0 = já) */
  huntSpawnAt: 0,
  /** pack multi-monstro (box 8 SQM) */
  enemies: [],
  sqmCooldown: {},
  _lurePrimed: false
};
var $ = (id) => document.getElementById(id);
var el = {
  authScreen: $("auth-screen"),
  charsScreen: $("chars-screen"),
  createScreen: $("create-screen"),
  formLogin: $("form-login"),
  formRegister: $("form-register"),
  authError: $("auth-error"),
  serverStatus: $("server-status"),
  accountName: $("account-name"),
  charList: $("char-list"),
  charListEmpty: $("char-list-empty"),
  charCount: $("char-count"),
  btnLogout: $("btn-logout"),
  btnGoCreate: $("btn-go-create"),
  btnCreateBack: $("btn-create-back"),
  classCards: $("class-cards"),
  charName: $("char-name"),
  btnCreate: $("btn-create"),
  previewCanvas: $("preview-canvas"),
  previewLabel: $("preview-label"),
  drawer: $("char-drawer"),
  drawerBackdrop: $("drawer-backdrop"),
  drawerClose: $("drawer-close"),
  drawerName: $("drawer-name"),
  drawerClass: $("drawer-class"),
  drawerStatus: $("drawer-status"),
  drawerSkills: $("drawer-skills"),
  drawerDoll: $("drawer-doll"),
  drawerBackpack: $("drawer-backpack"),
  drawerCap: $("drawer-cap"),
  drawerBpHint: $("drawer-bp-hint"),
  drawerStaminaLabel: $("drawer-stamina-label"),
  drawerStaminaFill: $("drawer-stamina-fill"),
  drawerXpBonus: $("drawer-xp-bonus"),
  drawerPlay: $("drawer-play"),
  drawerParty: $("drawer-party"),
  skillsDrawer: $("skills-drawer"),
  skillsDrawerClose: $("skills-drawer-close"),
  btnDrawerSkills: $("btn-drawer-skills"),
  game: $("game"),
  heroName: $("hero-name"),
  heroClass: $("hero-class"),
  portrait: $("portrait"),
  gold: $("gold"),
  locBadge: $("loc-badge"),
  staminaBadge: $("stamina-badge"),
  staminaText: $("stamina-text"),
  staminaFill: $("stamina-fill"),
  level: $("level"),
  xp: $("xp"),
  xpNext: $("xp-next"),
  xpFill: $("xp-fill"),
  hp: $("hp"),
  hpMax: $("hp-max"),
  hpFill: $("hp-fill"),
  mana: $("mana"),
  manaMax: $("mana-max"),
  manaFill: $("mana-fill"),
  statGrid: $("stat-grid"),
  hubView: $("hub-view"),
  instanceView: $("instance-view"),
  hubPanel: $("hub-panel"),
  huntName: $("hunt-name"),
  huntMeta: $("hunt-meta"),
  huntSpawnOverlay: $("hunt-spawn-overlay"),
  huntSpawnCount: $("hunt-spawn-count"),
  huntSpawnDetail: $("hunt-spawn-detail"),
  huntSpawnArc: $("hunt-spawn-arc"),
  btnLeaveHunt: $("btn-leave-hunt"),
  battleCanvas: $("battle-canvas"),
  combatLog: $("combat-log"),
  btnSave: $("btn-save"),
  combatHotbar: $("combat-hotbar"),
  lureOptions: $("lure-options"),
  slotPicker: $("slot-picker"),
  slotPickerList: $("slot-picker-list"),
  slotPickerTitle: $("slot-picker-title"),
  slotPickerClose: $("slot-picker-close"),
  slotPickerThresh: $("slot-picker-thresh"),
  slotPickerThreshLab: $("slot-picker-thresh-lab"),
  slotPickerPct: $("slot-picker-pct"),
  slotPickerMinus: $("slot-picker-minus"),
  slotPickerPlus: $("slot-picker-plus"),
  sellAllDrawer: $("sell-all-drawer"),
  sellAllSummary: $("sell-all-summary"),
  sellAllGold: $("sell-all-gold"),
  sellAllClose: $("sell-all-close"),
  sellAllCancel: $("sell-all-cancel"),
  sellAllConfirm: $("sell-all-confirm"),
  huntAnalyzer: $("hunt-analyzer"),
  trainAnalyzer: $("train-analyzer"),
  trainView: $("train-view"),
  gameBody: $("game-body"),
  anTime: $("an-time"),
  anRawXp: $("an-raw-xp"),
  anXp: $("an-xp"),
  anTtl: $("an-ttl"),
  anXpFill: $("an-xp-fill"),
  anKills: $("an-kills"),
  anMonsters: $("an-monsters"),
  anLootTotal: $("an-loot-total"),
  anSpent: $("an-spent"),
  anBalance: $("an-balance"),
  btnChars: $("btn-chars"),
  btnLogoutGame: $("btn-logout-game"),
  btnTrain: $("btn-train"),
  trainSkillPicker: $("train-skill-picker"),
  trainSkillList: $("train-skill-list"),
  trainSkillClose: $("train-skill-close"),
  trainDrawerClose: $("train-drawer-close"),
  trainCanvas: $("train-canvas"),
  trainSkillName: $("train-skill-name"),
  trainSkillValue: $("train-skill-value"),
  trainSkillTries: $("train-skill-tries"),
  trainSkillFill: $("train-skill-fill"),
  trainStatus: $("train-status"),
  trainChangeSkill: $("train-change-skill"),
  trainStop: $("train-stop"),
  trTime: $("tr-time"),
  trTimeMax: $("tr-time-max"),
  trSessionFill: $("tr-session-fill"),
  trMode: $("tr-mode"),
  trSkill: $("tr-skill"),
  trProgress: $("tr-progress"),
  trSkillRange: $("tr-skill-range"),
  trExtraLab: $("tr-extra-lab"),
  trExtraVal: $("tr-extra-val"),
  btnOpenSet: $("btn-open-set"),
  btnHubSkills: $("btn-hub-skills"),
  hubDoll: $("hub-doll"),
  hubBackpack: $("hub-backpack"),
  hubCap: $("hub-cap"),
  hubBpHint: $("hub-bp-hint"),
  saveStatus: $("save-status"),
  partyBar: $("party-bar"),
  toast: $("toast"),
  loading: $("loading")
};
function toast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.remove("hidden");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.toast.classList.add("hidden"), 2400);
}
function setLoading(on, text = "Carregando\u2026") {
  el.loading.classList.toggle("hidden", !on);
  if (on) el.loading.querySelector(".loading-box").textContent = text;
}
function showAuthError(msg) {
  if (!msg) {
    el.authError.classList.add("hidden");
    el.authError.textContent = "";
    return;
  }
  el.authError.textContent = msg;
  el.authError.classList.remove("hidden");
}
function showScreen(name) {
  el.authScreen.classList.toggle("hidden", name !== "auth");
  el.charsScreen.classList.toggle("hidden", name !== "chars");
  el.createScreen?.classList.toggle("hidden", name !== "create");
  el.game.classList.toggle("hidden", name !== "game");
  if (name === "auth") closeDrawer();
}
function log(msg, cls) {
  state.logLines.unshift({ msg, cls });
  if (state.logLines.length > 40) state.logLines.pop();
  el.combatLog.innerHTML = state.logLines.slice(0, 10).map((l) => `<div class="line ${l.cls || ""}">${l.msg}</div>`).join("");
}
function fx(ev) {
  state.arena?.play(ev);
}
function syncArena() {
  if (!state.arena || !state.player) return;
  const v = getVitals(state.player);
  state.player._hpMax = v.hpMax;
  state.arena.setPlayer(state.player);
  const hunting = state.player.location === "instance";
  if (state.arena.setBoxMode) state.arena.setBoxMode(hunting);
  if (hunting) {
    ensureEnemies(state);
    if (state.arena.setEnemies) state.arena.setEnemies(state.enemies);
    else state.arena.setEnemy(state.enemy);
  } else {
    if (state.arena.setEnemies) state.arena.setEnemies([]);
    state.arena.setEnemy(state.enemy);
  }
  const hunt = getHunt(state.player.currentHuntId);
  state.arena.setZone(hunt?.id || "rats");
}
function renderLureBar() {
  const bar = el.lureOptions;
  if (!bar || !state.player) return;
  const cur = normalizeLureId(state.player.lureId);
  state.player.lureId = cur;
  bar.innerHTML = LURE_OPTIONS.map(
    (o) => `<button type="button" class="lure-chip ${o.id === cur ? "active" : ""}" data-lure="${o.id}" title="Box de ${o.label} monstro(s) ao redor">${o.label}</button>`
  ).join("");
  bar.querySelectorAll("[data-lure]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!state.player) return;
      const id = btn.dataset.lure;
      state.player.lureId = normalizeLureId(id);
      const pack = (state.enemies || []).filter((e) => e && e.hp > 0).length;
      toast(
        pack > 0 ? `Lure ${getLureLabel(state.player.lureId)} \xB7 vale na pr\xF3xima wave (ap\xF3s wipe + CD)` : `Lure ${getLureLabel(state.player.lureId)} \xB7 50% min/max`
      );
      persist(true);
      renderLureBar();
    });
  });
}
function getLureLabel(id) {
  return LURE_OPTIONS.find((o) => o.id === id)?.label || id;
}
var IDLE_DRAFT_KEY = "ashoria_idle_draft_v1";
function embedSessionsOnPlayer() {
  const p = state.player;
  if (!p) return;
  if (state.huntSession && p.location === "instance") {
    p.savedHuntSession = state.huntSession;
  } else if (p.location !== "instance") {
    p.savedHuntSession = null;
  }
  if (state.trainSession && p.activity === "training") {
    const s = state.trainSession;
    p.savedTrainSession = {
      startedAt: s.startedAt,
      skillKey: s.skillKey,
      mode: s.mode,
      skillStart: s.skillStart,
      skillBest: s.skillBest
    };
    p.trainSessionStartedAt = s.startedAt;
    p.trainSessionSkillStart = s.skillStart;
    p.trainSessionSkillBest = s.skillBest;
    p.trainSessionMode = s.mode;
    p.trainSessionSkillKey = s.skillKey;
  } else if (p.activity !== "training") {
    p.savedTrainSession = null;
    p.trainSessionStartedAt = null;
    p.trainSessionSkillStart = null;
    p.trainSessionSkillBest = null;
    p.trainSessionMode = null;
    p.trainSessionSkillKey = null;
  }
  p.savedInstanceKills = state.instanceKills || 0;
}
function readPersistedTrainSession(p) {
  if (!p || p.activity !== "training" || !p.trainSkillKey) return null;
  const nested = p.savedTrainSession;
  if (nested && nested.startedAt && nested.skillKey) {
    return {
      startedAt: Number(nested.startedAt),
      skillKey: nested.skillKey,
      mode: nested.mode || p.trainMode || "dummy",
      skillStart: Number(nested.skillStart) || 0,
      skillBest: Number(nested.skillBest) || Number(nested.skillStart) || 0
    };
  }
  if (p.trainSessionStartedAt && p.trainSessionSkillKey) {
    return {
      startedAt: Number(p.trainSessionStartedAt),
      skillKey: p.trainSessionSkillKey,
      mode: p.trainSessionMode || p.trainMode || "dummy",
      skillStart: Number(p.trainSessionSkillStart) || 0,
      skillBest: Number(p.trainSessionSkillBest) || Number(p.trainSessionSkillStart) || 0
    };
  }
  return null;
}
function restoreSessionsFromPlayer() {
  const p = state.player;
  if (!p) return;
  if (p.location === "instance" && p.savedHuntSession) {
    state.huntSession = p.savedHuntSession;
  }
  if (p.activity === "training" && p.trainSkillKey) {
    state.trainSkillKey = p.trainSkillKey;
    state.trainMode = p.trainMode || "dummy";
    const sess = readPersistedTrainSession(p);
    if (sess) {
      if (sess.skillKey === p.trainSkillKey) {
        state.trainSession = sess;
        const nowVal = Number(skillProgressInfo(p, p.trainSkillKey).value) || 0;
        if (nowVal > state.trainSession.skillBest) {
          state.trainSession.skillBest = nowVal;
        }
      }
    }
  }
  if (p.savedInstanceKills != null) {
    state.instanceKills = Number(p.savedInstanceKills) || 0;
  }
}
function ensureTrainSession(skillKey, mode, { forceNew = false } = {}) {
  const p = state.player;
  if (!p || !skillKey) return null;
  if (!forceNew) {
    const existing = (state.trainSession && state.trainSession.skillKey === skillKey ? state.trainSession : null) || readPersistedTrainSession(p);
    if (existing && existing.skillKey === skillKey) {
      if (Date.now() - existing.startedAt >= TRAIN_SESSION_MAX_MS) {
        state.trainSession = existing;
        toast("Sess\xE3o de treino atingiu 12h \u2014 parando.");
        stopTraining();
        return null;
      }
      const nowVal = Number(skillProgressInfo(p, skillKey).value) || 0;
      state.trainSession = {
        startedAt: existing.startedAt,
        skillKey: existing.skillKey,
        mode: mode || existing.mode || "dummy",
        skillStart: Number(existing.skillStart) || nowVal,
        skillBest: Math.max(Number(existing.skillBest) || 0, nowVal)
      };
      embedSessionsOnPlayer();
      return state.trainSession;
    }
  }
  beginTrainSession(skillKey, mode);
  embedSessionsOnPlayer();
  return state.trainSession;
}
function writeIdleDraft() {
  if (!state.player || !state.characterId) return;
  try {
    embedSessionsOnPlayer();
    localStorage.setItem(
      IDLE_DRAFT_KEY,
      JSON.stringify({
        characterId: state.characterId,
        savedAt: Date.now(),
        player: state.player,
        instanceKills: state.instanceKills || 0,
        huntSession: state.huntSession,
        trainSession: state.trainSession
      })
    );
  } catch {
  }
}
function readIdleDraft(characterId) {
  try {
    const raw = localStorage.getItem(IDLE_DRAFT_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!d || Number(d.characterId) !== Number(characterId)) return null;
    if (!d.player || typeof d.player !== "object") return null;
    if (d.savedAt && Date.now() - d.savedAt > 48 * 36e5) return null;
    return d;
  } catch {
    return null;
  }
}
function pickFreshestPlayer(serverPlayer, draft) {
  if (!draft?.player) return serverPlayer;
  const a = serverPlayer || {};
  const b = draft.player;
  const score = (p) => Math.max(
    Number(p.exerciseTrainAt) || 0,
    Number(p.trainOfflineAt) || 0,
    Number(p.huntOfflineAt) || 0,
    Number(p.staminaUpdatedAt) || 0,
    Number(p.savedAt) || 0
  );
  const draftActive = b.activity === "training" || b.activity === "hunting" || b.location === "instance";
  let chosen = serverPlayer;
  if (draftActive) {
    if (score(b) + 500 >= score(a) || draft.savedAt >= (score(a) || 0)) {
      if (draft.savedAt >= Date.now() - 12e4 || score(b) >= score(a)) {
        chosen = b;
      }
    }
  }
  const base = chosen && typeof chosen === "object" ? { ...chosen } : { ...a };
  const sessA = a.savedTrainSession || (a.trainSessionStartedAt ? {
    startedAt: a.trainSessionStartedAt,
    skillKey: a.trainSessionSkillKey,
    mode: a.trainSessionMode,
    skillStart: a.trainSessionSkillStart,
    skillBest: a.trainSessionSkillBest
  } : null);
  const sessB = draft.trainSession || b.savedTrainSession || (b.trainSessionStartedAt ? {
    startedAt: b.trainSessionStartedAt,
    skillKey: b.trainSessionSkillKey,
    mode: b.trainSessionMode,
    skillStart: b.trainSessionSkillStart,
    skillBest: b.trainSessionSkillBest
  } : null);
  const skill = base.trainSkillKey || b.trainSkillKey || a.trainSkillKey;
  let bestSess = null;
  for (const s of [sessA, sessB]) {
    if (!s || !s.startedAt) continue;
    if (skill && s.skillKey && s.skillKey !== skill) continue;
    if (!bestSess || Number(s.startedAt) < Number(bestSess.startedAt) || Number(s.startedAt) === Number(bestSess.startedAt) && Number(s.skillBest) > Number(bestSess.skillBest)) {
      bestSess = s;
    }
  }
  if (bestSess && (base.activity === "training" || b.activity === "training")) {
    base.savedTrainSession = {
      startedAt: Number(bestSess.startedAt),
      skillKey: bestSess.skillKey || skill,
      mode: bestSess.mode || base.trainMode || "dummy",
      skillStart: Number(bestSess.skillStart) || 0,
      skillBest: Math.max(
        Number(bestSess.skillBest) || 0,
        Number(bestSess.skillStart) || 0
      )
    };
    base.trainSessionStartedAt = base.savedTrainSession.startedAt;
    base.trainSessionSkillStart = base.savedTrainSession.skillStart;
    base.trainSessionSkillBest = base.savedTrainSession.skillBest;
    base.trainSessionMode = base.savedTrainSession.mode;
    base.trainSessionSkillKey = base.savedTrainSession.skillKey;
  }
  return base;
}
function persist(immediate = false) {
  if (state.player) {
    if (state.player.location !== "instance") {
      syncStamina(state.player);
    }
    embedSessionsOnPlayer();
    writeIdleDraft();
  }
  const p = scheduleServerSave(state, { immediate });
  if (immediate && p) {
    p.then(() => {
      el.saveStatus.textContent = "Salvo \u2713";
    }).catch(() => {
      el.saveStatus.textContent = "Erro save \u2717";
    });
  } else {
    el.saveStatus.textContent = "Salvando\u2026";
  }
}
async function ensureServerOnline() {
  try {
    await health();
    el.serverStatus.textContent = "Servidor online";
    el.serverStatus.classList.add("ok");
    el.serverStatus.classList.remove("err");
    return true;
  } catch {
    showAuthError("Servidor offline. Rode: npm start \u2192 http://localhost:3000");
    el.serverStatus.textContent = "Servidor offline \u2014 npm start";
    el.serverStatus.classList.add("err");
    return false;
  }
}
function formatAuthError(err, fallback) {
  if (err.status === 409) return "Email/username j\xE1 existe. Use Entrar.";
  if (err.status === 401) return "Credenciais inv\xE1lidas.";
  let msg = err.message || fallback;
  if (err.details?.length) msg += " \u2014 " + err.details.join(", ");
  return msg;
}
function bindAuth() {
  document.querySelectorAll(".auth-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".auth-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      const mode = tab.dataset.auth;
      el.formLogin.classList.toggle("hidden", mode !== "login");
      el.formRegister.classList.toggle("hidden", mode !== "register");
      showAuthError(null);
    });
  });
  el.formLogin.addEventListener("submit", async (e) => {
    e.preventDefault();
    showAuthError(null);
    if (!await ensureServerOnline()) return;
    setLoading(true, "Entrando\u2026");
    try {
      const res = await login({
        login: $("login-user").value.trim(),
        password: $("login-pass").value
      });
      setToken(res.token);
      state.user = res.user;
      toast(`Ol\xE1, ${res.user.username}!`);
      await openCharacterList();
    } catch (err) {
      showAuthError(formatAuthError(err, "Falha no login"));
    } finally {
      setLoading(false);
    }
  });
  el.formRegister.addEventListener("submit", async (e) => {
    e.preventDefault();
    showAuthError(null);
    if (!await ensureServerOnline()) return;
    setLoading(true, "Criando conta\u2026");
    try {
      const res = await register({
        email: $("reg-email").value.trim(),
        username: $("reg-user").value.trim(),
        password: $("reg-pass").value
      });
      setToken(res.token);
      state.user = res.user;
      toast("Conta criada!");
      await openCharacterList();
    } catch (err) {
      showAuthError(formatAuthError(err, "Falha no registro"));
    } finally {
      setLoading(false);
    }
  });
}
async function trySession() {
  if (!getToken()) return false;
  try {
    const res = await me();
    state.user = res.user;
    return true;
  } catch {
    clearSession();
    return false;
  }
}
function logout() {
  minimizeTraining(false);
  pulseIdleProgress({ quiet: true, forceHuntOffline: document.hidden });
  writeIdleDraft();
  stopLoop();
  state.arena?.stop();
  flushSave(state).catch(() => {
  });
  clearSession();
  state.user = null;
  state.characterId = null;
  state.player = null;
  closeDrawer();
  showScreen("auth");
  toast("Desconectado");
}
function rebuildPartyFromAccount(leaderId = null) {
  const ids = state.characters.map((c) => c.id).slice(0, PARTY_MAX2);
  if (leaderId && ids.includes(Number(leaderId))) {
    const lid = Number(leaderId);
    state.partyIds = [lid, ...ids.filter((id) => id !== lid)];
  } else {
    state.partyIds = ids;
  }
}
function getCharById(id) {
  return state.characters.find((c) => c.id === Number(id));
}
async function openCharacterList({ clearActive = true } = {}) {
  stopLoop();
  try {
    state.arena?.stop();
  } catch {
  }
  state.player = null;
  state.enemy = null;
  state.characterId = null;
  if (clearActive) setActiveCharacterId(null);
  el.accountName.textContent = state.user?.username || "\u2014";
  showScreen("chars");
  await refreshCharList();
}
async function goToCharacterSelect() {
  setLoading(true, "Voltando aos bonecos\u2026");
  try {
    if (state.player && state.characterId) {
      try {
        pulseIdleProgress({ quiet: true });
        writeIdleDraft();
        await flushSave(state);
      } catch {
      }
    }
  } finally {
    setLoading(false);
  }
  await openCharacterList({ clearActive: true });
  toast("Seus bonecos");
}
async function refreshCharList() {
  setLoading(true, "Carregando bonecos\u2026");
  try {
    const res = await listCharacters();
    state.characters = res.characters || [];
    rebuildPartyFromAccount(state.characterId);
    if (el.charCount) el.charCount.textContent = `(${state.characters.length}/4)`;
    renderCharListOnly();
  } catch (err) {
    toast(err.message);
  } finally {
    setLoading(false);
  }
}
function classPortrait(classId) {
  return CLASSES[classId]?.portrait || "";
}
function renderCharListOnly() {
  const list = state.characters;
  el.charListEmpty.classList.toggle("hidden", list.length > 0);
  el.charList.innerHTML = list.map((c) => {
    const cls = CLASSES[c.classId] || { icon: "\u2754", name: c.classId };
    const src = classPortrait(c.classId);
    return `
        <div class="char-card">
          <img class="char-avatar" src="${src}" alt="${cls.name}" />
          <div>
            <div class="c-name">${c.name}</div>
            <div class="c-meta">${cls.name} \xB7 Nv.${c.level}</div>
          </div>
          <div class="c-actions">
            <button type="button" class="btn primary" data-play="${c.id}">Jogar</button>
            <button type="button" class="btn ghost danger" data-del="${c.id}">Apagar</button>
          </div>
        </div>`;
  }).join("");
  el.charList.querySelectorAll("[data-play]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      playCharacter(Number(btn.dataset.play));
    });
  });
  el.charList.querySelectorAll("[data-del]").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      e.stopPropagation();
      if (!confirm("Apagar personagem permanentemente?")) return;
      const id = Number(btn.dataset.del);
      await deleteCharacter(id);
      if (state.drawerCharId === id) closeDrawer();
      toast("Apagado");
      await refreshCharList();
    });
  });
}
function renderClassCards() {
  el.classCards.innerHTML = CLASS_LIST.map(
    (c) => `
    <button type="button" class="class-card" data-class="${c.id}">
      <img class="class-card-art" src="${c.portrait}" alt="${c.name}" />
      <div class="card-top">
        <h3>${c.name}</h3>
        <span class="role">${c.role}</span>
      </div>
      <p>${c.description}</p>
    </button>`
  ).join("");
  el.classCards.querySelectorAll(".class-card").forEach((btn) => {
    btn.addEventListener("click", () => selectClass(btn.dataset.class));
  });
}
function selectClass(classId) {
  state.selectedClass = classId;
  el.classCards.querySelectorAll(".class-card").forEach((btn) => {
    btn.classList.toggle("selected", btn.dataset.class === classId);
  });
  const cls = CLASSES[classId];
  const img = document.getElementById("preview-portrait");
  if (img && cls?.portrait) {
    img.src = cls.portrait;
    img.alt = cls.name;
  }
  el.previewLabel.innerHTML = `<b style="color:var(--text)">${cls.name}</b><br>Level 0 \xB7 set pr\xF3prio \xB7 stamina 12h`;
  updateCreateButton();
}
function updateCreateButton() {
  el.btnCreate.disabled = !(state.selectedClass && el.charName.value.trim().length >= 2);
}
function startPreviewLoop() {
}
async function createCharacterOnServer() {
  const name = el.charName.value.trim();
  if (!state.selectedClass || name.length < 2) return;
  setLoading(true, "Criando\u2026");
  try {
    const res = await createCharacter({ name, classId: state.selectedClass });
    toast(`${res.character.name} criado!`);
    el.charName.value = "";
    updateCreateButton();
    await refreshCharList();
    showScreen("chars");
    await openDrawer(res.character.id);
  } catch (err) {
    toast(formatAuthError(err, "Erro"));
  } finally {
    setLoading(false);
  }
}
async function openDrawer(charId) {
  const id = Number(charId);
  if (state.player && state.characterId === id && !el.game.classList.contains("hidden")) {
    syncStamina(state.player);
    state.drawerCharId = id;
    state.drawerDetail = state.player;
    renderDrawer();
    el.drawer.classList.remove("hidden");
    el.drawerBackdrop.classList.remove("hidden");
    el.drawer.setAttribute("aria-hidden", "false");
    return;
  }
  setLoading(true, "Carregando personagem\u2026");
  try {
    const res = await getCharacter(id);
    const ch = res.character;
    const player = migratePlayer(ch.state, ch.classId, ch.name);
    syncStamina(player);
    state.drawerCharId = ch.id;
    state.drawerDetail = player;
    renderDrawer();
    el.drawer.classList.remove("hidden");
    el.drawerBackdrop.classList.remove("hidden");
    el.drawer.setAttribute("aria-hidden", "false");
  } catch (err) {
    toast(err.message || "Falha ao abrir");
  } finally {
    setLoading(false);
  }
}
function closeSkillsDrawer() {
  el.skillsDrawer?.classList.add("hidden");
  el.skillsDrawer?.setAttribute("aria-hidden", "true");
  el.btnDrawerSkills?.classList.remove("active");
}
function openSkillsDrawer() {
  if (!state.drawerDetail) return;
  renderSkillsDrawer();
  el.skillsDrawer?.classList.remove("hidden");
  el.skillsDrawer?.setAttribute("aria-hidden", "false");
  el.btnDrawerSkills?.classList.add("active");
}
function toggleSkillsDrawer() {
  if (!el.skillsDrawer) return;
  if (el.skillsDrawer.classList.contains("hidden")) openSkillsDrawer();
  else closeSkillsDrawer();
}
function renderSkillsDrawer() {
  const p = state.drawerDetail;
  if (!p || !el.drawerSkills) return;
  const f = p.fighting || {};
  const stats = getFinalStats(p);
  const cap = capacityInfo(p);
  const xpB = getXpBonusBreakdown(p);
  const attrs = `
    <div class="skills-attrs">
      <div class="skill-row attr">
        <span>\u{1F4E6} CAP</span>
        <b>${cap.used} / ${cap.max}</b>
      </div>
      <div class="skill-row attr">
        <span>\u26A1 Speed</span>
        <b>${stats.speed ?? 0}</b>
      </div>
      <div class="skill-row attr">
        <span>\u2726 Crit chance</span>
        <b>${stats.critChance ?? 0}%</b>
      </div>
      <div class="skill-row attr">
        <span>\u{1F4A5} Crit damage</span>
        <b>${stats.critDamage ?? 0}%</b>
      </div>
      <div class="skill-row attr xp-bonus" title="Padr\xE3o 100%. Futuro: premium, events, etc. elevam este b\xF4nus. Sem stamina = bloqueia hunt, n\xE3o corta XP.">
        <span>\u2728 XP Bonus</span>
        <b>${xpB.totalPct}%</b>
      </div>
    </div>
    <div class="skills-sep"></div>`;
  const skills = FIGHTING_KEYS.map((k) => {
    const icon = FIGHTING_ICONS[k] || "\u2022";
    const val = Number(f[k] ?? (k === "magic" ? 0 : 10));
    return `
    <div class="skill-row">
      <span>${icon} ${FIGHTING_LABELS[k]}</span>
      <b>${val.toFixed(2)}</b>
    </div>`;
  }).join("");
  el.drawerSkills.innerHTML = attrs + skills;
}
function closeDrawer() {
  state.drawerCharId = null;
  state.drawerDetail = null;
  closeSkillsDrawer();
  el.drawer?.classList.add("hidden");
  el.drawerBackdrop?.classList.add("hidden");
  el.drawer?.setAttribute("aria-hidden", "true");
}
function renderBackpackInto(container, capEl, hintEl, p, isActive, opts = {}) {
  if (!container) return;
  const inv = p.inventory || [];
  const cap = capacityInfo(p);
  if (capEl) {
    capEl.textContent = `CAP ${cap.used} / ${cap.max} oz`;
    capEl.title = `Livre: ${cap.free} oz \xB7 +${cap.perLevel} oz/level`;
  }
  if (!inv.length) {
    container.innerHTML = `<div class="drawer-bp-empty">Vazio \xB7 loot de hunt aparece aqui</div>`;
    if (hintEl) {
      hintEl.textContent = isActive ? "Slots ilimitados \xB7 limite \xE9 a CAP (peso)." : "S\xF3 o personagem ativo gerencia o invent\xE1rio.";
    }
    return;
  }
  container.innerHTML = inv.map((item) => {
    const w = getItemWeight(item);
    const stackable = item.stackable || item.type === "creature_product";
    const cnt = stackable && item.count != null && item.count > 1 ? `x${item.count}` : item.count != null && item.count > 1 ? `x${item.count}` : "";
    const tip = formatItemTooltip(item, { weightOz: w });
    return `
      <button type="button" class="drawer-bp-cell ${stackable ? "stackable" : ""}" data-bp-uid="${item.uid}" title="${tip}" ${isActive ? "" : "disabled"}>
        <span>${item.icon || "\u{1F4E6}"}</span>
        <span class="w">${cnt || (stackable ? "x1" : w)}</span>
      </button>`;
  }).join("");
  if (isActive) {
    container.querySelectorAll("[data-bp-uid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const uid = btn.dataset.bpUid;
        const item = state.player?.inventory?.find((i) => i.uid === uid);
        if (!item || !state.player) return;
        let r;
        if (item.type === "consumable") r = useConsumable(state.player, uid);
        else r = equipItem(state.player, uid);
        toast(r.msg);
        if (r.ok) {
          if (state.drawerDetail && state.drawerCharId === state.characterId) {
            state.drawerDetail = state.player;
          }
          persist(true);
          if (opts.onChanged) opts.onChanged();
          else {
            renderDrawer();
            renderHubEquipment();
            renderAll();
          }
        }
      });
    });
  }
  if (hintEl) {
    hintEl.textContent = isActive ? "Clique no \xEDcone para equipar \xB7 no set para desequipar." : "S\xF3 o personagem ativo gerencia o invent\xE1rio.";
  }
}
function renderPaperDollInto(container, p, isActive, opts = {}) {
  if (!container) return;
  const eq = normalizeEquipment(p.equipment);
  container.innerHTML = PAPER_DOLL.map((row) => {
    return `<div class="doll-row">${row.map((slot) => {
      if (!slot) return `<div class="doll-spacer"></div>`;
      const item = eq[slot];
      if (item) {
        const dollTip = `${formatItemTooltip(item)}${isActive ? " \xB7 clique p/ desequipar" : ""}`;
        return `<button type="button" class="doll-slot filled" data-unequip="${slot}" title="${dollTip}">
            <div class="ds-label">${SLOT_NAMES[slot]}</div>
            <div class="ds-icon">${item.icon || SLOT_ICONS[slot]}</div>
            <div class="ds-name">${item.name}</div>
          </button>`;
      }
      return `<div class="doll-slot">
          <div class="ds-label">${SLOT_NAMES[slot]}</div>
          <div class="ds-icon">${SLOT_ICONS[slot]}</div>
          <div class="ds-name">Vazio</div>
        </div>`;
    }).join("")}</div>`;
  }).join("");
  if (isActive) {
    container.querySelectorAll("[data-unequip]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const slot = btn.dataset.unequip;
        const r = unequipSlot(state.player, slot);
        toast(r.msg);
        if (r.ok) {
          if (state.drawerDetail && state.drawerCharId === state.characterId) {
            state.drawerDetail = state.player;
          }
          persist(true);
          if (opts.onChanged) opts.onChanged();
          else {
            renderDrawer();
            renderHubEquipment();
            renderAll();
          }
        }
      });
    });
  }
}
function renderDrawerBackpack(p, isActive) {
  renderBackpackInto(el.drawerBackpack, el.drawerCap, el.drawerBpHint, p, isActive, {
    onChanged: () => {
      renderDrawer();
      renderHubEquipment();
      renderAll();
    }
  });
}
function renderHubEquipment() {
  const p = state.player;
  if (!p) return;
  const isActive = true;
  renderPaperDollInto(el.hubDoll, p, isActive, {
    onChanged: () => {
      renderHubEquipment();
      if (state.drawerDetail && state.drawerCharId === state.characterId) {
        state.drawerDetail = state.player;
        renderDrawer();
      }
      renderAll();
    }
  });
  renderBackpackInto(el.hubBackpack, el.hubCap, el.hubBpHint, p, isActive, {
    onChanged: () => {
      renderHubEquipment();
      if (state.drawerDetail && state.drawerCharId === state.characterId) {
        state.drawerDetail = state.player;
        renderDrawer();
      }
      renderAll();
    }
  });
}
function renderDrawer() {
  const p = state.drawerDetail;
  if (!p) return;
  const cls = CLASSES[p.classId];
  ensureStaminaFields(p);
  const inGame = !el.game.classList.contains("hidden");
  const isActive = state.characterId === state.drawerCharId;
  el.drawerName.textContent = p.name;
  el.drawerClass.textContent = cls.name;
  const dLevel = $("drawer-level");
  if (dLevel) {
    dLevel.textContent = `Nv. ${p.level} \xB7 ${Math.floor(p.xp)}/${xpToNext(p.level)} XP`;
  }
  const dPort = $("drawer-portrait");
  if (dPort && cls.portrait) {
    dPort.src = cls.portrait;
    dPort.alt = cls.name;
  }
  if (el.drawerStaminaLabel) {
    el.drawerStaminaLabel.textContent = `${formatStamina(p.stamina)} / ${formatStamina(p.staminaMax)}`;
  }
  if (el.drawerStaminaFill) {
    el.drawerStaminaFill.style.width = `${staminaPercent(p)}%`;
  }
  if (el.drawerXpBonus) el.drawerXpBonus.textContent = getXpBonusLabel(p);
  if (el.skillsDrawer && !el.skillsDrawer.classList.contains("hidden")) {
    renderSkillsDrawer();
  }
  renderPaperDollInto(el.drawerDoll, p, isActive && inGame, {
    onChanged: () => {
      renderDrawer();
      renderHubEquipment();
      renderAll();
    }
  });
  renderDrawerBackpack(p, isActive && inGame);
  if (el.drawerPlay) {
    if (inGame) {
      el.drawerPlay.textContent = isActive ? "Fechar" : "Jogar com este";
      el.drawerPlay.onclick = async () => {
        if (isActive) closeDrawer();
        else await switchToCharacter(state.drawerCharId);
      };
    } else {
      el.drawerPlay.textContent = "Jogar com este";
      el.drawerPlay.onclick = async () => {
        if (state.drawerCharId) await playCharacter(state.drawerCharId);
      };
    }
  }
  if (el.drawerParty) {
    el.drawerParty.classList.add("hidden");
  }
}
function pulseIdleProgress({ quiet = false, forceHuntOffline = false } = {}) {
  const p = state.player;
  if (!p) return { trainMsg: null, huntMsg: null, changed: false };
  ensureOfflineTrainFields(p);
  ensureExerciseTrainFields(p);
  ensureHuntOfflineFields(p);
  let trainMsg = null;
  let huntMsg = null;
  let changed = false;
  const training = p.activity === "training" && p.trainSkillKey;
  const hunting = p.location === "instance" || p.activity === "hunting";
  if (training && p.trainMode === "exercise" && p.trainExerciseUid) {
    const r = syncExerciseTraining(p);
    if (r.applied || r.exhausted) changed = true;
    if (!quiet) trainMsg = exerciseTrainToast(r);
    if (r.exhausted) {
      if (p.activity === "training") {
        state.trainSkillKey = null;
        state.trainMode = null;
      }
    } else {
      state.trainSkillKey = p.trainSkillKey;
      state.trainMode = "exercise";
      if (!state.trainSession || state.trainSession.skillKey !== p.trainSkillKey) {
        ensureTrainSession(p.trainSkillKey, "exercise", { forceNew: false });
      }
      if (r.applied) touchTrainSessionSkill(p, p.trainSkillKey);
    }
  } else if (training && p.trainMode !== "exercise") {
    if (!state.trainTickTimer || document.hidden || forceHuntOffline) {
      const r = syncOfflineTraining(p);
      if (r.applied) changed = true;
      if (!quiet) trainMsg = offlineTrainToast(r);
      if (r.applied && p.trainSkillKey) {
        if (!state.trainSession || state.trainSession.skillKey !== p.trainSkillKey) {
          ensureTrainSession(p.trainSkillKey, "dummy", { forceNew: false });
        }
        touchTrainSessionSkill(p, p.trainSkillKey);
      }
    }
    if (p.activity === "training" && p.trainSkillKey) {
      state.trainSkillKey = p.trainSkillKey;
      state.trainMode = p.trainMode || "dummy";
    }
  } else if (!training) {
    if (state.trainSkillKey && p.activity !== "training") {
      state.trainSkillKey = null;
      state.trainMode = null;
    }
  }
  if (hunting && p.currentHuntId) {
    if (document.hidden || forceHuntOffline) {
      const hr = syncOfflineHunting(p);
      if (hr.applied || hr.leftHunt) changed = true;
      if (hr.applied && state.huntSession) {
        state.huntSession.xp = (state.huntSession.xp || 0) + (hr.xp || 0);
        state.huntSession.rawXp = (state.huntSession.rawXp || 0) + (hr.rawXp || 0);
        state.huntSession.gold = (state.huntSession.gold || 0) + (hr.gold || 0);
        state.huntSession.lootValue = (state.huntSession.lootValue || 0) + (hr.lootGold || 0);
        state.huntSession.kills = (state.huntSession.kills || 0) + (hr.kills || 0);
      } else if (hr.applied && !state.huntSession && p.savedHuntSession) {
        state.huntSession = p.savedHuntSession;
        state.huntSession.xp = (state.huntSession.xp || 0) + (hr.xp || 0);
        state.huntSession.rawXp = (state.huntSession.rawXp || 0) + (hr.rawXp || 0);
        state.huntSession.gold = (state.huntSession.gold || 0) + (hr.gold || 0);
        state.huntSession.lootValue = (state.huntSession.lootValue || 0) + (hr.lootGold || 0);
        state.huntSession.kills = (state.huntSession.kills || 0) + (hr.kills || 0);
      }
      if (hr.applied) {
        state.instanceKills = (state.instanceKills || 0) + (hr.kills || 0);
        p.savedInstanceKills = state.instanceKills;
      }
      if (!quiet) huntMsg = offlineHuntToast(hr);
    } else if (!document.hidden && p.location === "instance") {
      markHuntOfflineClock(p);
    }
  } else if (!hunting) {
    syncStamina(p);
  }
  {
    const vr = syncVitalsRegen(p);
    if (vr.changed) changed = true;
  }
  clampVitals(p);
  return { trainMsg, huntMsg, changed };
}
function applyIdleOfflineProgress() {
  return pulseIdleProgress({ quiet: false, forceHuntOffline: true });
}
function resumeHuntIfNeeded() {
  const p = state.player;
  if (!p || p.location !== "instance" || !p.currentHuntId) return false;
  if (!getHunt(p.currentHuntId)) {
    p.location = "hub";
    p.currentHuntId = null;
    p.activity = "idle";
    return false;
  }
  setActivity(p, "hunting");
  p.autoBattle = true;
  p.battleSpeed = 1;
  p.lureId = normalizeLureId(p.lureId || DEFAULT_LURE_ID);
  state.enemy = null;
  state.enemies = [];
  state.sqmCooldown = {};
  state._lurePrimed = false;
  state.packCooldownUntil = 0;
  state.huntSpawnAt = 0;
  if (p.savedInstanceKills != null) {
    state.instanceKills = Number(p.savedInstanceKills) || 0;
  }
  if (p.savedHuntSession) {
    state.huntSession = p.savedHuntSession;
  } else if (!state.huntSession) {
    state.huntSession = newHuntSession();
  }
  state.logLines = state.logLines || [];
  cancelLeaveHunt();
  ensureCombatSetup(p);
  showInstance();
  renderLureBar();
  renderCombatSetup();
  renderDamageLogs();
  renderHuntAnalyzer();
  renderHero();
  markHuntOfflineClock(p);
  state.lastTick = performance.now();
  log(
    `Hunt idle retomada \xB7 ${getHunt(p.currentHuntId)?.name || p.currentHuntId} \xB7 Lure ${getLureLabel(p.lureId)} \xB7 Stam ${formatStamina(p.stamina)} \xB7 kills ${state.instanceKills || 0}`,
    "heal"
  );
  return true;
}
async function playCharacter(id) {
  setLoading(true, "Entrando em Ashoria\u2026");
  try {
    if (!state.characters.length) {
      const resList = await listCharacters();
      state.characters = resList.characters || [];
    }
    rebuildPartyFromAccount(id);
    const numId = Number(id);
    const res = await getCharacter(numId);
    const ch = res.character;
    state.characterId = ch.id;
    setActiveCharacterId(ch.id);
    const draft = readIdleDraft(ch.id);
    const rawState = pickFreshestPlayer(ch.state, draft);
    state.player = migratePlayer(rawState, ch.classId, ch.name);
    if (draft?.player) {
      if (draft.huntSession) state.player.savedHuntSession = draft.huntSession;
      if (draft.trainSession) state.player.savedTrainSession = draft.trainSession;
      if (draft.instanceKills != null) state.player.savedInstanceKills = draft.instanceKills;
    }
    {
      const serverGold = Math.max(
        Number(ch.gold) || 0,
        Number(ch.state?.gold) || 0
      );
      if (serverGold > (Number(state.player.gold) || 0)) {
        state.player.gold = serverGold;
      }
    }
    if (state.player.hp == null) fullHeal(state.player);
    restoreSessionsFromPlayer();
    const { trainMsg, huntMsg } = applyIdleOfflineProgress();
    state.enemy = null;
    state.enemies = [];
    state.logLines = [];
    if (state.player.location !== "instance") {
      state.huntSession = null;
      state.instanceKills = 0;
    }
    closeDrawer();
    enterGame();
    const resumedHunt = resumeHuntIfNeeded();
    renderAll();
    let resumedTrain = false;
    if (state.player.activity === "training" && state.player.trainSkillKey && state.player.location !== "instance") {
      resumedTrain = resumeTrainingUi({ silent: true });
      if (!resumedTrain && state.player.trainMode === "exercise") {
        toast("Varinha de treino n\xE3o encontrada \u2014 escolha de novo em Treinar.");
      }
    }
    persist(true);
    if (huntMsg) toast(huntMsg);
    if (trainMsg) toast(trainMsg);
    if (!huntMsg && !trainMsg) {
      toast(
        state.partyIds.length > 1 ? `${state.player.name} ativo \xB7 party ${state.partyIds.length}/4 (troque pelos \xEDcones)` : resumedHunt ? `${state.player.name} \xB7 hunt idle ativa` : resumedTrain ? `${state.player.name} \xB7 treino retomado` : `${state.player.name} chegou em Ashoria`
      );
    }
    if (resumedTrain && state.player.activity === "training") {
      if (state.player.trainMode === "exercise") {
        const it = findExerciseItem(state.player, state.player.trainExerciseUid);
        toast(
          `Exercise: ${it?.name || "varinha"} \xB7 ${it ? Math.floor(it.charges) : 0} cargas \xB7 ${FIGHTING_LABELS[state.player.trainSkillKey] || ""}`
        );
      } else {
        toast(
          `Dummy: ${FIGHTING_LABELS[state.player.trainSkillKey] || state.player.trainSkillKey} \xB7 cota ${formatOfflineTrainLeft(state.player)}`
        );
      }
    }
  } catch (err) {
    toast(err.message);
  } finally {
    setLoading(false);
  }
}
async function switchToCharacter(id) {
  const numId = Number(id);
  if (!numId || numId === state.characterId) {
    await openDrawer(numId || state.characterId);
    return;
  }
  if (state.player?.location === "instance") {
    toast("Saia da hunt antes de trocar de boneco");
    return;
  }
  minimizeTraining(false);
  pulseIdleProgress({ quiet: true });
  writeIdleDraft();
  setLoading(true, "Trocando de boneco\u2026");
  try {
    if (state.player && state.characterId) {
      try {
        await flushSave(state);
      } catch {
      }
    }
    rebuildPartyFromAccount(numId);
    const res = await getCharacter(numId);
    const ch = res.character;
    state.characterId = ch.id;
    setActiveCharacterId(ch.id);
    const draft = readIdleDraft(ch.id);
    const rawState = pickFreshestPlayer(ch.state, draft);
    state.player = migratePlayer(rawState, ch.classId, ch.name);
    if (draft?.player) {
      if (draft.huntSession) state.player.savedHuntSession = draft.huntSession;
      if (draft.trainSession) state.player.savedTrainSession = draft.trainSession;
      if (draft.instanceKills != null) {
        state.player.savedInstanceKills = draft.instanceKills;
      }
    }
    {
      const serverGold = Math.max(Number(ch.gold) || 0, Number(ch.state?.gold) || 0);
      if (serverGold > (Number(state.player.gold) || 0)) {
        state.player.gold = serverGold;
      }
    }
    if (state.player.hp == null) fullHeal(state.player);
    restoreSessionsFromPlayer();
    const { trainMsg, huntMsg } = applyIdleOfflineProgress();
    state.enemy = null;
    state.enemies = [];
    if (state.player.location !== "instance") {
      state.huntSession = null;
      state.instanceKills = 0;
    }
    const meta = state.characters.find((c) => c.id === numId);
    if (meta) {
      meta.level = state.player.level;
      meta.gold = state.player.gold;
    }
    closeDrawer();
    if (state.player.location === "instance" && state.player.currentHuntId) {
      resumeHuntIfNeeded();
    } else if (hasActiveTraining(state.player)) {
    } else {
      showHub();
    }
    renderAll();
    if (hasActiveTraining(state.player)) {
      resumeTrainingUi({ silent: true });
    }
    renderGamePartyBar();
    persist(true);
    if (huntMsg) toast(huntMsg);
    if (trainMsg) toast(trainMsg);
    toast(`Agora jogando: ${state.player.name}`);
  } catch (err) {
    toast(err.message || "Falha ao trocar");
  } finally {
    setLoading(false);
  }
}
function enterGame() {
  showScreen("game");
  if (!state.arena) state.arena = new BattleArena(el.battleCanvas);
  state.arena.start();
  if (state.player?.location === "instance" && state.player.currentHuntId) {
  } else {
    showHub();
  }
  renderAll();
  renderGamePartyBar();
  startLoop();
}
function renderGamePartyBar() {
  if (!el.partyBar) return;
  rebuildPartyFromAccount(state.characterId);
  const cells = [];
  for (let i = 0; i < PARTY_MAX2; i++) {
    const id = state.partyIds[i];
    const c = id ? getCharById(id) : null;
    if (c) {
      const cls = CLASSES[c.classId] || { icon: "\u2754" };
      const active = c.id === state.characterId;
      const src = classPortrait(c.classId);
      cells.push(
        `<button type="button" class="party-mini ${active ? "leader" : ""}" data-switch="${c.id}" title="${c.name} \xB7 Nv.${c.level}${active ? " (ativo \xB7 clique p/ set)" : " (clique p/ trocar)"}">
          <img src="${src}" alt="${cls.name}" />
        </button>`
      );
    } else {
      cells.push(`<div class="party-mini empty">\xB7</div>`);
    }
  }
  el.partyBar.innerHTML = cells.join("");
  el.partyBar.querySelectorAll("[data-switch]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.switch);
      if (id === state.characterId) {
        openDrawer(id);
      } else {
        switchToCharacter(id);
      }
    });
  });
}
function showHub() {
  el.hubView.classList.remove("hidden");
  el.instanceView.classList.add("hidden");
  el.huntAnalyzer?.classList.add("hidden");
  hideTrainView();
  el.gameBody?.classList.remove("game-body-hunting");
  el.locBadge.textContent = "\u{1F3D9}\uFE0F Ashoria";
  cancelLeaveHunt();
  if (state.player) {
    if (state.player.location === "instance" || state.player.activity === "hunting") {
    } else if (state.player.activity === "training" && state.player.trainSkillKey) {
      setActivity(state.player, "training");
    } else {
      setActivity(state.player, "idle");
    }
  }
  renderHubPanel(state.hubPanel || "hunts");
  renderSidePanels();
}
function formatHuntMeta() {
  const p = state.player;
  if (!p) return "";
  const pack = (state.enemies || []).filter((e) => e && e.hp > 0).length;
  const lureMax = lureTargetCount(p.lureId);
  const base = `Box ${pack}/${lureMax} \xB7 kills ${state.instanceKills || 0} \xB7 stamina ${formatStamina(p.stamina)}`;
  const cd = getHuntSpawnCooldownSec(p);
  const speed = getFinalStats(p).speed ?? 0;
  return `${base} \xB7 respawn ${cd}s \xB7 Spd ${speed} \xB7 Lure ${getLureLabel(p.lureId)}`;
}
function updateHuntSpawnOverlay() {
  const ov = el.huntSpawnOverlay;
  if (!ov) return;
  const p = state.player;
  const now = Date.now();
  const pack = (state.enemies || []).filter((e) => e && e.hp > 0).length;
  const nextAt = state.packCooldownUntil || 0;
  const waiting = p?.location === "instance" && pack === 0 && state._lurePrimed && nextAt > now;
  if (!waiting) {
    ov.classList.add("hidden");
    return;
  }
  const leftMs = Math.max(0, nextAt - now);
  const leftSec = leftMs / 1e3;
  const totalSec = getHuntSpawnCooldownSec(p);
  const speed = getFinalStats(p).speed ?? 0;
  const reduce = Math.min(
    HUNT_SPAWN_MAX_REDUCE_SEC,
    Math.floor(speed / HUNT_SPAWN_SPEED_PER_SEC)
  );
  const progress = totalSec > 0 ? Math.min(1, 1 - leftSec / totalSec) : 1;
  const circ = 2 * Math.PI * 34;
  ov.classList.remove("hidden");
  if (el.huntSpawnCount) {
    el.huntSpawnCount.textContent = leftSec >= 10 ? String(Math.ceil(leftSec)) : leftSec.toFixed(1);
  }
  if (el.huntSpawnDetail) {
    el.huntSpawnDetail.textContent = `Pr\xF3xima wave \xB7 Lure ${getLureLabel(p.lureId)} \xB7 ${totalSec}s (Spd \u2212${reduce}s)`;
  }
  if (el.huntSpawnArc) {
    el.huntSpawnArc.style.strokeDasharray = String(circ);
    el.huntSpawnArc.style.strokeDashoffset = String(circ * (1 - progress));
    el.huntSpawnArc.style.stroke = progress > 0.75 ? "#5dce7a" : progress > 0.4 ? "#6a9cff" : "#8aa0c0";
  }
}
function showInstance() {
  el.hubView.classList.add("hidden");
  el.instanceView.classList.remove("hidden");
  el.huntAnalyzer?.classList.remove("hidden");
  el.gameBody?.classList.add("game-body-hunting");
  const hunt = getHunt(state.player.currentHuntId);
  el.huntName.textContent = `${hunt?.icon || "\u{1F5FA}\uFE0F"} ${hunt?.name || "Hunt"}`;
  el.huntMeta.textContent = formatHuntMeta();
  el.locBadge.textContent = `\u2694\uFE0F ${hunt?.name || "Hunt"}`;
  resizeBattleCanvas();
  syncArena();
  renderHuntAnalyzer();
}
function newHuntSession() {
  return {
    startedAt: Date.now(),
    /** XP com todos os bônus (stamina, futuros premium…) */
    xp: 0,
    /** XP raw sem bônus de conta (só monstro × hunt) */
    rawXp: 0,
    gold: 0,
    lootValue: 0,
    spent: 0,
    kills: 0,
    /** kills por tipo: { [monsterId]: { id, name, icon, count } } */
    monsters: {},
    dealt: [],
    // { dmg, source, element, crit }
    taken: []
  };
}
var MAX_DMG_LOG = 80;
function pushDamageEvents(events) {
  if (!state.huntSession || !events?.length) return;
  for (const ev of events) {
    const entry = {
      dmg: ev.dmg,
      source: ev.source,
      element: ev.element || "physical",
      crit: !!ev.crit,
      t: Date.now()
    };
    if (ev.side === "taken") {
      state.huntSession.taken.unshift(entry);
      if (state.huntSession.taken.length > MAX_DMG_LOG) {
        state.huntSession.taken.length = MAX_DMG_LOG;
      }
    } else if (ev.side === "dealt") {
      state.huntSession.dealt.unshift(entry);
      if (state.huntSession.dealt.length > MAX_DMG_LOG) {
        state.huntSession.dealt.length = MAX_DMG_LOG;
      }
    }
  }
  renderDamageLogs();
}
function renderDamageLogs() {
  const s = state.huntSession;
  const dealtEl = $("damage-dealt-log");
  const takenEl = $("damage-taken-log");
  if (!dealtEl || !takenEl) return;
  const fmt = (list, side) => {
    if (!list?.length) {
      return `<div class="hint-sm">${side === "dealt" ? "Nenhum dano causado ainda." : "Nenhum dano recebido ainda."}</div>`;
    }
    return list.slice(0, 40).map((e) => {
      const col = elementColor(e.element);
      const critCls = e.crit ? "crit" : "";
      return `<div class="dline ${side} ${critCls}">
          <span class="amt">${e.crit ? "\u2726" : ""}${e.dmg}</span>
          <span class="src">${e.source}${e.crit ? " (cr\xEDtico)" : ""}</span>
          <span class="el" style="color:${col};border-color:${col}55">${elementIcon(e.element)} ${elementLabel(e.element)}</span>
        </div>`;
    }).join("");
  };
  dealtEl.innerHTML = fmt(s?.dealt, "dealt");
  takenEl.innerHTML = fmt(s?.taken, "taken");
}
function setCombatLogTab(tab) {
  state.combatLogTab = tab === "log" ? "dealt" : tab;
  document.querySelectorAll(".combat-tab").forEach((b) => {
    b.classList.toggle("active", b.dataset.clog === state.combatLogTab);
  });
  $("damage-dealt-log")?.classList.toggle("hidden", state.combatLogTab !== "dealt");
  $("damage-taken-log")?.classList.toggle("hidden", state.combatLogTab !== "taken");
}
function ensureCombatSetup(player) {
  if (!player) return;
  player.combatSetup = normalizeCombatSetup(player.combatSetup);
}
var pickerCtx = null;
function getPickerCurrentValue() {
  const p = state.player;
  if (!p || !pickerCtx) return "";
  const { kind, index } = pickerCtx;
  if (kind === "heal") return p.combatSetup.heal[index] || "";
  if (kind === "mana") return p.combatSetup.mana || "";
  if (kind === "arrow") return p.combatSetup.arrow || "";
  return p.combatSetup.attack[index] || "";
}
function getPickerPct() {
  const p = state.player;
  if (!p || !pickerCtx) return 70;
  ensureCombatSetup(p);
  if (pickerCtx.kind === "heal") return p.combatSetup.healPct[pickerCtx.index] ?? 70;
  if (pickerCtx.kind === "mana") return p.combatSetup.manaPct ?? 35;
  return 70;
}
function getPickerAttackWhen() {
  const p = state.player;
  if (!p || !pickerCtx || pickerCtx.kind !== "attack") return "1+";
  ensureCombatSetup(p);
  if (!Array.isArray(p.combatSetup.attackWhen)) {
    p.combatSetup.attackWhen = ["1+", "1+", "1+", "1+"];
  }
  return normalizeAttackWhen(p.combatSetup.attackWhen[pickerCtx.index]);
}
function updatePickerPctUi() {
  if (!el.slotPickerPct || !pickerCtx) return;
  if (pickerCtx.kind === "attack") {
    el.slotPickerPct.textContent = getPickerAttackWhen();
    return;
  }
  const pct = getPickerPct();
  el.slotPickerPct.textContent = `${pct}%`;
}
function applyPickerPct(delta) {
  const p = state.player;
  if (!p || !pickerCtx) return;
  ensureCombatSetup(p);
  if (pickerCtx.kind === "heal") {
    const i = pickerCtx.index;
    p.combatSetup.healPct[i] = clampPct((p.combatSetup.healPct[i] ?? 70) + delta);
  } else if (pickerCtx.kind === "mana") {
    p.combatSetup.manaPct = clampPct((p.combatSetup.manaPct ?? 35) + delta);
  } else if (pickerCtx.kind === "attack") {
    const i = pickerCtx.index;
    if (!Array.isArray(p.combatSetup.attackWhen)) {
      p.combatSetup.attackWhen = ["1+", "1+", "1+", "1+"];
    }
    p.combatSetup.attackWhen[i] = cycleAttackWhen(
      p.combatSetup.attackWhen[i],
      delta
    );
  } else {
    return;
  }
  updatePickerPctUi();
  persist(true);
  renderCombatSetup();
}
function openSlotPicker(kind, index) {
  const p = state.player;
  if (!p || !el.slotPicker) return;
  ensureCombatSetup(p);
  pickerCtx = { kind, index };
  const opts = kind === "heal" ? healOptions(p) : kind === "mana" ? manaOptions(p) : kind === "arrow" ? arrowOptions(p) : attackOptions(p);
  el.slotPickerTitle.textContent = kind === "heal" ? `Cura \xB7 slot ${index + 1}` : kind === "mana" ? "Mana \xB7 slot 5" : kind === "arrow" ? "Flecha \xB7 muni\xE7\xE3o infinita" : `Ataque \xB7 slot ${index + 6}`;
  const current = getPickerCurrentValue();
  el.slotPickerList.innerHTML = opts.map((o) => {
    const locked = !!o.locked;
    const active = !locked && o.value === current;
    const lockBadge = locked ? `<span class="lock-badge">\u{1F512} ${o.unlockLevel != null ? `Lv.${o.unlockLevel}` : ""}</span>` : "";
    return `
    <button type="button" class="slot-pick-item ${active ? "active" : ""} ${locked ? "locked" : ""}"
      data-val="${o.value}" data-locked="${locked ? "1" : "0"}"
      ${locked ? "disabled" : ""} title="${locked ? `Requer Lv.${o.unlockLevel ?? "?"}` : o.label}">
      <span class="ico">${o.icon || "\u2795"}</span>
      <span class="pick-body">
        <div class="t">${o.label}${lockBadge}</div>
        <div class="s">${o.sub || ""}</div>
      </span>
    </button>`;
  }).join("");
  el.slotPickerList.querySelectorAll("[data-val]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.locked === "1" || btn.disabled) return;
      const v = btn.dataset.val || null;
      if (kind === "heal") p.combatSetup.heal[index] = v || null;
      else if (kind === "mana") p.combatSetup.mana = v || null;
      else if (kind === "arrow") p.combatSetup.arrow = v || null;
      else p.combatSetup.attack[index] = v || null;
      persist(true);
      el.slotPickerList.querySelectorAll(".slot-pick-item").forEach((b) => {
        b.classList.toggle("active", b.dataset.val === (v || "") && b.dataset.locked !== "1");
      });
      renderCombatSetup();
      if (kind === "arrow") closeSlotPicker();
    });
  });
  const needsPct = kind === "heal" || kind === "mana" || kind === "attack";
  if (el.slotPickerThresh) {
    el.slotPickerThresh.classList.toggle("hidden", !needsPct);
    el.slotPickerThresh.classList.toggle("mana-mode", kind === "mana");
    el.slotPickerThresh.classList.toggle("attack-mode", kind === "attack");
  }
  if (el.slotPickerThreshLab) {
    el.slotPickerThreshLab.textContent = kind === "mana" ? "Usar se Mana \u2264" : kind === "attack" ? "Usar se monstros" : "Usar se HP \u2264";
  }
  updatePickerPctUi();
  el.slotPicker.classList.remove("hidden");
}
function closeSlotPicker() {
  el.slotPicker?.classList.add("hidden");
  pickerCtx = null;
}
el.slotPicker?.addEventListener("click", (e) => {
  if (e.target === el.slotPicker) closeSlotPicker();
});
el.slotPickerMinus?.addEventListener("click", () => applyPickerPct(-5));
el.slotPickerPlus?.addEventListener("click", () => applyPickerPct(5));
function cdOverlay(value, player) {
  const parsed = parseSlot(value);
  if (!parsed) return "";
  if (parsed.kind === "spell") {
    const cd = player.spellCds?.[parsed.id] || 0;
    return cd > 0 ? `<span class="hot-cd">${cd}</span>` : "";
  }
  if (parsed.kind === "pot") {
    const until = Number(player.potionCdUntil) || 0;
    const left = Math.max(0, until - Date.now());
    if (left <= 0) return "";
    const sec = Math.ceil(left / 1e3);
    return `<span class="hot-cd">${sec}</span>`;
  }
  return "";
}
function refreshHotbarCds() {
  const p = state.player;
  if (!p?.combatSetup || p.location !== "instance") return;
  ensureCombatSetup(p);
  const setup = p.combatSetup;
  const bar = el.combatHotbar;
  if (!bar) return;
  bar.querySelectorAll(".hot-square[data-pick-heal]").forEach((sq) => {
    const i = Number(sq.dataset.pickHeal);
    sq.querySelector(".hot-cd")?.remove();
    const html = cdOverlay(setup.heal[i], p);
    if (html) sq.insertAdjacentHTML("beforeend", html);
  });
  const manaSq = bar.querySelector(".hot-square[data-pick-mana]");
  if (manaSq) {
    manaSq.querySelector(".hot-cd")?.remove();
    const html = cdOverlay(setup.mana, p);
    if (html) manaSq.insertAdjacentHTML("beforeend", html);
  }
  bar.querySelectorAll(".hot-square[data-pick-atk]").forEach((sq) => {
    const i = Number(sq.dataset.pickAtk);
    sq.querySelector(".hot-cd")?.remove();
    const html = cdOverlay(setup.attack[i], p);
    if (html) sq.insertAdjacentHTML("beforeend", html);
  });
}
function makeHotSlot({ prio, kind, index, val, pct, p, costLabel }) {
  const disp = slotDisplay(val);
  const filled = val ? "filled" : "empty";
  const kindClass = kind === "heal" ? "heal-slot" : kind === "mana" ? "mana-slot" : kind === "arrow" ? "arrow-slot" : "atk-slot";
  const wrap = document.createElement("div");
  wrap.className = "hot-slot";
  const pctHtml = kind === "heal" ? `<span class="hot-pct-ro" title="Usar se seu HP \u2264 ${pct}%">${pct}%</span>` : kind === "mana" ? `<span class="hot-pct-ro mana" title="Usar se Mana \u2264 ${pct}%">${pct}%</span>` : kind === "attack" ? `<span class="hot-pct-ro attack" title="Usar se monstros: ${pct}">${pct}</span>` : kind === "arrow" ? `<span class="hot-pct-ro arrow">${costLabel || "\u221E"}</span>` : `<span class="hot-pct-ro blank">\xB7</span>`;
  const pickAttr = kind === "heal" ? `data-pick-heal="${index}"` : kind === "mana" ? `data-pick-mana` : kind === "arrow" ? `data-pick-arrow` : `data-pick-atk="${index}"`;
  const title = kind === "arrow" ? disp.label ? `${disp.label} \xB7 ${costLabel || "\u221E"} \xB7 muni\xE7\xE3o infinita` : "Escolher flecha" : kind === "attack" && disp.label ? `${disp.label} \xB7 monstros ${pct}` : disp.label || "Escolher";
  wrap.innerHTML = `
    <button type="button" class="hot-square ${filled} ${kindClass}" ${pickAttr} title="${title}">
      <span class="hot-prio">${prio}</span>
      <span class="hot-ico">${disp.icon}</span>
      ${cdOverlay(val, p)}
    </button>
    ${pctHtml}`;
  return wrap;
}
function renderCombatSetup() {
  const p = state.player;
  const bar = el.combatHotbar;
  if (!p || !bar) return;
  ensureCombatSetup(p);
  const setup = p.combatSetup;
  bar.innerHTML = "";
  for (let i = 0; i < 4; i++) {
    bar.appendChild(
      makeHotSlot({
        prio: i + 1,
        kind: "heal",
        index: i,
        val: setup.heal[i],
        pct: setup.healPct[i] ?? 70,
        p
      })
    );
  }
  const sep1 = document.createElement("div");
  sep1.className = "hot-sep";
  bar.appendChild(sep1);
  bar.appendChild(
    makeHotSlot({
      prio: 5,
      kind: "mana",
      index: 0,
      val: setup.mana,
      pct: setup.manaPct ?? 35,
      p
    })
  );
  const sep2 = document.createElement("div");
  sep2.className = "hot-sep";
  bar.appendChild(sep2);
  if (!Array.isArray(setup.attackWhen)) {
    setup.attackWhen = ["1+", "1+", "1+", "1+"];
  }
  for (let i = 0; i < 4; i++) {
    bar.appendChild(
      makeHotSlot({
        prio: i + 6,
        kind: "attack",
        index: i,
        val: setup.attack[i],
        pct: normalizeAttackWhen(setup.attackWhen[i]),
        p
      })
    );
  }
  if (p.classId === "paladin") {
    const sep3 = document.createElement("div");
    sep3.className = "hot-sep";
    bar.appendChild(sep3);
    const arrow = getSelectedArrow(p);
    const costLabel = !arrow ? "\xB7" : arrow.cost > 0 ? `${arrow.cost}\u{1FA99}` : "gr\xE1tis";
    bar.appendChild(
      makeHotSlot({
        prio: "\u{1F3F9}",
        kind: "arrow",
        index: 0,
        val: setup.arrow,
        pct: null,
        p,
        costLabel
      })
    );
  }
  bar.querySelectorAll("[data-pick-heal]").forEach((btn) => {
    btn.addEventListener("click", () => openSlotPicker("heal", Number(btn.dataset.pickHeal)));
  });
  bar.querySelector("[data-pick-mana]")?.addEventListener("click", () => openSlotPicker("mana", 0));
  bar.querySelectorAll("[data-pick-atk]").forEach((btn) => {
    btn.addEventListener("click", () => openSlotPicker("attack", Number(btn.dataset.pickAtk)));
  });
  bar.querySelector("[data-pick-arrow]")?.addEventListener("click", () => openSlotPicker("arrow", 0));
}
function formatDuration(ms) {
  const s = Math.max(0, Math.floor(ms / 1e3));
  const h = Math.floor(s / 3600);
  const m = Math.floor(s % 3600 / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}
function perHour(value, ms) {
  if (ms < 1e3) return 0;
  return Math.round(value / ms * 36e5);
}
function formatTimeToLevel(ms) {
  if (!Number.isFinite(ms) || ms < 0) return "\u2014";
  if (ms < 1e3) return "1s";
  const totalSec = Math.ceil(ms / 1e3);
  if (totalSec < 60) return `${totalSec}s`;
  const totalMin = Math.ceil(totalSec / 60);
  if (totalMin < 80) return `${totalMin}m`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}
function estimateTimeToLevel(player, sessionXp, sessionMs) {
  if (!player) {
    return { left: 0, pct: 0, etaMs: null, xph: 0, label: "\u2014" };
  }
  const need = Math.max(0, xpToNext(player.level));
  const have = Math.max(0, Number(player.xp) || 0);
  const left = Math.max(0, need - have);
  const pct = need > 0 ? Math.min(100, have / need * 100) : 0;
  const xph = perHour(sessionXp, sessionMs);
  if (sessionMs < 15e3 || sessionXp <= 0 || xph <= 0) {
    return { left, pct, etaMs: null, xph, label: "calculando\u2026" };
  }
  if (left <= 0) {
    return { left: 0, pct: 100, etaMs: 0, xph, label: "level up!" };
  }
  const xpPerMs = sessionXp / sessionMs;
  const etaMs = left / xpPerMs;
  if (etaMs > 999 * 864e5) {
    return { left, pct, etaMs, xph, label: "> 999d" };
  }
  return { left, pct, etaMs, xph, label: formatTimeToLevel(etaMs) };
}
function renderHuntAnalyzer() {
  const s = state.huntSession;
  if (!s || !el.anTime) return;
  const ms = Date.now() - s.startedAt;
  const p = state.player;
  const lootTotal = (s.gold || 0) + (s.lootValue || 0);
  const supplies = s.spent || 0;
  const balance = lootTotal - supplies;
  const balanceH = perHour(balance, ms);
  const rawXp = s.rawXp || 0;
  const xp = s.xp || 0;
  const rawXpH = perHour(rawXp, ms);
  const xpH = perHour(xp, ms);
  el.anTime.textContent = formatDuration(ms);
  const xpB = p ? getXpBonusBreakdown(p) : null;
  if (el.anRawXp) {
    el.anRawXp.textContent = `${formatTibiaNum(rawXp)} (${formatTibiaNum(rawXpH)}/h)`;
    el.anRawXp.title = `Raw (base monstro): ${Math.floor(rawXp).toLocaleString("pt-BR")} \xB7 ${Math.floor(rawXpH).toLocaleString("pt-BR")}/h`;
  }
  if (el.anXp) {
    const bonusNote = xpB && xpB.total !== 1 ? ` \xB7 b\xF4nus conta ${xpB.totalPct}%` : "";
    el.anXp.textContent = `${formatTibiaNum(xp)} (${formatTibiaNum(xpH)}/h)`;
    el.anXp.title = `XP ganho (Raw \xD7 conta ${xpB ? xpB.totalPct : 100}%)${bonusNote}. ${Math.floor(xp).toLocaleString("pt-BR")} \xB7 ${Math.floor(xpH).toLocaleString("pt-BR")}/h`;
  }
  if (el.anKills) el.anKills.textContent = formatTibiaNum(s.kills || 0);
  if (el.anMonsters) {
    const map = s.monsters || {};
    const list = Object.values(map).sort((a, b) => (b.count || 0) - (a.count || 0));
    if (!list.length) {
      el.anMonsters.innerHTML = `<div class="hint-sm">Nenhum kill ainda</div>`;
    } else {
      el.anMonsters.innerHTML = list.map(
        (m) => `
        <div class="analyzer-mob-row">
          <span class="mob-name">${m.icon || "\u{1F480}"} ${m.name}</span>
          <b class="mob-n">${m.count}x</b>
        </div>`
      ).join("");
    }
  }
  if (el.anLootTotal) {
    el.anLootTotal.textContent = formatTibiaNum(lootTotal);
    el.anLootTotal.title = `Ouro + loot NPC: ${Math.floor(lootTotal).toLocaleString("pt-BR")}`;
  }
  if (el.anSpent) {
    el.anSpent.textContent = formatTibiaNum(supplies);
    el.anSpent.title = `Supplies: ${Math.floor(supplies).toLocaleString("pt-BR")}`;
  }
  if (el.anBalance) {
    const sign = balance >= 0 ? "+" : "";
    const hSign = balanceH >= 0 ? "+" : "";
    el.anBalance.textContent = `${sign}${formatTibiaNum(balance)} (${hSign}${formatTibiaNum(balanceH)}/h)`;
    el.anBalance.className = balance >= 0 ? "profit-pos" : "profit-neg";
    el.anBalance.title = `Balance ${Math.floor(balance).toLocaleString("pt-BR")} \xB7 ${Math.floor(balanceH).toLocaleString("pt-BR")}/h`;
  }
  const ttl = estimateTimeToLevel(p, s.xp, ms);
  if (el.anTtl) {
    el.anTtl.textContent = ttl.label;
    el.anTtl.className = ttl.etaMs == null ? "ttl muted" : ttl.etaMs === 0 ? "ttl good" : ttl.etaMs < 80 * 6e4 ? "ttl good" : "ttl";
    el.anTtl.title = ttl.xph > 0 && ttl.left > 0 ? `~${formatTibiaNum(ttl.xph)} XP/h \xB7 faltam ${formatTibiaNum(Math.ceil(ttl.left))} XP` : "Baseado no XP/hora desta hunt";
  }
  if (el.anXpFill) {
    el.anXpFill.style.width = `${Math.max(0, Math.min(100, ttl.pct))}%`;
  }
}
function cancelLeaveHunt() {
  if (state.leaveCountdown) {
    clearInterval(state.leaveCountdown);
    state.leaveCountdown = null;
  }
  state.leavingHunt = false;
  if (el.btnLeaveHunt) {
    el.btnLeaveHunt.disabled = false;
    el.btnLeaveHunt.textContent = "\u2B05 Sair da hunt";
  }
}
function requestLeaveHunt() {
  if (state.leavingHunt) return;
  state.leavingHunt = true;
  let left = 5;
  el.btnLeaveHunt.disabled = true;
  el.btnLeaveHunt.textContent = `Saindo em ${left}s\u2026`;
  log(`Saindo da hunt em ${left} segundos\u2026`, null);
  state.leaveCountdown = setInterval(() => {
    left -= 1;
    if (left <= 0) {
      clearInterval(state.leaveCountdown);
      state.leaveCountdown = null;
      state.leavingHunt = false;
      exitHunt();
    } else {
      el.btnLeaveHunt.textContent = `Saindo em ${left}s\u2026`;
    }
  }, 1e3);
}
function renderHubPanel(panel) {
  if (panel === "skills" || panel === "equip") panel = "hunts";
  state.hubPanel = panel;
  const p = state.player;
  const box = el.hubPanel;
  document.querySelectorAll(".hub-nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.panel === panel);
  });
  if (panel === "hunts") {
    box.innerHTML = `<h3>\u{1F5FA}\uFE0F Quadro de Hunts <span class="hint-sm">Stamina: ${formatStamina(p.stamina)} \xB7 ${getXpBonusLabel(p)}</span></h3>` + HUNTS.map((h) => {
      const ok = isHuntUnlocked(h, p.level);
      const minLv = Math.max(1, Number(h.reqLevel) || 1);
      return `
        <button type="button" class="list-row ${ok ? "" : "locked"}" data-hunt="${h.id}" ${ok ? "" : "disabled"}>
          <div>
            <div class="t">${h.icon} ${h.name}</div>
            <div class="m">Level m\xEDnimo ${minLv}${h.description ? ` \xB7 ${h.description}` : ""}</div>
          </div>
          <span class="badge ${ok ? "ok" : "lock"}">${ok ? "Entrar" : `Lv.${minLv}`}</span>
        </button>`;
    }).join("");
    box.querySelectorAll("[data-hunt]").forEach((btn) => {
      btn.addEventListener("click", () => startHunt(btn.dataset.hunt));
    });
  } else if (panel === "depot") {
    box.innerHTML = `
      <h3>\u{1F4E6} Depot</h3>
      <p class="hint-sm" style="margin-bottom:8px">Bag \u2192 depot / depot \u2192 bag</p>
      <div class="section-label">Inventory \xB7 CAP ${capacityInfo(p).used}/${capacityInfo(p).max} oz (${p.inventory.length} itens)</div>
      ${renderItemList(p.inventory, "deposit")}
      <div class="section-label" style="margin-top:10px">Depot</div>
      ${renderItemList(p.depot || [], "withdraw")}`;
    bindItemListActions(box);
  } else if (panel === "shop") {
    renderShopPanel(box, p);
  } else if (panel === "sell") {
    const sellables = p.inventory || [];
    const totalGold = sellables.reduce((sum, i) => sum + itemSellPrice(i), 0);
    box.innerHTML = `<div class="sell-panel-head">
        <h3>\u{1F4B0} Vender loot</h3>
        ${sellables.length ? `<button type="button" class="btn primary sell-all-btn" id="btn-sell-all">
                 Vender tudo \xB7 \u{1FA99} ${formatNum(totalGold)}
               </button>` : ""}
      </div>
      ${sellables.length ? `<p class="hint-sm" style="margin-bottom:8px">${sellables.length} stack(s) \xB7 total se vender tudo: \u{1FA99} ${formatNum(totalGold)}</p>` + sellables.map((i) => {
      const price = itemSellPrice(i);
      const cnt = (i.stackable || i.type === "creature_product") && i.count > 1 ? ` x${i.count}` : "";
      return `
            <button type="button" class="list-row" data-sell="${i.uid}">
              <div>
                <div class="t">${i.icon || "\u{1F4E6}"} ${i.name}${cnt}</div>
                <div class="m">${(() => {
        const wt = String(i.weaponType || "").toLowerCase();
        if (wt === "wand" || wt === "rod") {
          const lo = i.dmgMin ?? 2;
          const hi = i.dmgMax ?? 5;
          const el2 = i.element || (wt === "rod" ? "ice" : "fire");
          const m = i.manaPerShot ?? 1;
          return `${SLOT_NAMES[i.slot] || i.slot || ""} \xB7 ${el2} ${lo}\u2013${hi} \xB7 ${m} mana/tiro`;
        }
        return `${i.slot ? SLOT_NAMES[i.slot] || i.slot : ""} ${formatStats(i.stats) || i.desc || ""}`;
      })()}</div>
              </div>
              <span class="badge ok">\u{1FA99} ${price}</span>
            </button>`;
    }).join("") : `<p class="hint-sm">Backpack vazia.</p>`}`;
    box.querySelectorAll("[data-sell]").forEach((btn) => {
      btn.addEventListener("click", () => sellToNpc(btn.dataset.sell));
    });
    box.querySelector("#btn-sell-all")?.addEventListener("click", () => openSellAllConfirm());
  }
}
function renderItemList(items, mode) {
  if (!items?.length) return `<p class="hint-sm">Vazio</p>`;
  return items.map((i) => {
    const isEx = !!i.exercise || i.catalogId && String(i.catalogId).startsWith("exercise_");
    const wt = String(i.weaponType || "").toLowerCase();
    const isWandRod = wt === "wand" || wt === "rod";
    const sub = i.type === "consumable" ? i.desc || "Consum\xEDvel" : isEx || isWandRod ? formatItemTooltip(i) : `${i.slot ? SLOT_NAMES[i.slot] + " \xB7 " : ""}${formatStats(i.stats)}`;
    const action = mode === "deposit" ? "Depositar" : mode === "withdraw" ? "Retirar" : i.type === "consumable" ? "Usar" : "Equipar";
    return `
      <button type="button" class="list-row" data-item="${i.uid}" data-mode="${mode}">
        <div>
          <div class="t">${i.icon || "\u{1F4E6}"} ${i.name}</div>
          <div class="m">${sub}</div>
        </div>
        <span class="badge">${action}</span>
      </button>`;
  }).join("");
}
function bindItemListActions(box) {
  box.querySelectorAll("[data-item]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const uid = btn.dataset.item;
      const mode = btn.dataset.mode;
      const p = state.player;
      let r;
      if (mode === "deposit") r = moveToDepot(p, uid);
      else if (mode === "withdraw") r = withdrawFromDepot(p, uid);
      else {
        const item = p.inventory.find((i) => i.uid === uid);
        if (item?.type === "consumable") r = useConsumable(p, uid);
        else r = equipItem(p, uid);
      }
      toast(r.msg);
      if (r.ok) {
        persist(true);
        renderAll();
        if (state.drawerCharId === state.characterId && state.drawerDetail) {
          state.drawerDetail = state.player;
          renderDrawer();
        }
      }
    });
  });
}
function renderShopPanel(box, p) {
  const filter = state.shopFilter || "all";
  const counts = shopFilterCounts();
  const list = filterShopItems(filter);
  const filtersHtml = SHOP_FILTERS.filter(
    (f) => f.id === "all" || (counts[f.id] || 0) > 0
  ).map(
    (f) => `
    <button type="button" class="shop-filter-chip ${f.id === filter ? "active" : ""}" data-shop-filter="${f.id}">
      <span class="sf-ico">${f.icon}</span>
      <span class="sf-lab">${f.label}</span>
      <span class="sf-n">${counts[f.id] || 0}</span>
    </button>`
  ).join("");
  const itemsHtml = list.length ? list.map((s) => {
    const need = s.item?.level || 0;
    const canLevel = p.level >= need;
    const canGold = p.gold >= s.price;
    const locked = !canLevel;
    const cat = s.category === "exercise" ? `<span class="shop-tag exercise">Exercise</span>` : `<span class="shop-tag basic">B\xE1sico</span>`;
    const typeTag = s.weaponType ? `<span class="shop-tag type">${String(s.weaponType).toUpperCase()}</span>` : s.slot ? `<span class="shop-tag type">${String(s.slot).toUpperCase()}</span>` : "";
    return `
      <article class="shop-card ${locked ? "locked" : ""} ${s.category}" data-buy="${s.id}">
        <div class="shop-card-ico">${s.icon}</div>
        <div class="shop-card-body">
          <div class="shop-card-top">
            <div class="shop-card-name">${s.name}</div>
            <div class="shop-card-tags">${cat}${typeTag}</div>
          </div>
          <div class="shop-card-desc">${s.desc}</div>
          <div class="shop-card-meta">
            <span>Lv.${need}</span>
            ${s.item?.weight != null ? `<span>${s.item.weight} oz</span>` : ""}
            ${!canLevel ? `<span class="need-lv">Requer Lv.${need}</span>` : ""}
          </div>
        </div>
        <button type="button" class="shop-buy-btn ${canGold && canLevel ? "" : "disabled"}" data-buy-btn="${s.id}" ${canLevel && canGold ? "" : "disabled"}>
          <span class="price">\u{1FA99} ${formatNum(s.price)}</span>
          <span class="buy-lab">${!canLevel ? "Bloqueado" : !canGold ? "Sem gold" : "Comprar"}</span>
        </button>
      </article>`;
  }).join("") : `<div class="shop-empty">Nenhum item neste filtro.</div>`;
  box.innerHTML = `
    <div class="shop-ui">
      <div class="shop-head">
        <div>
          <h3>\u{1F6D2} Loja da cidade</h3>
          <p class="hint-sm">B\xE1sicos Lv.0\u20138 \xB7 Exercise weapons. Resto s\xF3 no drop dos monstros.</p>
        </div>
        <div class="shop-gold">\u{1FA99} ${formatNum(p.gold)}</div>
      </div>
      <div class="shop-filters">${filtersHtml}</div>
      <div class="shop-grid">${itemsHtml}</div>
    </div>`;
  box.querySelectorAll("[data-shop-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.shopFilter = btn.dataset.shopFilter || "all";
      renderShopPanel(box, state.player);
    });
  });
  box.querySelectorAll("[data-buy-btn]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (btn.disabled) return;
      buyShopItem(btn.dataset.buyBtn);
    });
  });
  box.querySelectorAll(".shop-card:not(.locked)").forEach((card) => {
    card.addEventListener("click", (e) => {
      if (e.target.closest("[data-buy-btn]")) return;
      const id = card.dataset.buy;
      if (id) buyShopItem(id);
    });
  });
}
function buyShopItem(shopId) {
  const p = state.player;
  const def = SHOP_ITEMS.find((s) => s.id === shopId);
  if (!def) return;
  const need = def.item?.level || 0;
  if (p.level < need) return toast(`Precisa de Lv.${need}`);
  if (p.gold < def.price) return toast("Ouro insuficiente");
  const item = def.type === "equipment" ? cloneShopEquipment(def) : makeConsumable(def);
  if (!canCarryItem(p, item)) {
    return toast(
      `Sem CAP para ${def.name} (${getItemWeight(item)} oz \xB7 livre ${getFreeCapacity(p)} oz)`
    );
  }
  p.gold -= def.price;
  p.inventory.unshift(item);
  toast(`Comprou ${def.name}`);
  persist(true);
  renderAll();
  if (state.hubPanel === "shop" && el.hubPanel) {
    renderShopPanel(el.hubPanel, p);
  }
  if (state.drawerCharId === state.characterId && state.drawerDetail) {
    state.drawerDetail = state.player;
    renderDrawer();
  }
}
function itemSellPrice(item) {
  const unit = Math.max(1, Math.floor((item.sell || 1) * NPC_BUY_RATE));
  const n = item.stackable || item.type === "creature_product" ? Math.max(1, Number(item.count) || 1) : 1;
  return unit * n;
}
function sellToNpc(uid) {
  const p = state.player;
  const idx = p.inventory.findIndex((i) => i.uid === uid);
  if (idx < 0) return;
  const item = p.inventory[idx];
  const price = itemSellPrice(item);
  p.inventory.splice(idx, 1);
  p.gold += price;
  toast(`Vendeu ${item.name} por ${price} \u{1FA99}`);
  persist(true);
  renderAll();
}
function openSellAllConfirm() {
  const p = state.player;
  if (!p || !el.sellAllDrawer) return;
  const items = p.inventory || [];
  if (!items.length) {
    toast("Backpack vazia");
    return;
  }
  const total = items.reduce((sum, i) => sum + itemSellPrice(i), 0);
  const n = items.length;
  if (el.sellAllSummary) {
    el.sellAllSummary.textContent = `Vender ${n} item${n === 1 ? "" : "s"} da backpack?`;
  }
  if (el.sellAllGold) {
    el.sellAllGold.textContent = `\u{1FA99} ${formatNum(total)}`;
  }
  el.sellAllDrawer.classList.remove("hidden");
  el.sellAllDrawer.setAttribute("aria-hidden", "false");
}
function closeSellAllConfirm() {
  if (!el.sellAllDrawer) return;
  el.sellAllDrawer.classList.add("hidden");
  el.sellAllDrawer.setAttribute("aria-hidden", "true");
}
function confirmSellAll() {
  const p = state.player;
  if (!p) return;
  const items = p.inventory || [];
  if (!items.length) {
    closeSellAllConfirm();
    toast("Backpack vazia");
    return;
  }
  const n = items.length;
  let total = 0;
  for (const item of items) total += itemSellPrice(item);
  p.gold += total;
  p.inventory = [];
  closeSellAllConfirm();
  toast(`Vendeu ${n} item${n === 1 ? "" : "s"} por ${formatNum(total)} \u{1FA99}`);
  persist(true);
  renderAll();
  if (state.hubPanel === "sell") renderHubPanel("sell");
}
el.sellAllClose?.addEventListener("click", closeSellAllConfirm);
el.sellAllCancel?.addEventListener("click", closeSellAllConfirm);
el.sellAllConfirm?.addEventListener("click", confirmSellAll);
el.sellAllDrawer?.addEventListener("click", (e) => {
  if (e.target === el.sellAllDrawer) closeSellAllConfirm();
});
function startHunt(huntId) {
  const p = state.player;
  stopTraining();
  syncStamina(p);
  if (!canEnterHunt(p)) {
    toast("Sem stamina! Treine ou espere regenerar (1 min a cada 2 min off).");
    return;
  }
  const r = enterHunt(p, huntId);
  if (!r.ok) return toast(r.msg);
  setActivity(p, "hunting");
  p.autoBattle = true;
  p.battleSpeed = 1;
  state.enemy = null;
  state.enemies = [];
  state.sqmCooldown = {};
  state._lurePrimed = false;
  state.packCooldownUntil = 0;
  state.instanceKills = 0;
  state.huntSpawnAt = 0;
  p.lureId = DEFAULT_LURE_ID;
  state.huntSession = newHuntSession();
  state.logLines = [];
  cancelLeaveHunt();
  setCombatLogTab("dealt");
  ensureCombatSetup(p);
  if (!p.combatSetup.heal[0]) {
    const ho = healOptions(p);
    p.combatSetup.heal[0] = ho.find((o) => o.value.includes("pot_hp_0"))?.value || ho[1]?.value || null;
  }
  if (!p.combatSetup.mana) {
    const mo = manaOptions(p);
    p.combatSetup.mana = mo.find((o) => o.value.includes("pot_mana_0"))?.value || null;
  }
  if (p.classId === "paladin" && !p.combatSetup.arrow) {
    const ao = arrowOptions(p);
    p.combatSetup.arrow = ao.find((o) => o.value === "arrow_0")?.value || ao[1]?.value || null;
  }
  log(
    `Entrou em ${r.hunt.name}. Lure ${getLureLabel(p.lureId)} \xB7 Stamina ${formatStamina(p.stamina)} \xB7 ${getXpBonusLabel(p)}`,
    "heal"
  );
  showInstance();
  renderLureBar();
  renderCombatSetup();
  renderDamageLogs();
  renderHero();
  persist(true);
  state.lastTick = performance.now();
}
function exitHunt() {
  cancelLeaveHunt();
  leaveHunt(state.player);
  setActivity(state.player, "idle");
  state.enemy = null;
  state.enemies = [];
  state.sqmCooldown = {};
  state._lurePrimed = false;
  state.packCooldownUntil = 0;
  state.instanceKills = 0;
  state.huntSpawnAt = 0;
  updateHuntSpawnOverlay();
  state.huntSession = null;
  showHub();
  renderAll();
  persist(true);
  toast("Voltou para Ashoria \xB7 stamina regenerando");
}
function renderAll() {
  if (!state.player) return;
  if (state.player) syncStamina(state.player);
  renderHero();
  renderSidePanels();
  renderHubEquipment();
  if (state.player.location === "instance") {
    showInstance();
    renderBattleControls();
    resizeBattleCanvas();
  } else if (hasActiveTraining(state.player) && el.trainView && !el.trainView.classList.contains("hidden")) {
    updateTrainUi();
  } else {
    showHub();
  }
  syncArena();
}
function renderSidePanels() {
  const p = state.player;
  if (!p) return;
  const side = $("skills-side");
  if (side) {
    const f = p.fighting || {};
    side.innerHTML = FIGHTING_KEYS.map(
      (k) => `
      <div class="skill-row"><span>${FIGHTING_LABELS[k]}</span><b>${Number(f[k] || 0).toFixed(2)}</b></div>`
    ).join("");
  }
  const pname = $("portrait-name");
  if (pname) pname.textContent = p.name;
}
function resizeBattleCanvas() {
  const canvas = el.battleCanvas;
  const wrap = canvas?.parentElement;
  if (!canvas || !wrap) return;
  const w = Math.max(640, wrap.clientWidth);
  const h = Math.max(280, wrap.clientHeight);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  if (state.arena) {
    state.arena.w = w;
    state.arena.h = h;
    if (state.arena.setBoxMode) {
      state.arena.setBoxMode(state.player?.location === "instance");
    } else {
      state.arena.playerX = Math.floor(w * 0.22);
      state.arena.enemyX = Math.floor(w * 0.78);
      state.arena.groundY = h - 48;
    }
    if (state.arena.layout) state.arena.layout();
  }
}
function renderHero() {
  const p = state.player;
  syncStamina(p);
  const cls = CLASSES[p.classId];
  const stats = getFinalStats(p);
  const next = xpToNext(p.level);
  el.heroName.textContent = p.name;
  el.heroClass.textContent = `${cls.name} \xB7 ${FIGHTING_LABELS[cls.primarySkill]} \xB7 ${getXpBonusLabel(p)}`;
  if (el.portrait) el.portrait.textContent = cls.icon;
  const pname = $("portrait-name");
  if (pname) pname.textContent = p.name;
  const pArt = $("portrait-art");
  if (pArt && cls.portrait) {
    pArt.src = cls.portrait;
    pArt.alt = cls.name;
  }
  el.gold.textContent = formatNum(p.gold);
  if (el.staminaBadge) el.staminaBadge.textContent = `\u26A1 ${formatStamina(p.stamina)}`;
  if (el.staminaText) el.staminaText.textContent = formatStamina(p.stamina);
  if (el.staminaFill) el.staminaFill.style.width = `${staminaPercent(p)}%`;
  el.level.textContent = p.level;
  el.xp.textContent = Math.floor(p.xp);
  el.xpNext.textContent = next;
  el.xpFill.style.width = `${Math.min(100, p.xp / next * 100)}%`;
  el.hp.textContent = Math.ceil(p.hp);
  el.hpMax.textContent = stats.hpMax;
  el.hpFill.style.width = `${Math.max(0, p.hp / stats.hpMax * 100)}%`;
  el.mana.textContent = Math.ceil(p.mana);
  el.manaMax.textContent = stats.manaMax;
  el.manaFill.style.width = `${Math.max(0, p.mana / Math.max(1, stats.manaMax) * 100)}%`;
  const sp = $("stat-speed");
  const cc = $("stat-crit-chance");
  const cd = $("stat-crit-dmg");
  if (sp) sp.textContent = String(stats.speed ?? 0);
  if (cc) cc.textContent = String(stats.critChance ?? 0);
  if (cd) cd.textContent = String(stats.critDamage ?? 0);
  const cap = capacityInfo(p);
  const capEl = $("stat-cap");
  const capMaxEl = $("stat-cap-max");
  if (capEl) capEl.textContent = String(cap.used);
  if (capMaxEl) capMaxEl.textContent = String(cap.max);
  p.autoBattle = true;
  p.battleSpeed = 1;
}
function renderBattleControls() {
}
function formatNum(n) {
  const num = Math.floor(Number(n) || 0);
  return num.toLocaleString("pt-BR");
}
function formatTibiaNum(n) {
  const num = Number(n) || 0;
  const sign = num < 0 ? "-" : "";
  const v = Math.abs(num);
  if (v >= 1e9) {
    const x = v / 1e9;
    return sign + trimTibiaDec(x) + "kkk";
  }
  if (v >= 1e6) {
    const x = v / 1e6;
    return sign + trimTibiaDec(x) + "kk";
  }
  if (v >= 1e3) {
    const x = v / 1e3;
    return sign + trimTibiaDec(x) + "k";
  }
  return sign + String(Math.floor(v));
}
function trimTibiaDec(x) {
  if (x >= 100) return String(Math.floor(x));
  if (x >= 10) return x.toFixed(1).replace(/\.0$/, "");
  return x.toFixed(2).replace(/\.?0+$/, "").replace(/\.$/, "");
}
function startLoop() {
  stopLoop();
  state.lastTick = performance.now();
  const loop = (now) => {
    state.timer = requestAnimationFrame(loop);
    if (!state.player) return;
    if (!loop._lastSta || now - loop._lastSta > 2e3) {
      loop._lastSta = now;
      let needHero = false;
      if (state.player.location !== "instance") {
        const r = syncStamina(state.player);
        if (r.changed) needHero = true;
      }
      const vr = syncVitalsRegen(state.player);
      if (vr.changed) needHero = true;
      if (needHero) renderHero();
    }
    if (state.player.location !== "instance") return;
    if (!loop._lastAn || now - loop._lastAn > 500) {
      loop._lastAn = now;
      renderHuntAnalyzer();
      refreshHotbarCds();
    }
    updateHuntSpawnOverlay();
    if (state.player.stamina <= 0) {
      log("Stamina esgotada! Voltando \xE0 cidade.", "dmg");
      exitHunt();
      return;
    }
    if (state.leavingHunt) return;
    const interval = tickIntervalMs(state.player);
    if (now - state.lastTick >= interval) {
      state.lastTick = now;
      doTick();
    }
  };
  state.timer = requestAnimationFrame(loop);
}
function stopLoop() {
  if (state.timer) cancelAnimationFrame(state.timer);
  state.timer = null;
}
function hasActiveTraining(p = state.player) {
  if (!p || p.location === "instance") return false;
  if (p.activity !== "training" || !p.trainSkillKey) return false;
  if (p.trainMode === "exercise") {
    const it = findExerciseItem(p, p.trainExerciseUid);
    if (!it || (Number(it.charges) || 0) <= 0) return false;
  }
  return true;
}
function resumeTrainingUi({ silent = false } = {}) {
  const p = state.player;
  if (!p) return false;
  if (p.activity === "training" && p.trainMode === "exercise" && (!p.trainExerciseUid || !findExerciseItem(p, p.trainExerciseUid) || (Number(findExerciseItem(p, p.trainExerciseUid)?.charges) || 0) <= 0)) {
    if (!silent) {
      toast("Varinha de treino esgotada ou sumiu \u2014 escolha outra.");
      openTrainSkillPicker("exercise-item");
    }
    return false;
  }
  if (!hasActiveTraining(p)) return false;
  state.trainSkillKey = p.trainSkillKey;
  state.trainMode = p.trainMode || "dummy";
  ensureTrainSession(p.trainSkillKey, state.trainMode, { forceNew: false });
  touchTrainSessionSkill(p, p.trainSkillKey);
  closeTrainSkillPicker();
  el.hubView?.classList.add("hidden");
  openTrainModal();
  requestAnimationFrame(() => {
    setupTrainArena(p, p.trainSkillKey);
    startTrainIdleTicker();
    updateTrainUi();
  });
  if (!silent) {
    if (p.trainMode === "exercise") {
      const it = findExerciseItem(p, p.trainExerciseUid);
      toast(
        `Sess\xE3o retomada \xB7 ${it?.name || "Exercise"} \xB7 ${Math.floor(it?.charges ?? 0)} cargas`
      );
    } else {
      toast(
        `Sess\xE3o retomada \xB7 Dummy \xB7 ${FIGHTING_LABELS[p.trainSkillKey] || p.trainSkillKey}`
      );
    }
  }
  return true;
}
function openTrainSkillPicker(step = "mode") {
  const p = state.player;
  if (!p || !el.trainSkillPicker) return;
  if (p.location === "instance") {
    toast("Saia da hunt para treinar.");
    return;
  }
  if (step === "mode" && hasActiveTraining(p)) {
    resumeTrainingUi();
    return;
  }
  state.trainPickerStep = step;
  renderTrainPicker();
  el.trainSkillPicker.classList.remove("hidden");
}
function closeTrainSkillPicker() {
  el.trainSkillPicker?.classList.add("hidden");
  state.trainPickerStep = "mode";
}
function renderTrainPicker() {
  const p = state.player;
  if (!p || !el.trainSkillList) return;
  const step = state.trainPickerStep || "mode";
  const titleEl = el.trainSkillPicker?.querySelector(".slot-picker-head span");
  const hintEl = el.trainSkillPicker?.querySelector(".train-skill-hint");
  if (step === "mode") {
    if (titleEl) titleEl.textContent = "Treinar \xB7 escolha o modo";
    if (hintEl) {
      hintEl.textContent = "Dummy: rate normal, cota offline 12h/dia. Exercise: varinha de treino, bem mais skill, gasta charges (sem cota 12h).";
    }
    const exCount = listUsableExerciseItems(p).length;
    el.trainSkillList.innerHTML = `
      <button type="button" class="slot-pick-item train-skill-item" data-train-mode="dummy">
        <span class="ico">\u{1F3CB}\uFE0F</span>
        <span>
          <div class="t">Dummy (treino normal)</div>
          <div class="s">${DUMMY_POINTS_PER_MINUTE} pts/min \xB7 offline at\xE9 12h/dia \xB7 free (lento)</div>
          <div class="gain">Cota hoje: ${formatOfflineTrainLeft(p)}</div>
        </span>
      </button>
      <button type="button" class="slot-pick-item train-skill-item" data-train-mode="exercise">
        <span class="ico">\u2728</span>
        <span>
          <div class="t">Exercise weapon (varinha)</div>
          <div class="s">${EXERCISE_POINTS_PER_MINUTE} pts/min \xB7 500/1h \xB7 1500/2h40 \xB7 5000/7h</div>
          <div class="gain">${exCount ? `${exCount} varinha(s) com carga` : "Compre na loja (filtro Exercise)"}</div>
        </span>
      </button>`;
    el.trainSkillList.querySelectorAll("[data-train-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.trainMode;
        if (mode === "dummy") openTrainSkillPicker("dummy-skill");
        else openTrainSkillPicker("exercise-item");
      });
    });
    return;
  }
  if (step === "dummy-skill") {
    if (titleEl) titleEl.textContent = "Dummy \xB7 escolha a skill";
    if (hintEl) {
      hintEl.textContent = "Dummy online = rate cheio. Offline = cota 12h/dia. Hunt = \u221220% vs dummy.";
    }
    const keys = trainSkillsForClass(p.classId);
    const sh = skillProgressInfo(p, "shielding");
    el.trainSkillList.innerHTML = `<button type="button" class="slot-pick-item" data-train-back>
        <span class="ico">\u2190</span>
        <span><div class="t">Voltar</div><div class="s">Escolher modo</div></span>
      </button>` + keys.map((key) => {
      const info = skillProgressInfo(p, key);
      const gain = CLASSES[p.classId]?.skillGain?.[key] ?? 0.5;
      const shGain = CLASSES[p.classId]?.skillGain?.shielding ?? 0.5;
      const icon = FIGHTING_ICONS[key] || "\u2022";
      const withSh = shieldsWithDummy(p.classId);
      const label = withSh ? `${FIGHTING_LABELS[key] || key} + Shielding` : `${FIGHTING_LABELS[key] || key}`;
      const shLine = withSh ? ` \xB7 SH ${sh.value.toFixed(2)} (\xD7${shGain.toFixed(2)})` : " \xB7 sem shield";
      return `
      <button type="button" class="slot-pick-item train-skill-item" data-skill="${key}">
        <span class="ico">${icon}</span>
        <span>
          <div class="t">${label}</div>
          <div class="s">${info.value.toFixed(2)} \xB7 ${info.pctToNextInt ?? 0}% at\xE9 ${Math.floor(info.value) + 1} (${info.fullPts ?? "?"} pts)${shLine}</div>
          <div class="gain">Voca\xE7\xE3o \xD7${gain.toFixed(2)}</div>
        </span>
      </button>`;
    }).join("");
    el.trainSkillList.querySelector("[data-train-back]")?.addEventListener(
      "click",
      () => openTrainSkillPicker("mode")
    );
    el.trainSkillList.querySelectorAll("[data-skill]").forEach((btn) => {
      btn.addEventListener("click", () => startDummyTraining(btn.dataset.skill));
    });
    return;
  }
  if (titleEl) titleEl.textContent = "Exercise \xB7 escolha a varinha";
  if (hintEl) {
    hintEl.textContent = "Knight: Sword/Axe/Club \xB7 Paladin: Distance + Wand/Rod (ML) \xB7 Mage: Wand \xB7 Druid: Rod. Gasta charges; offline continua at\xE9 zerar.";
  }
  const items = listUsableExerciseItems(p);
  el.trainSkillList.innerHTML = `<button type="button" class="slot-pick-item" data-train-back>
      <span class="ico">\u2190</span>
      <span><div class="t">Voltar</div><div class="s">Escolher modo</div></span>
    </button>` + (items.length ? items.map((it) => {
    normalizeExerciseItem(it);
    const skill = it.exerciseSkill || "magic";
    const info = skillProgressInfo(p, skill);
    return `
      <button type="button" class="slot-pick-item train-skill-item" data-exercise-uid="${it.uid}">
        <span class="ico">${it.icon || "\u2728"}</span>
        <span>
          <div class="t">${it.name}</div>
          <div class="s">${it.charges}/${it.maxCharges || it.charges} cargas \xB7 ~${exerciseEtaText(it)} \xB7 ${FIGHTING_LABELS[skill] || skill}</div>
          <div class="gain">Skill atual ${info.value.toFixed(2)} \xB7 ${EXERCISE_POINTS_PER_MINUTE} pts/min</div>
        </span>
      </button>`;
  }).join("") : `<div class="shop-empty" style="margin:8px">Nenhuma varinha com carga.<br/>Compre na loja \u2192 filtro Exercise.</div>`);
  el.trainSkillList.querySelector("[data-train-back]")?.addEventListener(
    "click",
    () => openTrainSkillPicker("mode")
  );
  el.trainSkillList.querySelectorAll("[data-exercise-uid]").forEach((btn) => {
    btn.addEventListener("click", () => startExerciseTraining(btn.dataset.exerciseUid));
  });
}
function attackStyleForTrainSkill(skillKey, player) {
  if (skillKey === "magic") {
    const cid = player.classId;
    if (cid === "mage") return "magic_fire";
    if (cid === "druid") return "magic_ice";
    if (cid === "paladin") return "magic_holy";
    return "magic_energy";
  }
  if (skillKey === "distance") return "ranged";
  return "melee";
}
function setupTrainArena(p, skillKey) {
  const canvas = el.trainCanvas;
  if (!canvas || !p) return;
  const wrap = canvas.parentElement;
  const dpr = window.devicePixelRatio || 1;
  const rect = wrap?.getBoundingClientRect?.() || canvas.getBoundingClientRect();
  const w = Math.max(480, Math.floor(rect.width || 900));
  const h = Math.max(280, Math.floor(rect.height || 420));
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (state.trainArena) {
    state.trainArena.stop();
    state.trainArena = null;
  }
  const arena = new BattleArena(canvas);
  arena.w = w;
  arena.h = h;
  if (arena.setBoxMode) arena.setBoxMode(false);
  arena.playerX = Math.floor(w * 0.28);
  arena.enemyX = Math.floor(w * 0.72);
  arena.groundY = h - Math.max(40, Math.floor(h * 0.12));
  arena.centerY = arena.groundY;
  arena.setZone("city");
  arena.setPlayer(p);
  const dummy = {
    name: "Dummy",
    templateId: "trainer",
    hp: 9999,
    hpMax: 9999,
    isElite: false,
    uid: "train_dummy",
    sqm: 4
  };
  arena.setEnemy(dummy);
  if (arena.setEnemies) arena.setEnemies([dummy]);
  arena.start();
  state.trainArena = arena;
  if (state.trainHitTimer) {
    clearInterval(state.trainHitTimer);
    state.trainHitTimer = null;
  }
  state._trainAnimStyle = attackStyleForTrainSkill(skillKey, p);
  state._trainLastChargeFloor = null;
  state._trainLastAnimAt = 0;
}
function playTrainAttackAnim() {
  if (!state.trainArena || state.player?.activity !== "training") return;
  const key = state.trainSkillKey || state.player?.trainSkillKey;
  const style = state._trainAnimStyle || attackStyleForTrainSkill(key, state.player);
  state.trainArena.play({
    type: "player_attack",
    style,
    dmg: key === "magic" ? null : 1
  });
  state._trainLastAnimAt = Date.now();
}
function pauseTrainVisual() {
  if (state.trainHitTimer) {
    clearInterval(state.trainHitTimer);
    state.trainHitTimer = null;
  }
  if (state.trainTickTimer) {
    clearInterval(state.trainTickTimer);
    state.trainTickTimer = null;
  }
  if (state.trainArena) {
    state.trainArena.stop();
    state.trainArena = null;
  }
  state._trainLastChargeFloor = null;
}
var TRAIN_SESSION_MAX_MS = 12 * 60 * 60 * 1e3;
function beginTrainSession(skillKey, mode) {
  const p = state.player;
  const info = skillProgressInfo(p, skillKey);
  const start = Number(info.value) || 0;
  state.trainSession = {
    startedAt: Date.now(),
    skillKey,
    mode,
    skillStart: start,
    skillBest: start
  };
  embedSessionsOnPlayer();
}
function touchTrainSessionSkill(p, skillKey) {
  const s = state.trainSession;
  if (!s || !p || !skillKey) return;
  if (s.skillKey !== skillKey) return;
  const now = Number(skillProgressInfo(p, skillKey).value) || 0;
  if (now > s.skillBest) s.skillBest = now;
  if (p.activity === "training") {
    p.savedTrainSession = {
      startedAt: s.startedAt,
      skillKey: s.skillKey,
      mode: s.mode,
      skillStart: s.skillStart,
      skillBest: s.skillBest
    };
    p.trainSessionSkillBest = s.skillBest;
  }
}
function trainSessionElapsedMs() {
  const s = state.trainSession;
  if (!s) return 0;
  const raw = Math.max(0, Date.now() - Number(s.startedAt));
  const sec = Math.floor(raw / 1e3) * 1e3;
  return Math.min(TRAIN_SESSION_MAX_MS, sec);
}
function showTrainView() {
  el.hubView?.classList.add("hidden");
  el.instanceView?.classList.add("hidden");
  el.huntAnalyzer?.classList.add("hidden");
  el.trainView?.classList.remove("hidden");
  el.trainAnalyzer?.classList.remove("hidden");
  el.gameBody?.classList.remove("game-body-hunting");
  el.gameBody?.classList.add("game-body-training");
  document.querySelector(".col-right")?.classList.remove("hidden");
  el.locBadge && (el.locBadge.textContent = "\u{1F3CB}\uFE0F Treino");
}
function hideTrainView() {
  el.trainView?.classList.add("hidden");
  el.trainAnalyzer?.classList.add("hidden");
  el.gameBody?.classList.remove("game-body-training");
}
function updateTrainUi() {
  const p = state.player;
  const key = state.trainSkillKey || p?.trainSkillKey;
  if (!p || !key) return;
  ensureOfflineTrainFields(p);
  ensureExerciseTrainFields(p);
  const mode = p.trainMode || state.trainMode || "dummy";
  const info = skillProgressInfo(p, key);
  const label = FIGHTING_LABELS[key] || key;
  const chargeWrap = $("train-charge-bar-wrap");
  const chargeFill = $("train-charge-fill");
  const sess = state.trainSession;
  touchTrainSessionSkill(p, key);
  if (el.trainSkillName) {
    if (mode === "exercise") {
      const it = findExerciseItem(p, p.trainExerciseUid);
      el.trainSkillName.textContent = it ? `${it.icon || "\u2728"} ${it.name}` : "Exercise";
    } else {
      const shTag = shieldsWithDummy(p.classId) ? " + \u{1F6E1}\uFE0F" : "";
      el.trainSkillName.textContent = `${FIGHTING_ICONS[key] || ""} ${label}${shTag}`;
    }
  }
  const offLeft = $("train-offline-left");
  const ms = trainSessionElapsedMs();
  if (offLeft) {
    if (mode === "exercise") {
      const it = findExerciseItem(p, p.trainExerciseUid);
      if (it) {
        const cur = Math.max(0, Math.floor(Number(it.charges) || 0));
        const max = Math.max(1, Math.floor(Number(it.maxCharges) || cur || 1));
        offLeft.textContent = `${cur.toLocaleString("pt-BR")}/${max.toLocaleString("pt-BR")} \xB7 ~${exerciseEtaText(it)}`;
      } else {
        offLeft.textContent = "Sem cargas";
      }
    } else {
      offLeft.textContent = `Sess\xE3o ${formatDuration(ms)} / 12h`;
    }
  }
  if (el.trainSkillValue) el.trainSkillValue.textContent = info.value.toFixed(2);
  let pctShow = info.pctToNextInt ?? 0;
  if (state._trainUiSkillFloor == null || state._trainUiSkillFloor !== Math.floor(info.value)) {
    state._trainUiSkillFloor = Math.floor(info.value);
    state._trainUiPctFloor = pctShow;
  } else {
    state._trainUiPctFloor = Math.max(state._trainUiPctFloor || 0, pctShow);
    pctShow = state._trainUiPctFloor;
  }
  if (el.trainSkillFill) {
    el.trainSkillFill.style.width = `${pctShow}%`;
  }
  if (el.trTime) el.trTime.textContent = formatDuration(ms);
  if (el.trTimeMax) el.trTimeMax.textContent = "12h 00m";
  if (el.trSessionFill) {
    const pct = Math.max(0, Math.min(100, ms / TRAIN_SESSION_MAX_MS * 100));
    el.trSessionFill.style.width = `${pct}%`;
  }
  if (el.trMode) {
    el.trMode.textContent = mode === "exercise" ? "\u2728 Exercise" : "\u{1F3CB}\uFE0F Dummy";
  }
  if (el.trSkill) {
    el.trSkill.textContent = `${FIGHTING_ICONS[key] || ""} ${label}`;
  }
  const start = sess?.skillStart ?? info.value;
  const best = Math.max(sess?.skillBest ?? info.value, info.value);
  const gain = best - start;
  if (el.trProgress) {
    el.trProgress.textContent = gain >= 5e-3 ? `+${gain.toFixed(2)}` : "\u2014";
    el.trProgress.className = gain >= 5e-3 ? "ttl good" : "ttl muted";
  }
  if (el.trSkillRange) {
    el.trSkillRange.textContent = `${Number(start).toFixed(2)}% \u2192 ${Number(best).toFixed(2)}%`;
  }
  if (mode === "exercise") {
    const it = findExerciseItem(p, p.trainExerciseUid);
    if (el.trExtraLab) el.trExtraLab.textContent = "Cargas";
    if (el.trExtraVal) {
      if (it) {
        const cur = Math.max(0, Math.floor(Number(it.charges) || 0));
        const max = Math.max(1, Math.floor(Number(it.maxCharges) || cur || 1));
        el.trExtraVal.textContent = `${cur.toLocaleString("pt-BR")}/${max.toLocaleString("pt-BR")} \xB7 ~${exerciseEtaText(it)}`;
      } else {
        el.trExtraVal.textContent = "esgotada";
      }
    }
    if (chargeWrap && chargeFill) {
      chargeWrap.classList.remove("hidden");
      if (it) {
        const cur = Math.max(0, Number(it.charges) || 0);
        const max = Math.max(1, Number(it.maxCharges) || cur || 1);
        chargeFill.style.width = `${Math.max(0, Math.min(100, cur / max * 100))}%`;
      } else chargeFill.style.width = "0%";
    }
  } else {
    if (el.trExtraLab) el.trExtraLab.textContent = "Cota offline";
    if (el.trExtraVal) {
      el.trExtraVal.textContent = `${formatOfflineTrainLeft(p)} / 12h`;
    }
    chargeWrap?.classList.add("hidden");
  }
  if (el.trainStatus) el.trainStatus.textContent = "";
}
function openTrainModal() {
  showTrainView();
  updateTrainUi();
  requestAnimationFrame(() => {
    const canvas = el.trainCanvas;
    const wrap = canvas?.parentElement;
    if (!canvas || !wrap) return;
    const w = Math.max(480, wrap.clientWidth || 640);
    const h = Math.max(220, wrap.clientHeight || 280);
    canvas.width = w;
    canvas.height = h;
  });
}
function checkTrainSessionCap() {
  if (!state.trainSession) return false;
  if (Date.now() - state.trainSession.startedAt >= TRAIN_SESSION_MAX_MS) {
    toast("Sess\xE3o de treino atingiu 12h \u2014 parando.");
    stopTraining();
    return true;
  }
  return false;
}
function startDummyTraining(skillKey) {
  const p = state.player;
  if (!p || !skillKey) return;
  if (p.location === "instance") {
    toast("Saia da hunt para treinar.");
    return;
  }
  const allowed = trainSkillsForClass(p.classId);
  if (!allowed.includes(skillKey)) {
    toast("Essa skill n\xE3o \xE9 trein\xE1vel nesta voca\xE7\xE3o.");
    return;
  }
  closeTrainSkillPicker();
  pauseTrainVisual();
  ensureOfflineTrainFields(p);
  ensureExerciseTrainFields(p);
  state.trainSkillKey = skillKey;
  state.trainMode = "dummy";
  p.trainSkillKey = skillKey;
  p.trainMode = "dummy";
  p.trainExerciseUid = null;
  setActivity(p, "training");
  markOfflineTrainClock(p);
  persist(true);
  renderHero();
  ensureTrainSession(skillKey, "dummy", {
    forceNew: !state.trainSession || state.trainSession.skillKey !== skillKey || state.trainSession.mode !== "dummy"
  });
  openTrainModal();
  requestAnimationFrame(() => {
    setupTrainArena(p, skillKey);
  });
  startTrainIdleTicker();
  toast(
    `Dummy online: ${FIGHTING_LABELS[skillKey] || skillKey} \xB7 Offline cota ${formatOfflineTrainLeft(p)}`
  );
}
function startExerciseTraining(itemUid) {
  const p = state.player;
  if (!p || !itemUid) return;
  if (p.location === "instance") {
    toast("Saia da hunt para treinar.");
    return;
  }
  const item = findExerciseItem(p, itemUid);
  if (!item) {
    toast("Varinha n\xE3o encontrada.");
    return;
  }
  normalizeExerciseItem(item);
  if ((item.charges || 0) <= 0) {
    toast("Varinha sem cargas.");
    return;
  }
  const skillKey = item.exerciseSkill;
  if (!skillKey) {
    toast("Varinha inv\xE1lida.");
    return;
  }
  closeTrainSkillPicker();
  pauseTrainVisual();
  ensureOfflineTrainFields(p);
  ensureExerciseTrainFields(p);
  state.trainSkillKey = skillKey;
  state.trainMode = "exercise";
  p.trainSkillKey = skillKey;
  p.trainMode = "exercise";
  p.trainExerciseUid = item.uid;
  setActivity(p, "training");
  markExerciseTrainClock(p);
  persist(true);
  renderHero();
  ensureTrainSession(skillKey, "exercise", {
    forceNew: !state.trainSession || state.trainSession.skillKey !== skillKey || state.trainSession.mode !== "exercise"
  });
  openTrainModal();
  requestAnimationFrame(() => {
    setupTrainArena(p, skillKey);
  });
  startTrainIdleTicker();
  toast(
    `Exercise: ${item.name} \xB7 ${item.charges} cargas (~${exerciseEtaText(item)}) \xB7 ${FIGHTING_LABELS[skillKey]}`
  );
}
function trainDriverTick() {
  const pl = state.player;
  if (!pl || pl.activity !== "training") return;
  if (checkTrainSessionCap()) return;
  const idle = pulseIdleProgress({ quiet: true });
  if (pl.trainMode !== "exercise" && !document.hidden) {
    state._trainDummyAcc = (state._trainDummyAcc || 0) + 1;
    if (state._trainDummyAcc >= 2) {
      state._trainDummyAcc = 0;
      const key = state.trainSkillKey || pl.trainSkillKey;
      if (key) {
        const tickPts = DUMMY_POINTS_PER_TICK;
        trainSkill(pl, key, tickPts, { source: "dummy" });
        if (key !== "shielding" && shieldsWithDummy(pl.classId)) {
          const shAmt = pl.classId === "warrior" ? tickPts : tickPts * 0.35;
          trainSkill(pl, "shielding", shAmt, { source: "dummy" });
        }
        markOfflineTrainClock(pl);
        touchTrainSessionSkill(pl, key);
      }
      playTrainAttackAnim();
    }
  }
  if (pl.trainMode === "exercise") {
    const it = findExerciseItem(pl, pl.trainExerciseUid);
    if (!it || (Number(it.charges) || 0) <= 0) {
      toast("Exercise weapon acabou as cargas!");
      stopTraining();
      return;
    }
    const floor = Math.floor(Number(it.charges) || 0);
    if (state._trainLastChargeFloor == null) {
      state._trainLastChargeFloor = floor;
    } else if (floor < state._trainLastChargeFloor) {
      const lost = Math.min(3, state._trainLastChargeFloor - floor);
      for (let i = 0; i < lost; i++) playTrainAttackAnim();
      state._trainLastChargeFloor = floor;
    }
  }
  updateTrainUi();
  renderHero();
}
function startTrainIdleTicker() {
  if (state.trainTickTimer) {
    clearInterval(state.trainTickTimer);
    state.trainTickTimer = null;
  }
  state._trainDummyAcc = 0;
  state._trainUiPctFloor = null;
  state._trainUiSkillFloor = null;
  if (state.player?.trainMode === "exercise") {
    const it = findExerciseItem(state.player, state.player.trainExerciseUid);
    state._trainLastChargeFloor = it ? Math.floor(Number(it.charges) || 0) : null;
  }
  playTrainAttackAnim();
  state.trainTickTimer = setInterval(trainDriverTick, 1e3);
}
function minimizeTraining(showToast = true) {
  pulseIdleProgress({ quiet: true });
  pauseTrainVisual();
  closeTrainSkillPicker();
  hideTrainView();
  if (state.player?.location !== "instance") {
    el.hubView?.classList.remove("hidden");
    el.locBadge && (el.locBadge.textContent = "\u{1F3D9}\uFE0F Cidade");
  }
  const p = state.player;
  if (p?.activity === "training" && p.trainSkillKey) {
    state.trainSkillKey = p.trainSkillKey;
    state.trainMode = p.trainMode || "dummy";
    if (showToast) {
      if (p.trainMode === "exercise") {
        const it = findExerciseItem(p, p.trainExerciseUid);
        toast(
          `Exercise idle \xB7 ${it?.name || "varinha"} \xB7 ${Math.floor(it?.charges ?? 0)} cargas \xB7 ~${it ? exerciseEtaText(it) : "\u2014"}`
        );
      } else {
        toast(
          `Dummy idle \xB7 ${FIGHTING_LABELS[p.trainSkillKey] || p.trainSkillKey} \xB7 cota ${formatOfflineTrainLeft(p)}`
        );
      }
    }
    persist(true);
  }
}
function stopTraining() {
  const wasTraining = state.player?.activity === "training" || state.trainSkillKey || state.player?.trainSkillKey;
  const sess = state.trainSession;
  pauseTrainVisual();
  closeTrainSkillPicker();
  hideTrainView();
  if (state.player?.location !== "instance") {
    el.hubView?.classList.remove("hidden");
    el.locBadge && (el.locBadge.textContent = "\u{1F3D9}\uFE0F Cidade");
  }
  if (wasTraining && sess) {
    const gain = (sess.skillBest || 0) - (sess.skillStart || 0);
    const t = formatDuration(Math.min(TRAIN_SESSION_MAX_MS, Date.now() - sess.startedAt));
    if (gain >= 0.01) {
      toast(
        `Sess\xE3o ${t}: ${FIGHTING_LABELS[sess.skillKey] || sess.skillKey} ${sess.skillStart.toFixed(2)} \u2192 ${sess.skillBest.toFixed(2)} (+${gain.toFixed(2)})`
      );
    }
  }
  if (state.player) {
    if (state.player.activity === "training") {
      setActivity(state.player, "idle");
    }
    state.player.trainSkillKey = null;
    state.player.trainMode = null;
    state.player.trainExerciseUid = null;
    state.player.savedTrainSession = null;
    state.player.trainSessionStartedAt = null;
    state.player.trainSessionSkillStart = null;
    state.player.trainSessionSkillBest = null;
    state.player.trainSessionMode = null;
    state.player.trainSessionSkillKey = null;
    markOfflineTrainClock(state.player);
    markExerciseTrainClock(state.player);
    if (wasTraining) {
      persist(true);
      renderHero();
    }
  }
  state.trainSkillKey = null;
  state.trainMode = null;
  state.trainSession = null;
}
function doTick() {
  if (!state.player || state.player.location !== "instance") return;
  syncStamina(state.player);
  const result = combatTick(state, log, fx);
  if (result.damageEvents?.length) {
    for (const ev of result.damageEvents) {
      if (ev.side === "supply" && state.huntSession) {
        state.huntSession.spent += ev.cost || 0;
      }
    }
    pushDamageEvents(result.damageEvents.filter((e) => e.side === "dealt" || e.side === "taken"));
  }
  syncArena();
  renderHero();
  if (result.died) {
    cancelLeaveHunt();
    state.huntSession = null;
    showHub();
    renderAll();
    persist(true);
    toast("Voc\xEA morreu e voltou ao templo!");
    return;
  }
  if (result.killed) {
    if (state.huntSession) {
      state.huntSession.xp += result.xp || 0;
      state.huntSession.rawXp = (state.huntSession.rawXp || 0) + (result.rawXp || result.xp || 0);
      state.huntSession.gold += result.gold || 0;
      state.huntSession.lootValue += result.lootSell || 0;
      state.huntSession.kills += 1;
      if (!state.huntSession.monsters) state.huntSession.monsters = {};
      const mid = result.monsterId || result.enemy?.templateId || result.enemy?.name || "unknown";
      const prev = state.huntSession.monsters[mid];
      if (prev) {
        prev.count += 1;
      } else {
        state.huntSession.monsters[mid] = {
          id: mid,
          name: result.monsterName || result.enemy?.name || mid,
          icon: result.monsterIcon || result.enemy?.icon || "\u{1F480}",
          count: 1
        };
      }
    }
    renderHuntAnalyzer();
    persist(false);
    if (el.huntMeta) el.huntMeta.textContent = formatHuntMeta();
    updateHuntSpawnOverlay();
  } else if (result.waiting) {
    if (el.huntMeta) el.huntMeta.textContent = formatHuntMeta();
    updateHuntSpawnOverlay();
  } else if (result.spawned) {
    if (el.huntMeta) el.huntMeta.textContent = formatHuntMeta();
    updateHuntSpawnOverlay();
  } else if (result.leveled) {
    renderCombatSetup();
    persist(false);
  } else {
    updateHuntSpawnOverlay();
  }
}
function bindGameEvents() {
  el.charName.addEventListener("input", updateCreateButton);
  el.btnCreate.addEventListener("click", createCharacterOnServer);
  el.btnLogout.addEventListener("click", logout);
  el.btnLogoutGame.addEventListener("click", () => {
    if (confirm("Sair da conta?")) logout();
  });
  el.btnGoCreate?.addEventListener("click", () => {
    showScreen("create");
    selectClass(state.selectedClass || "warrior");
  });
  el.btnCreateBack?.addEventListener("click", () => showScreen("chars"));
  el.btnChars?.addEventListener("click", (e) => {
    e.preventDefault();
    goToCharacterSelect();
  });
  el.drawerClose?.addEventListener("click", closeDrawer);
  el.drawerBackdrop?.addEventListener("click", closeDrawer);
  el.btnDrawerSkills?.addEventListener("click", toggleSkillsDrawer);
  el.skillsDrawerClose?.addEventListener("click", closeSkillsDrawer);
  function openHubSkills() {
    if (!state.player || !state.characterId) return;
    state.drawerCharId = state.characterId;
    state.drawerDetail = state.player;
    openSkillsDrawer();
  }
  el.btnHubSkills?.addEventListener("click", openHubSkills);
  $("portrait-art")?.addEventListener("click", openHubSkills);
  $("portrait-canvas")?.addEventListener("click", openHubSkills);
  el.portrait?.addEventListener("click", openHubSkills);
  el.btnOpenSet?.addEventListener("click", () => {
    if (state.characterId) openDrawer(state.characterId);
  });
  document.querySelectorAll(".hub-nav-btn[data-panel]").forEach((btn) => {
    btn.addEventListener("click", () => renderHubPanel(btn.dataset.panel));
  });
  el.btnTrain?.addEventListener("click", () => {
    if (state.player?.location === "instance") {
      toast("Saia da hunt para treinar.");
      return;
    }
    if (hasActiveTraining(state.player) && resumeTrainingUi()) return;
    openTrainSkillPicker();
  });
  el.trainSkillClose?.addEventListener("click", closeTrainSkillPicker);
  el.trainSkillPicker?.addEventListener("click", (e) => {
    if (e.target === el.trainSkillPicker) closeTrainSkillPicker();
  });
  el.trainDrawerClose?.addEventListener("click", () => minimizeTraining(true));
  el.trainStop?.addEventListener("click", stopTraining);
  el.trainChangeSkill?.addEventListener("click", () => {
    pauseTrainVisual();
    hideTrainView();
    if (state.player?.location !== "instance") {
      el.hubView?.classList.remove("hidden");
    }
    const p = state.player;
    if (p?.trainSkillKey) {
      if (p.trainMode === "exercise") markExerciseTrainClock(p);
      else markOfflineTrainClock(p);
    }
    openTrainSkillPicker("mode");
  });
  el.btnLeaveHunt.addEventListener("click", () => {
    requestLeaveHunt();
  });
  document.querySelectorAll(".combat-tab").forEach((btn) => {
    btn.addEventListener("click", () => setCombatLogTab(btn.dataset.clog));
  });
  el.slotPickerClose?.addEventListener("click", closeSlotPicker);
  el.btnSave.addEventListener("click", async () => {
    setLoading(true, "Salvando\u2026");
    try {
      await flushSave(state);
      el.saveStatus.textContent = "Salvo \u2713";
      toast("Salvo no servidor");
    } catch (err) {
      toast(err.message);
    } finally {
      setLoading(false);
    }
  });
  window.addEventListener("resize", () => {
    if (state.player?.location === "instance") {
      resizeBattleCanvas();
      syncArena();
    }
  });
  setInterval(() => {
    if (state.player && state.characterId) {
      if (state.player.activity === "training") return;
      persist(true);
    }
  }, 3e4);
  setInterval(() => {
    if (state.player) {
      let need = false;
      if (state.player.location !== "instance") {
        const r = syncStamina(state.player);
        if (r.changed) need = true;
      }
      const vr = syncVitalsRegen(state.player);
      if (vr.changed) need = true;
      if (need) renderHero();
    }
    if (state.drawerDetail) {
      let need = false;
      const r = syncStamina(state.drawerDetail);
      if (r.changed) need = true;
      const vr = syncVitalsRegen(state.drawerDetail);
      if (vr.changed) need = true;
      if (need) renderDrawer();
    }
  }, 2e3);
  const flushIdleKeepalive = () => {
    if (!state.player || !state.characterId || !getToken()) return;
    try {
      pulseIdleProgress({ quiet: true, forceHuntOffline: true });
      embedSessionsOnPlayer();
      writeIdleDraft();
      const body = JSON.stringify({
        player: state.player,
        zoneKills: state.instanceKills || 0
      });
      const url = `/api/characters/${state.characterId}/save`;
      const token = getToken();
      if (navigator.sendBeacon) {
        const blob = new Blob([body], { type: "application/json" });
      }
      fetch(url, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body,
        keepalive: true
      }).catch(() => {
      });
    } catch {
    }
  };
  window.addEventListener("beforeunload", flushIdleKeepalive);
  window.addEventListener("pagehide", flushIdleKeepalive);
  document.addEventListener("visibilitychange", () => {
    if (!state.player || !state.characterId) return;
    if (document.hidden) {
      pulseIdleProgress({ quiet: true });
      writeIdleDraft();
      if (state.player.activity !== "training") {
        persist(true);
      }
      return;
    }
    const { trainMsg, huntMsg } = applyIdleOfflineProgress();
    if (state.player.location === "instance" && state.player.currentHuntId) {
      if (el.instanceView?.classList.contains("hidden")) {
        resumeHuntIfNeeded();
      } else {
        markHuntOfflineClock(state.player);
      }
      state.lastTick = performance.now();
    }
    if (state.player.activity === "training" && state.player.trainSkillKey && !state.trainTickTimer) {
      updateTrainUi();
    }
    renderAll();
    if (state.player.activity !== "training") {
      persist(true);
    }
    if (huntMsg) toast(huntMsg);
    if (trainMsg) toast(trainMsg);
  });
  setInterval(() => {
    if (!state.player || !state.characterId) return;
    if (document.hidden) {
      writeIdleDraft();
      return;
    }
    if (state.trainTickTimer && state.player.activity === "training") return;
    const idle = pulseIdleProgress({ quiet: true });
    if (idle.changed) {
      renderHero();
      writeIdleDraft();
      if (state.player.activity !== "training") {
        if (Math.random() < 0.15) persist(true);
      }
    }
  }, 1e3);
}
async function boot() {
  clearLocalLegacy();
  bindAuth();
  bindGameEvents();
  renderClassCards();
  startPreviewLoop();
  selectClass("warrior");
  try {
    const h = await health();
    el.serverStatus.textContent = `Servidor online \xB7 v${h.version}`;
    el.serverStatus.classList.add("ok");
  } catch {
    el.serverStatus.textContent = "Servidor offline \u2014 npm start";
    el.serverStatus.classList.add("err");
  }
  setLoading(true, "Sess\xE3o\u2026");
  try {
    if (await trySession()) {
      await openCharacterList({ clearActive: false });
      let resumeId = getActiveCharacterId();
      if (!resumeId) {
        try {
          const raw = localStorage.getItem(IDLE_DRAFT_KEY);
          if (raw) resumeId = Number(JSON.parse(raw).characterId) || null;
        } catch {
        }
      }
      if (resumeId && state.characters.some((c) => Number(c.id) === Number(resumeId))) {
        await playCharacter(resumeId);
      }
    } else showScreen("auth");
  } finally {
    setLoading(false);
  }
}
boot();
//# sourceMappingURL=main.js.map
