/**
 * Itens de criatura (loot material) — empilháveis no inventário.
 * Equipment NÃO empilha. Estes sim (mesmo catalogId).
 * Peso por unidade: tipicamente 0.5 – 10 oz.
 */

export type CreatureProductDef = {
  id: string;
  name: string;
  icon: string;
  /** peso por unidade (oz) */
  weight: number;
  /** valor de venda unitário (NPC multiplica por rate) */
  sell: number;
  desc: string;
};

/** Catálogo de produtos de criatura */
export const CREATURE_PRODUCTS: Record<string, CreatureProductDef> = {
  troll_skin: {
    id: "troll_skin",
    name: "Pele de Troll",
    icon: "🟫",
    weight: 1.05,
    sell: 12,
    desc: "Pele grossa de troll · usada em melhorias",
  },
  rat_tail: {
    id: "rat_tail",
    name: "Rabo de Rato",
    icon: "🐀",
    weight: 0.5,
    sell: 2,
    desc: "Rabo de rato · lixo de caçador",
  },
  bug_carapace: {
    id: "bug_carapace",
    name: "Carapaça de Bug",
    icon: "🪲",
    weight: 0.8,
    sell: 5,
    desc: "Casca de inseto · leve e rígida",
  },
  minotaur_leather: {
    id: "minotaur_leather",
    name: "Couro de Minotauro",
    icon: "🐂",
    weight: 2.5,
    sell: 25,
    desc: "Couro resistente de minotauro",
  },
  orc_tooth: {
    id: "orc_tooth",
    name: "Dente de Orc",
    icon: "🦷",
    weight: 0.6,
    sell: 8,
    desc: "Dente afiado de orc",
  },
  dragon_scale: {
    id: "dragon_scale",
    name: "Escama de Dragão",
    icon: "🐉",
    weight: 3.5,
    sell: 80,
    desc: "Escama flamejante · valiosa",
  },
  rotworm_tooth: {
    id: "rotworm_tooth",
    name: "Dente de Rotworm",
    icon: "🦴",
    weight: 0.7,
    sell: 10,
    desc: "Dente de rotworm",
  },
};

export type CreatureDrop = {
  productId: string;
  /** 0–1 */
  chance: number;
  min: number;
  max: number;
};

/**
 * Loot de criatura por monstro (templateId).
 * Chance independente do drop de equipment.
 */
export const CREATURE_LOOT_TABLE: Record<string, CreatureDrop[]> = {
  troll: [{ productId: "troll_skin", chance: 0.62, min: 1, max: 2 }],
  rat: [{ productId: "rat_tail", chance: 0.55, min: 1, max: 1 }],
  bug: [{ productId: "bug_carapace", chance: 0.5, min: 1, max: 1 }],
  minotaur: [{ productId: "minotaur_leather", chance: 0.45, min: 1, max: 1 }],
  orc: [{ productId: "orc_tooth", chance: 0.5, min: 1, max: 2 }],
  dragon: [{ productId: "dragon_scale", chance: 0.4, min: 1, max: 2 }],
  rotworm: [{ productId: "rotworm_tooth", chance: 0.48, min: 1, max: 1 }],
};

export function getCreatureProduct(id: string): CreatureProductDef | null {
  return CREATURE_PRODUCTS[id] || null;
}

export function getCreatureDropsForMonster(templateId: string): CreatureDrop[] {
  return CREATURE_LOOT_TABLE[templateId] || [];
}

export function isCreatureProduct(item: any): boolean {
  if (!item) return false;
  if (item.type === "creature_product" || item.stackable) return true;
  if (item.catalogId && CREATURE_PRODUCTS[item.catalogId]) return true;
  return false;
}

/** Instancia N unidades (stack). weight = peso unitário. */
export function instantiateCreatureProduct(productId: string, count = 1) {
  const def = CREATURE_PRODUCTS[productId];
  if (!def) throw new Error(`Produto de criatura: ${productId}`);
  const n = Math.max(1, Math.floor(count));
  return {
    uid: `cp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    name: def.name,
    icon: def.icon,
    type: "creature_product" as const,
    stackable: true,
    catalogId: def.id,
    count: n,
    /** peso por unidade */
    weight: def.weight,
    sell: def.sell,
    desc: def.desc,
  };
}

export function rollCreatureCount(min: number, max: number): number {
  const a = Math.max(1, Math.floor(min));
  const b = Math.max(a, Math.floor(max));
  return a + Math.floor(Math.random() * (b - a + 1));
}
