/**
 * Hunts = Instâncias de caça.
 *
 * 3 Categorias (ícone + tag):
 *   🔴 XP Hunt  — muito XP, quase zero gold (monstros com gold baixo)
 *   🟡 Balanced — XP e gold medianos
 *   🟢 Gold Hunt — muito gold, quase zero XP (monstros com gold alto, XP baixo)
 *
 * Balanceado para:
 *   - Solo (todas as vocações)
 *   - PT x4 (Knight + Paladin + Sorcerer + Druid)
 *   - Bônus de XP por membro da party (+20% cada extra, máx +60%)
 *   - Elementos variados: cada hunt tem fraquezas/resistências
 *
 * Progressão level 1 → 200+ com saltos a cada ~5-10 níveis.
 */

export type HuntMonsterPool = { id: string; level: number; weight: number };

export type HuntDef = {
  id: string;
  name: string;
  icon: string;
  reqLevel: number;
  monsterId?: string;
  monsterLevel?: number;
  monsters: HuntMonsterPool[];
  description: string;
  color: string;
  /** Multiplicador de XP base da hunt (antes de stamina/conta) */
  xpBonus: number;
  /** Multiplicador de gold */
  goldBonus?: number;
  bg: string;
  /** Categoria visual */
  category: "xp" | "balanced" | "gold";
  /** Dica de elemento dominante */
  elementTip?: string;
};

