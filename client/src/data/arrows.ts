/**
 * Flechas do paladin — infinitas, custo em gold por tiro.
 * Selecionadas no hotbar de combate (não no paper doll).
 * Padrão igual às poções: grátis no início, tiers pagos depois.
 */
export type ArrowDef = {
  id: string;
  name: string;
  icon: string;
  unlockLevel: number;
  /** gold por tiro (0 = grátis) */
  cost: number;
  /** bônus de ATK somado ao arco no tiro */
  atk: number;
  desc: string;
};

export const ARROWS: Record<string, ArrowDef> = {
  arrow_0: {
    id: "arrow_0",
    name: "Flecha Simples",
    icon: "➳",
    unlockLevel: 0,
    cost: 0,
    atk: 5,
    desc: "+5 ATK. Grátis.",
  },
  arrow_8: {
    id: "arrow_8",
    name: "Flecha de Aço",
    icon: "🏹",
    unlockLevel: 8,
    cost: 2,
    atk: 12,
    desc: "+12 ATK. 2 gold/tiro.",
  },
  arrow_20: {
    id: "arrow_20",
    name: "Flecha de Obsidiana",
    icon: "🖤",
    unlockLevel: 20,
    cost: 5,
    atk: 20,
    desc: "+20 ATK. 5 gold/tiro.",
  },
};

export const ARROW_LIST = Object.values(ARROWS);

/** Flechas desbloqueadas pro nível do jogador. */
export function arrowsForLevel(playerLevel = 99): ArrowDef[] {
  return ARROW_LIST.filter((a) => playerLevel >= a.unlockLevel);
}

export function getArrow(id: string | null | undefined): ArrowDef | null {
  if (!id) return null;
  return ARROWS[id] || null;
}
