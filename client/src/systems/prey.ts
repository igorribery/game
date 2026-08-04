/**
 * Prey System — Bônus em tipo de monstro (Tibia-like).
 *
 * O jogador escolhe um "prey" (tipo de monstro).
 * Duração: 2h de hunt ativa.
 * Bônus: +10% XP contra aquele monstro.
 *
 * Reroll: 30 min cooldown, troca o monstro alvo.
 */

export type PreyTarget = {
  monsterId: string;
  monsterName: string;
  monsterIcon: string;
  bonusPct: number;
  startedAt: number; // ms timestamp
  durationMs: number; // 2h = 7_200_000
};

export const PREY_DEFAULT_DURATION_MS = 2 * 60 * 60 * 1000; // 2 horas
export const PREY_DEFAULT_BONUS_PCT = 10; // 10%
export const PREY_REROLL_COOLDOWN_MS = 30 * 60 * 1000; // 30 min

/** Lista de monstros elegíveis para prey (todos). */
export function preyEligibleMonsters(): { id: string; name: string; icon: string }[] {
  // Import lazy — evitamos dependência circular
  try {
    const { MONSTER_TEMPLATES } = require("../data/monsters");
    return Object.values(MONSTER_TEMPLATES).map((t: any) => ({
      id: t.id,
      name: t.name,
      icon: t.icon || "💀",
    }));
  } catch {
    return [];
  }
}

/** Sorteia um monstro aleatório para prey. */
export function rollPreyTarget(): PreyTarget | null {
  const pool = preyEligibleMonsters();
  if (!pool.length) return null;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  return {
    monsterId: pick.id,
    monsterName: pick.name,
    monsterIcon: pick.icon,
    bonusPct: PREY_DEFAULT_BONUS_PCT,
    startedAt: Date.now(),
    durationMs: PREY_DEFAULT_DURATION_MS,
  };
}

/** Verifica se o prey ainda está ativo. */
export function isPreyActive(prey: PreyTarget | null | undefined): boolean {
  if (!prey) return false;
  return Date.now() - prey.startedAt < prey.durationMs;
}

/** Tempo restante formatado. */
export function preyTimeLeft(prey: PreyTarget | null | undefined): string {
  if (!prey || !isPreyActive(prey)) return "—";
  const left = Math.max(0, prey.durationMs - (Date.now() - prey.startedAt));
  const m = Math.floor(left / 60000);
  const s = Math.floor((left % 60000) / 1000);
  if (m >= 60) {
    const h = Math.floor(m / 60);
    return `${h}h ${m % 60}m`;
  }
  if (m > 0) return `${m}m`;
  return `${s}s`;
}

/** Tempo restante em ms. */
export function preyTimeLeftMs(prey: PreyTarget | null | undefined): number {
  if (!prey || !isPreyActive(prey)) return 0;
  return Math.max(0, prey.durationMs - (Date.now() - prey.startedAt));
}

/**
 * Calcula bônus de XP do prey para um monstro.
 * @returns multiplicador de XP (1.0 = sem bônus, 1.10 = +10%)
 */
export function preyXpMult(prey: PreyTarget | null | undefined, monsterTemplateId: string): number {
  if (!prey || !isPreyActive(prey)) return 1.0;
  if (prey.monsterId !== monsterTemplateId) return 1.0;
  return 1.0 + prey.bonusPct / 100;
}

/** Verifica se pode dar reroll (30 min desde início). */
export function canRerollPrey(prey: PreyTarget | null | undefined): boolean {
  if (!prey) return true;
  // Pode reroll se já passou o cooldown ou prey expirou
  if (!isPreyActive(prey)) return true;
  return Date.now() - prey.startedAt >= PREY_REROLL_COOLDOWN_MS;
}

/** UI label do prey. */
export function preyLabel(prey: PreyTarget | null | undefined): string {
  if (!prey || !isPreyActive(prey)) return "Nenhum prey ativo";
  return `${prey.monsterIcon} ${prey.monsterName} · +${prey.bonusPct}% XP · ${preyTimeLeft(prey)}`;
}