export const HUNTS: HuntDef[] = [

  // ═══════════════════════════════════════════
  // 🔴 XP HUNTS — Muito XP, pouco gold
  // ═══════════════════════════════════════════

  {
    id: "rats", name: "Porão dos Ratos", icon: "🐀", reqLevel: 1,
    monsters: [{ id: "rat", level: 1, weight: 4 }, { id: "bug", level: 1, weight: 1 }],
    description: "Porão iniciante. Ratos e insetos. Perfeito para level 1–5.",
    color: "#6b5b4b", xpBonus: 1.0, bg: "rats", category: "xp",
    elementTip: "🧊 Gelo e 💀 Death fortes. ☠️ Poison fraco.",
  },
  {
    id: "slime_cave", name: "Caverna dos Slimes", icon: "🟢", reqLevel: 4,
    monsters: [{ id: "slime", level: 4, weight: 4 }, { id: "bug", level: 3, weight: 1 }],
    description: "Slimes e insetos. Fogo arrasa tudo. XP rápido, gold zero.",
    color: "#3a8a3a", xpBonus: 1.15, bg: "bugs", category: "xp",
    elementTip: "🔥 Fogo derrete slimes (115%). ☠️ Poison inútil.",
  },
  {
    id: "ghoul_cemetery", name: "Cemitério dos Ghouls", icon: "🧟", reqLevel: 12,
    monsters: [{ id: "ghoul", level: 12, weight: 4 }, { id: "skeleton", level: 10, weight: 2 }],
    description: "Ghouls e esqueletos. Holy e fire dominam. XP alto, gold zerado.",
    color: "#4a4a3a", xpBonus: 1.25, bg: "trolls", category: "xp",
    elementTip: "✨ Holy (120%) e 🔥 Fire (105%). ☠️ Death/Poison inútil.",
  },
  {
    id: "ghost_house", name: "Mansão Assombrada", icon: "👻", reqLevel: 25,
    monsters: [{ id: "ghost", level: 25, weight: 4 }, { id: "ghoul", level: 20, weight: 1 }],
    description: "Fantasmas e ghouls. Só holy funciona bem. XP excelente, gold quase zero.",
    color: "#6a6a8a", xpBonus: 1.3, bg: "rotworms", category: "xp",
    elementTip: "✨ Holy essencial (120–130%). ⚔️ Físico inútil (0%).",
  },
  {
    id: "wyvern_peak", name: "Pico dos Wyverns", icon: "🦇", reqLevel: 38,
    monsters: [{ id: "wyvern", level: 38, weight: 4 }, { id: "dragon", level: 32, weight: 1 }],
    description: "Wyverns elétricos. Gelo domina. XP muito alto, gold baixo.",
    color: "#5a6a8a", xpBonus: 1.25, bg: "dragons", category: "xp",
    elementTip: "🧊 Ice forte (110%). ⚡ Energy inútil (0%).",
  },
  {
    id: "serpent_swamp", name: "Pântano das Serpentes", icon: "🐍", reqLevel: 50,
    monsters: [{ id: "serpent", level: 50, weight: 4 }, { id: "wyvern", level: 44, weight: 1 }],
    description: "Serpentes peçonhentas. Energy domina. XP altíssimo, gold baixo.",
    color: "#3a5a2a", xpBonus: 1.35, bg: "minotaurs", category: "xp",
    elementTip: "⚡ Energy forte (110%). ☠️ Poison inútil (0%). 🧊 Ice fraco (80%).",
  },
  {
    id: "necromancer_tower", name: "Torre dos Necromantes", icon: "🧙", reqLevel: 60,
    monsters: [{ id: "necromancer", level: 60, weight: 4 }, { id: "ghost", level: 50, weight: 1 }],
    description: "Necromantes cultistas. Holy obrigatório. XP absurdo.",
    color: "#4a2a5a", xpBonus: 1.4, bg: "orcs", category: "xp",
    elementTip: "✨ Holy extremo (130%). ☠️ Death inútil (0%). ⚔️ Físico levemente resistido.",
  },
  {
    id: "phoenix_lair", name: "Ninho da Fênix", icon: "🔥", reqLevel: 85,
    monsters: [{ id: "phoenix", level: 85, weight: 4 }, { id: "necromancer", level: 75, weight: 1 }],
    description: "Fênix ardentes. Gelo derrete. XP celestial, gold mínimo.",
    color: "#8a3a2a", xpBonus: 1.45, bg: "dragons", category: "xp",
    elementTip: "🧊 Ice extremo (120%). 🔥 Fire inútil (0%).",
  },
  {
    id: "spectre_abyss", name: "Abismo dos Spectres", icon: "👁️", reqLevel: 115,
    monsters: [{ id: "spectre", level: 115, weight: 4 }, { id: "warlock", level: 105, weight: 1 }],
    description: "Spectres etéreos. Apenas holy funciona. XP máximo, gold quase zero.",
    color: "#3a2a5a", xpBonus: 1.5, bg: "orcs", category: "xp",
    elementTip: "✨ Holy obrigatório (130%). ⚔️ Físico/☠️ Death inútil (0%).",
  },
  {
    id: "lich_crypt", name: "Cripta do Lich", icon: "☠️", reqLevel: 155,
    monsters: [{ id: "lich", level: 155, weight: 4 }, { id: "spectre", level: 140, weight: 1 }],
    description: "Lich ancião + spectres. Holy supremo. Top XP do jogo.",
    color: "#2a2a4a", xpBonus: 1.55, bg: "dragons", category: "xp",
    elementTip: "✨ Holy devastador (150%). ⚔️ Físico/☠️ Death/☠️ Poison inútil.",
  },

  // ═══════════════════════════════════════════
  // 🟢 GOLD HUNTS — Muito gold, pouco XP
  // ═══════════════════════════════════════════

  {
    id: "treasure_cave", name: "Caverna do Tesouro", icon: "💎", reqLevel: 8,
    monsters: [{ id: "troll", level: 8, weight: 3 }, { id: "orc", level: 7, weight: 1 }],
    description: "Trolls e orcs carregam moedas. Gold bom para o level.",
    color: "#8a7a2a", xpBonus: 0.7, goldBonus: 1.5, bg: "trolls", category: "gold",
    elementTip: "💀 Death forte (110%). ⚡ Energy resistido (85%).",
  },
  {
    id: "mummy_tomb", name: "Tumba das Múmias", icon: "🧻", reqLevel: 22,
    monsters: [{ id: "mummy", level: 22, weight: 4 }, { id: "skeleton", level: 18, weight: 1 }],
    description: "Múmias carregam ouro ancestral. Holy e fire necessários.",
    color: "#8a7a4a", xpBonus: 0.65, goldBonus: 1.8, bg: "rotworms", category: "gold",
    elementTip: "🔥 Fire (115%) e ✨ Holy (120%). ☠️ Death/Poison inútil.",
  },
  {
    id: "dwarf_mines", name: "Minas dos Anões", icon: "⛏️", reqLevel: 50,
    monsters: [{ id: "dwarf_guard", level: 50, weight: 4 }, { id: "cyclops", level: 44, weight: 1 }],
    description: "Anões guardam ouro nas minas. Defesa alta — precisa de skill.",
    color: "#6a6a4a", xpBonus: 0.7, goldBonus: 1.7, bg: "minotaurs", category: "gold",
    elementTip: "⚔️ Físico resistido (85%). Use elementos ou magia pura.",
  },
  {
    id: "cyclops_ruins", name: "Ruínas dos Ciclopes", icon: "👁️", reqLevel: 38,
    monsters: [{ id: "cyclops", level: 38, weight: 4 }, { id: "orc", level: 30, weight: 1 }],
    description: "Ciclopes guardam tesouros. Gold consistente, XP baixo.",
    color: "#7a6a3a", xpBonus: 0.7, goldBonus: 1.6, bg: "orcs", category: "gold",
    elementTip: "🔥/🧊 Leve resistência (95%). Use death ou energy.",
  },
  {
    id: "dark_keep", name: "Fortaleza Negra", icon: "⚫", reqLevel: 85,
    monsters: [{ id: "dark_knight", level: 85, weight: 4 }, { id: "vampire", level: 75, weight: 1 }],
    description: "Cavaleiros negros carregam ouro. Holy necessário.",
    color: "#2a2a3a", xpBonus: 0.6, goldBonus: 2.0, bg: "orcs", category: "gold",
    elementTip: "✨ Holy forte (120%). ☠️ Death inútil (0%). ⚔️ Físico resistido (90%).",
  },
  {
    id: "frost_forge", name: "Forja de Gelo", icon: "🧊", reqLevel: 115,
    monsters: [{ id: "frost_giant", level: 115, weight: 4 }, { id: "dark_knight", level: 100, weight: 1 }],
    description: "Gigantes de gelo forjam ouro puro. Fire domina, gold máximo.",
    color: "#4a6a8a", xpBonus: 0.55, goldBonus: 2.2, bg: "dragons", category: "gold",
    elementTip: "🔥 Fire devastador (120%). 🧊 Ice inútil (0%).",
  },
  {
    id: "abomination_pit", name: "Poço das Abominações", icon: "👾", reqLevel: 155,
    monsters: [{ id: "abomination", level: 155, weight: 4 }, { id: "frost_giant", level: 140, weight: 1 }],
    description: "Abominações absorveram tesouros. Fire + físico. Gold supremo.",
    color: "#4a3a5a", xpBonus: 0.5, goldBonus: 2.5, bg: "dragons", category: "gold",
    elementTip: "🔥 Fire forte (115%). ⚔️ Físico resistido (70%). ☠️ Poison inútil (0%).",
  },

  // ═══════════════════════════════════════════
  // 🟡 BALANCED HUNTS — XP e gold equilibrados
  // ═══════════════════════════════════════════

  {
    id: "bugs", name: "Toca dos Insetos", icon: "🐛", reqLevel: 3,
    monsters: [{ id: "bug", level: 3, weight: 4 }, { id: "rat", level: 2, weight: 2 }],
    description: "Caverna úmida. Insetos e ratos. Balanceado para iniciantes.",
    color: "#4a6b3a", xpBonus: 1.0, bg: "bugs", category: "balanced",
    elementTip: "🔥 Fire forte (110%). ☠️ Poison inútil (0%).",
  },
  {
    id: "trolls", name: "Caverna dos Trolls", icon: "👹", reqLevel: 8,
    monsters: [{ id: "troll", level: 8, weight: 4 }, { id: "rat", level: 5, weight: 1 }],
    description: "Trolls e ratos. Bom equilíbrio XP/gold no começo.",
    color: "#5a4a3a", xpBonus: 1.05, bg: "trolls", category: "balanced",
    elementTip: "💀 Death forte (110%). ⚡ Energy resistido (85%).",
  },
  {
    id: "rotworms", name: "Túneis de Rotworm", icon: "🪱", reqLevel: 8,
    monsters: [{ id: "rotworm", level: 8, weight: 4 }, { id: "bug", level: 6, weight: 1 }],
    description: "Túneis de vermes. XP razoável, gold ok.",
    color: "#3a4a3a", xpBonus: 1.1, bg: "rotworms", category: "balanced",
    elementTip: "🔥 Fire levemente forte (105%).",
  },
  {
    id: "skeleton_crypt", name: "Cripta dos Esqueletos", icon: "💀", reqLevel: 10,
    monsters: [{ id: "skeleton", level: 10, weight: 4 }, { id: "troll", level: 8, weight: 1 }],
    description: "Esqueletos nas catacumbas. Holy arrasa.",
    color: "#5a5a5a", xpBonus: 1.1, bg: "trolls", category: "balanced",
    elementTip: "✨ Holy forte (120%). ☠️ Death/Poison inútil (0%).",
  },
  {
    id: "minotaurs", name: "Fortaleza Minotauro", icon: "🐂", reqLevel: 15,
    monsters: [{ id: "minotaur", level: 15, weight: 4 }, { id: "orc", level: 13, weight: 1 }],
    description: "Labirinto minotauro. XP e gold equilibrados.",
    color: "#4a3a2a", xpBonus: 1.1, bg: "minotaurs", category: "balanced",
    elementTip: "💀 Death forte (105%). 🔥 Fire resistido (80%).",
  },
  {
    id: "orcs", name: "Acampamento Orc", icon: "👺", reqLevel: 20,
    monsters: [{ id: "orc", level: 20, weight: 4 }, { id: "troll", level: 15, weight: 1 }],
    description: "Orcs em guerra. Gold bom, XP razoável.",
    color: "#3a5a2a", xpBonus: 1.15, bg: "orcs", category: "balanced",
    elementTip: "⚡ Energy resistido (80%). Use físico ou death.",
  },
  {
    id: "dragons", name: "Covil do Dragão", icon: "🐉", reqLevel: 30,
    monsters: [{ id: "dragon", level: 30, weight: 3 }, { id: "minotaur", level: 24, weight: 1 }],
    description: "Rocha vulcânica. Dragões guardam tesouros. Boss fight!",
    color: "#5a2020", xpBonus: 1.2, bg: "dragons", category: "balanced",
    elementTip: "🧊 Ice forte (110%). 🔥 Fire inútil (0%). ⚡ Energy resistido (80%).",
  },
  {
    id: "vampire_castle", name: "Castelo dos Vampiros", icon: "🧛", reqLevel: 38,
    monsters: [{ id: "vampire", level: 38, weight: 4 }, { id: "mummy", level: 32, weight: 1 }],
    description: "Vampiros e múmias. Holy domina. XP e gold muito bons.",
    color: "#5a2a3a", xpBonus: 1.2, bg: "orcs", category: "balanced",
    elementTip: "✨ Holy extremo (130%). 🔥 Fire forte (110%). ☠️ Death/Poison inútil.",
  },
  {
    id: "behemoth_valley", name: "Vale dos Behemoths", icon: "🦍", reqLevel: 60,
    monsters: [{ id: "behemoth", level: 60, weight: 4 }, { id: "cyclops", level: 50, weight: 1 }],
    description: "Behemoths gigantes. Muito HP, XP e gold consistentes.",
    color: "#5a4a2a", xpBonus: 1.15, bg: "minotaurs", category: "balanced",
    elementTip: "✨/🧊 Leve resistência (90%). Use físico ou death.",
  },
  {
    id: "hydra_mountain", name: "Montanha das Hydras", icon: "🐉", reqLevel: 80,
    monsters: [{ id: "hydra", level: 80, weight: 3 }, { id: "behemoth", level: 70, weight: 1 }],
    description: "Hydras cospem fogo. Gelo essencial. Boss — XP e gold altos.",
    color: "#5a3a1a", xpBonus: 1.25, bg: "dragons", category: "balanced",
    elementTip: "🧊 Ice forte (110%). 🔥 Fire inútil (0%).",
  },
  {
    id: "demon_forge", name: "Forja Demoníaca", icon: "😈", reqLevel: 95,
    monsters: [{ id: "demon", level: 95, weight: 3 }, { id: "hydra", level: 85, weight: 1 }],
    description: "Demônios do inferno. Holy obrigatório. XP e gold excelentes.",
    color: "#6a1a1a", xpBonus: 1.3, bg: "dragons", category: "balanced",
    elementTip: "✨ Holy devastador (130%). 🔥 Fire inútil (0%). 🧊 Ice resistido (85%).",
  },
  {
    id: "draken_lair", name: "Covil dos Drakens", icon: "🦎", reqLevel: 115,
    monsters: [{ id: "draken", level: 115, weight: 4 }, { id: "demon", level: 105, weight: 1 }],
    description: "Drakens cospem fogo. Gelo + holy. XP e gold top.",
    color: "#4a2a1a", xpBonus: 1.3, bg: "dragons", category: "balanced",
    elementTip: "🧊 Ice forte (115%). 🔥 Fire inútil (0%).",
  },
  {
    id: "warlock_sanctum", name: "Santuário dos Warlocks", icon: "🔮", reqLevel: 125,
    monsters: [{ id: "warlock", level: 125, weight: 4 }, { id: "draken", level: 110, weight: 1 }],
    description: "Warlocks canalizam energia. Físico e death necessários.",
    color: "#3a2a5a", xpBonus: 1.25, bg: "orcs", category: "balanced",
    elementTip: "⚡ Energy inútil (0%). Use físico, death ou holy.",
  },
  {
    id: "archdemon_throne", name: "Trono do Archdemon", icon: "👿", reqLevel: 165,
    monsters: [{ id: "archdemon", level: 165, weight: 3 }, { id: "demon", level: 150, weight: 2 }],
    description: "Archdemon reina aqui. Holy supremo. Boss final — XP e gold máximos.",
    color: "#3a1010", xpBonus: 1.35, bg: "dragons", category: "balanced",
    elementTip: "✨ Holy extremo (140%). 🔥 Fire inútil (0%). 🧊 Ice resistido (80%).",
  },
  {
    id: "elder_dragon_peak", name: "Pico do Dragão Ancião", icon: "🐲", reqLevel: 175,
    monsters: [{ id: "elder_dragon", level: 175, weight: 3 }, { id: "archdemon", level: 160, weight: 1 }],
    description: "Dragão ancião guarda tesouros eternos. Top balance.",
    color: "#5a3010", xpBonus: 1.3, bg: "dragons", category: "balanced",
    elementTip: "🧊 Ice forte (120%). 🔥 Fire inútil (0%). ⚡ Energy resistido (75%).",
  },
  {
    id: "celestial_citadel", name: "Cidadela Celestial", icon: "⚜️", reqLevel: 195,
    monsters: [{ id: "celestial_guard", level: 195, weight: 4 }, { id: "elder_dragon", level: 185, weight: 1 }],
    description: "Guardas celestiais protegem relíquias. Death domina. XP e gold supremos.",
    color: "#8a8a4a", xpBonus: 1.35, bg: "dragons", category: "balanced",
    elementTip: "💀 Death forte (120%). ✨ Holy inútil (0%).",
  },
];

