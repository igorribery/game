/**
 * Formação de party na hunt (preparado p/ até 4 chars estilo Tibia).
 *
 * Layout mental (Y cresce “pra baixo” / mais perto da câmera):
 *
 *        [mobs no ring 8 SQM]
 *              KNIGHT (tank)     ← centro do box / pull
 *         MAGE_L          MAGE_R ← casters laterais (longe)
 *              BACKLINE          ← paladin / 4º (distância)
 *
 * Hoje: 1 personagem sempre no slot "tank".
 * Futuro: assignFormation(party) coloca warrior no tank, mages atrás.
 */

export const PARTY_MAX = 4;

export type FormationRole = "melee" | "ranged" | "hybrid";

export type FormationSlot = {
  id: "tank" | "support_l" | "support_r" | "backline";
  /** offset relativo ao centro do pull (em “tiles” de formação) */
  dx: number;
  dy: number;
  role: FormationRole;
  /** classes preferidas (só hint de auto-assign futuro) */
  prefer: string[];
};

/**
 * Slots de party — tank = (0,0) = centro do box de monstro.
 * dy > 0 = mais “atrás” / longe do pull (casters).
 */
export const FORMATION_SLOTS: FormationSlot[] = [
  {
    id: "tank",
    dx: 0,
    dy: 0,
    role: "melee",
    prefer: ["warrior"],
  },
  {
    id: "support_l",
    dx: -1.55,
    dy: 1.15,
    role: "ranged",
    prefer: ["mage", "druid"],
  },
  {
    id: "support_r",
    dx: 1.55,
    dy: 1.15,
    role: "ranged",
    prefer: ["mage", "druid"],
  },
  {
    id: "backline",
    dx: 0,
    dy: 1.65,
    role: "hybrid",
    prefer: ["paladin", "mage", "druid"],
  },
];

export type PartyMemberView = {
  /** player state */
  player: any;
  /** índice em FORMATION_SLOTS */
  slotIndex: number;
  /** true se é o personagem “ativo” da UI */
  isActive?: boolean;
};

/** Auto-assign futuro: warrior → tank, mages → supports, resto → backline. */
export function assignFormationSlots(members: any[]): PartyMemberView[] {
  const list = (members || []).slice(0, PARTY_MAX);
  if (!list.length) return [];

  const used = new Set<number>();
  const out: PartyMemberView[] = [];

  const takeSlot = (pred: (s: FormationSlot) => boolean) => {
    const i = FORMATION_SLOTS.findIndex((s, idx) => !used.has(idx) && pred(s));
    if (i < 0) {
      const j = FORMATION_SLOTS.findIndex((_, idx) => !used.has(idx));
      return j;
    }
    return i;
  };

  // 1) tanks
  for (const p of list.filter((m) => m.classId === "warrior")) {
    const i = takeSlot((s) => s.id === "tank" || s.role === "melee");
    if (i < 0) break;
    used.add(i);
    out.push({ player: p, slotIndex: i });
  }
  // 2) mages/druids laterais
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
  // 3) resto
  for (const p of list) {
    if (out.some((o) => o.player === p)) continue;
    const i = takeSlot(() => true);
    if (i < 0) break;
    used.add(i);
    out.push({ player: p, slotIndex: i });
  }

  return out;
}

/** Se só 1 char: sempre tank (centro do pull). */
export function soloFormation(player: any): PartyMemberView[] {
  if (!player) return [];
  return [{ player, slotIndex: 0, isActive: true }];
}
