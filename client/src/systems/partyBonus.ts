/**
 * Party XP Bonus — Estilo Tibia.
 *
 * Bônus de XP por membro da party:
 *   Solo: 100% (sem bônus)
 *   2 membros: +20% XP para todos
 *   3 membros: +40% XP para todos
 *   4 membros: +60% XP para todos
 *
 * Bônus de vocação (stacks com party size):
 *   +10% por vocação diferente na PT
 *   Máx.: +30% (4 vocações diferentes)
 *
 * Fórmula final: XP_base × (1 + partyBonus + vocationBonus)
 *
 * Também ativa "shared experience": todos recebem a mesma XP base,
 * rateado por level (player com level maior ajuda o menor).
 */

export const PARTY_MAX = 4;
export const PARTY_XP_PER_MEMBER = 0.20; // +20% por membro extra
export const PARTY_VOCATION_DIVERSITY_BONUS = 0.10; // +10% por vocação única

const ALL_VOCATIONS = ["warrior", "paladin", "mage", "druid"];

export type PartyMember = {
  characterId: number;
  name: string;
  classId: string;
  level: number;
};

/**
 * Calcula o bônus de XP da party (0.0 a 0.90 no máx.).
 * Retorna os multiplicadores separados para UI.
 */
export function calcPartyXpBonus(members: PartyMember[]): {
  count: number;
  partyMult: number;
  vocationMult: number;
  totalMult: number;
  totalPct: number;
} {
  const count = Math.max(1, Math.min(PARTY_MAX, members.length));
  const partyMult = (count - 1) * PARTY_XP_PER_MEMBER;

  // Conta vocações únicas
  const vocations = new Set(members.map((m) => m.classId));
  const uniqueVoc = Math.min(ALL_VOCATIONS.length, vocations.size);
  const vocationMult = count >= 2 ? (uniqueVoc - 1) * PARTY_VOCATION_DIVERSITY_BONUS : 0;

  const totalMult = partyMult + vocationMult;
  return {
    count,
    partyMult,
    vocationMult,
    totalMult,
    totalPct: Math.round(totalMult * 100),
  };
}

/**
 * Bônus de XP para exibição (label curto).
 */
export function partyBonusLabel(members: PartyMember[]): string {
  const b = calcPartyXpBonus(members);
  if (b.count <= 1) return "Solo";
  let label = `PT x${b.count} · +${b.totalPct}% XP`;
  if (b.vocationMult > 0) label += ` (voc +${Math.round(b.vocationMult * 100)}%)`;
  return label;
}

/**
 * Aplica bônus de party na XP.
 * @param baseXp XP base do monstro (já com hunt xpBonus)
 * @param members lista de membros da PT
 * @returns XP ajustada para cada membro
 */
export function applyPartyXp(baseXp: number, members: PartyMember[]): number {
  const b = calcPartyXpBonus(members);
  return Math.round(baseXp * (1 + b.totalMult));
}

/**
 * Rateio de XP compartilhada (Tibia shared experience).
 * Membro com level mais alto ganha menos % (mas ajuda os menores).
 * Simplificado: rateio por level² suavizado.
 */
export function sharedXpSplit(
  totalXp: number,
  members: PartyMember[],
  activeLevel: number
): number {
  if (members.length <= 1) return totalXp;

  let totalWeight = 0;
  for (const m of members) {
    totalWeight += Math.max(1, m.level);
  }

  // Cada um recebe proporcional ao seu level
  const myWeight = Math.max(1, activeLevel);
  return Math.round((totalXp * myWeight) / totalWeight);
}