// ===== Helpers =====

export function getHunt(id: string | null | undefined): HuntDef | null {
  if (!id) return null;
  return HUNTS.find((h) => h.id === id) || null;
}

export function isHuntUnlocked(hunt: HuntDef | null | undefined, playerLevel: number): boolean {
  if (!hunt) return false;
  return (Number(playerLevel) || 1) >= (Number(hunt.reqLevel) || 1);
}

export function getHuntMinLevel(hunt: HuntDef | null | undefined): number {
  if (!hunt) return 1;
  return Math.max(1, Number(hunt.reqLevel) || 1);
}

export const FREE_POTION_MAX_HUNT_LEVEL = 8;

export function huntAllowsFreePotions(hunt: HuntDef | null | undefined): boolean {
  if (!hunt) return true;
  return getHuntMinLevel(hunt) <= FREE_POTION_MAX_HUNT_LEVEL;
}

export function getHuntMonsterPool(hunt: HuntDef | null | undefined): HuntMonsterPool[] {
  if (!hunt) return [];
  if (Array.isArray(hunt.monsters) && hunt.monsters.length) {
    return hunt.monsters.map((m) => ({
      id: m.id,
      level: m.level ?? hunt.monsterLevel ?? 1,
      weight: Math.max(1, Number(m.weight) || 1),
    }));
  }
  if (hunt.monsterId) {
    return [{ id: hunt.monsterId, level: hunt.monsterLevel ?? 1, weight: 1 }];
  }
  return [];
}

export function pickHuntMonster(hunt: HuntDef | null | undefined): HuntMonsterPool | null {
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

/** Filtra hunts por categoria para UI. */
export function huntsByCategory(category: "xp" | "balanced" | "gold"): HuntDef[] {
  return HUNTS.filter((h) => h.category === category);
}

/** Hunts liberadas para um level (ordenadas por reqLevel). */
export function availableHunts(playerLevel: number): HuntDef[] {
  return HUNTS
    .filter((h) => isHuntUnlocked(h, playerLevel))
    .sort((a, b) => (a.reqLevel || 1) - (b.reqLevel || 1));
}
