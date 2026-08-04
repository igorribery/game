/**
 * Bless System — Lógica de compra e proteção.
 */
import {
  BLESSINGS,
  type BlessDef,
  blessCost,
  blessDeathProtection,
  BLESS_COUNT,
} from "../data/blessings";

/** Inicializa o array de blesses ativas no player (migração). */
export function ensureBless(player: any): string[] {
  if (!Array.isArray(player.blessings)) {
    player.blessings = [];
  }
  return player.blessings;
}

/** Verifica se o player tem uma bless específica. */
export function hasBless(player: any, blessId: string): boolean {
  ensureBless(player);
  return player.blessings.includes(blessId);
}

/** Quantas blesses ativas. */
export function activeBlessCount(player: any): number {
  ensureBless(player);
  return player.blessings.length;
}

/** Lista de blesses disponíveis para compra (as que ainda NÃO tem). */
export function availableBlesses(player: any): BlessDef[] {
  ensureBless(player);
  return BLESSINGS.filter((b) => !player.blessings.includes(b.id));
}

/** Lista de blesses já compradas. */
export function purchasedBlesses(player: any): BlessDef[] {
  ensureBless(player);
  return BLESSINGS.filter((b) => player.blessings.includes(b.id));
}

/** Compra UMA bless. Retorna { ok, msg, cost }. */
export function buyBless(
  player: any,
  blessId: string
): { ok: boolean; msg: string; cost?: number } {
  ensureBless(player);

  const def = BLESSINGS.find((b) => b.id === blessId);
  if (!def) return { ok: false, msg: "Bless inválida." };

  if (player.blessings.includes(blessId)) {
    return { ok: false, msg: `${def.name} já está ativa.` };
  }

  const cost = blessCost(player.level, def);
  if (player.gold < cost) {
    return { ok: false, msg: `Ouro insuficiente. Precisa de ${cost.toLocaleString("pt-BR")} 🪙.` };
  }

  player.gold -= cost;
  player.blessings.push(blessId);
  return { ok: true, msg: `${def.icon} ${def.name} comprada!`, cost };
}

/** Compra TODAS as blesses disponíveis de uma vez. */
export function buyAllBlesses(
  player: any
): { ok: boolean; msg: string; cost?: number; count?: number } {
  ensureBless(player);

  const missing = availableBlesses(player);
  if (!missing.length) {
    return { ok: false, msg: "Todas as 7 blesses já estão ativas!" };
  }

  let total = 0;
  for (const b of missing) {
    total += blessCost(player.level, b);
  }

  if (player.gold < total) {
    return {
      ok: false,
      msg: `Ouro insuficiente. Precisa de ${total.toLocaleString("pt-BR")} 🪙 para ${missing.length} bless(es).`,
    };
  }

  player.gold -= total;
  for (const b of missing) {
    player.blessings.push(b.id);
  }

  return {
    ok: true,
    msg: `${missing.length} bless(es) comprada(s)! Proteção total ativada.`,
    cost: total,
    count: missing.length,
  };
}

/**
 * Aplica redução de bless na penalidade de morte.
 * Retorna o multiplicador de penalidade (0-1).
 * 1 = penalidade cheia (sem bless)
 * 0 = sem penalidade (full bless)
 */
export function blessDeathMultiplier(player: any): number {
  ensureBless(player);
  const prot = blessDeathProtection(player.blessings);
  return Math.max(0, 1 - prot);
}

/** Quantas blesses faltam para full protection. */
export function blessesMissing(player: any): number {
  ensureBless(player);
  return Math.max(0, BLESS_COUNT - player.blessings.length);
}

/** Se todas as 7 blesses estão ativas. */
export function hasFullBless(player: any): boolean {
  return blessesMissing(player) === 0;
}
