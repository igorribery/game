/** 6 raridades — pesos base de drop (somatório ~1000) */
export const RARITIES = {
  common: {
    id: "common",
    name: "Comum",
    color: "#9aa3b2",
    weight: 520,
    statMult: 1.0,
    sellMult: 1,
  },
  uncommon: {
    id: "uncommon",
    name: "Incomum",
    color: "#3dd68c",
    weight: 260,
    statMult: 1.25,
    sellMult: 2,
  },
  rare: {
    id: "rare",
    name: "Raro",
    color: "#5b8cff",
    weight: 130,
    statMult: 1.55,
    sellMult: 4,
  },
  epic: {
    id: "epic",
    name: "Épico",
    color: "#b56bff",
    weight: 60,
    statMult: 2.0,
    sellMult: 8,
  },
  legendary: {
    id: "legendary",
    name: "Lendário",
    color: "#ff9f1c",
    weight: 25,
    statMult: 2.7,
    sellMult: 16,
  },
  mythic: {
    id: "mythic",
    name: "Mítico",
    color: "#ff4d9a",
    weight: 5,
    statMult: 3.6,
    sellMult: 40,
  },
};

export const RARITY_ORDER = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legendary",
  "mythic",
];

export function rollRarity(luckBonus = 0) {
  // luckBonus reduz peso de comuns e aumenta raros levemente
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
