/**
 * Hunts = INSTÂNCIAS.
 * Entra, farm, sai. Liberadas por level (estilo progressão Tibia iniciante).
 *
 * monsters[]: pool de spawn (1+ tipos). weight = chance relativa.
 * monsterId/monsterLevel: legado / fallback.
 */
export const HUNTS = [
  {
    id: "rats",
    name: "Porão dos Ratos",
    icon: "🐀",
    reqLevel: 1,
    monsterId: "rat",
    monsterLevel: 1,
    monsters: [
      { id: "rat", level: 1, weight: 4 },
      { id: "bug", level: 1, weight: 1 },
    ],
    description: "Porão de madeira e pedra. Ratos e algum inseto.",
    color: "#6b5b4b",
    xpBonus: 1,
    bg: "rats",
  },
  {
    id: "bugs",
    name: "Toca dos Insetos",
    icon: "🐛",
    reqLevel: 3,
    monsterId: "bug",
    monsterLevel: 3,
    monsters: [
      { id: "bug", level: 3, weight: 4 },
      { id: "rat", level: 2, weight: 2 },
    ],
    description: "Caverna úmida com ninhos e musgo.",
    color: "#4a6b3a",
    xpBonus: 1,
    bg: "bugs",
  },
  {
    id: "trolls",
    name: "Caverna dos Trolls",
    icon: "👹",
    reqLevel: 8,
    monsterId: "troll",
    monsterLevel: 8,
    monsters: [
      { id: "troll", level: 8, weight: 4 },
      { id: "rat", level: 5, weight: 1 },
    ],
    description: "Caverna de pedra com ossos e tochas.",
    color: "#5a4a3a",
    xpBonus: 1.05,
    bg: "trolls",
  },
  {
    id: "rotworms",
    name: "Túneis de Rotworm",
    icon: "🪱",
    reqLevel: 8,
    monsterId: "rotworm",
    monsterLevel: 8,
    monsters: [
      { id: "rotworm", level: 8, weight: 4 },
      { id: "bug", level: 6, weight: 1 },
    ],
    description: "Túneis de terra e buracos de verme.",
    color: "#3a4a3a",
    xpBonus: 1.1,
    bg: "rotworms",
  },
  {
    id: "minotaurs",
    name: "Fortaleza Minotauro",
    icon: "🐂",
    reqLevel: 12,
    monsterId: "minotaur",
    monsterLevel: 12,
    monsters: [
      { id: "minotaur", level: 12, weight: 4 },
      { id: "orc", level: 11, weight: 1 },
    ],
    description: "Pátio de pedra do labirinto minotauro.",
    color: "#4a3a2a",
    xpBonus: 1.1,
    bg: "minotaurs",
  },
  {
    id: "orcs",
    name: "Acampamento Orc",
    icon: "👺",
    reqLevel: 16,
    monsterId: "orc",
    monsterLevel: 16,
    monsters: [
      { id: "orc", level: 16, weight: 4 },
      { id: "troll", level: 12, weight: 1 },
    ],
    description: "Acampamento de guerra com fogueiras e estacas.",
    color: "#3a5a2a",
    xpBonus: 1.15,
    bg: "orcs",
  },
  {
    id: "dragons",
    name: "Covil do Dragão",
    icon: "🐉",
    reqLevel: 25,
    monsterId: "dragon",
    monsterLevel: 25,
    monsters: [
      { id: "dragon", level: 25, weight: 3 },
      { id: "minotaur", level: 18, weight: 1 },
    ],
    description: "Rocha vulcânica e lava. Perigo real.",
    color: "#5a2020",
    xpBonus: 1.2,
    bg: "dragons",
  },
];

export function getHunt(id) {
  return HUNTS.find((h) => h.id === id) || null;
}

export function isHuntUnlocked(hunt, playerLevel) {
  if (!hunt) return false;
  const need = Number(hunt.reqLevel) || 1;
  return (Number(playerLevel) || 1) >= need;
}

/** Level mínimo da hunt (UI / gates). */
export function getHuntMinLevel(hunt) {
  if (!hunt) return 1;
  return Math.max(1, Number(hunt.reqLevel) || 1);
}

/**
 * Poções grátis (cost 0) só valem em hunts com reqLevel ≤ FREE_POTION_MAX_HUNT_LEVEL.
 * Em Fortaleza Minotauro (12)+ e hunts maiores → precisa comprar potes.
 */
export const FREE_POTION_MAX_HUNT_LEVEL = 8;

export function huntAllowsFreePotions(hunt) {
  if (!hunt) return true; // hub / fora de hunt
  return getHuntMinLevel(hunt) <= FREE_POTION_MAX_HUNT_LEVEL;
}

/** Pool de monstros da hunt (sempre array). */
export function getHuntMonsterPool(hunt) {
  if (!hunt) return [];
  if (Array.isArray(hunt.monsters) && hunt.monsters.length) {
    return hunt.monsters.map((m) => ({
      id: m.id,
      level: m.level ?? hunt.monsterLevel ?? 1,
      weight: Math.max(1, Number(m.weight) || 1),
    }));
  }
  if (hunt.monsterId) {
    return [
      {
        id: hunt.monsterId,
        level: hunt.monsterLevel ?? 1,
        weight: 1,
      },
    ];
  }
  return [];
}

/** Escolhe monstro do pool (weight). */
export function pickHuntMonster(hunt) {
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
