/**
 * Stamina estilo Tibia-like:
 * - Máximo: 12 horas (720 minutos)
 * - Em hunt: consome 1 min de stamina por 1 min real
 * - Offline / hub / treino: recupera 1 min de stamina a cada 2 min reais
 */

export const STAMINA_MAX_MINUTES = 12 * 60; // 720
export const REGEN_REAL_MS_PER_STAMINA_MIN = 2 * 60 * 1000; // 2 min real → +1 stamina
export const DRAIN_REAL_MS_PER_STAMINA_MIN = 60 * 1000; // 1 min real hunt → -1 stamina

export function ensureStaminaFields(player) {
  if (player.staminaMax == null) player.staminaMax = STAMINA_MAX_MINUTES;
  if (player.stamina == null) player.stamina = STAMINA_MAX_MINUTES;
  if (!player.staminaUpdatedAt) player.staminaUpdatedAt = Date.now();
  // activity: hunting | training | idle
  if (!player.activity) player.activity = "idle";
  return player;
}

/**
 * Aplica regeneração ou consumo desde o último timestamp.
 * Chamar ao carregar personagem, periodicamente e ao mudar de atividade.
 */
export function syncStamina(player, now = Date.now()) {
  ensureStaminaFields(player);
  const last = player.staminaUpdatedAt || now;
  const elapsed = Math.max(0, now - last);
  if (elapsed < 1000) {
    player.staminaUpdatedAt = now;
    return { changed: false, delta: 0 };
  }

  const hunting =
    player.location === "instance" || player.activity === "hunting";

  let delta = 0;
  if (hunting) {
    // drena
    const drain = Math.floor(elapsed / DRAIN_REAL_MS_PER_STAMINA_MIN);
    if (drain > 0) {
      const before = player.stamina;
      player.stamina = Math.max(0, player.stamina - drain);
      delta = player.stamina - before;
      // só avança o relógio pelos minutos consumidos
      player.staminaUpdatedAt = last + drain * DRAIN_REAL_MS_PER_STAMINA_MIN;
    } else {
      // não avança se ainda não completou 1 min (mantém fração)
      return { changed: false, delta: 0 };
    }
  } else {
    // regen offline / hub / treino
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

  // se cap/zero, zera o relógio no now para não acumular
  if (player.stamina <= 0 || player.stamina >= player.staminaMax) {
    player.staminaUpdatedAt = now;
  }

  return { changed: delta !== 0, delta };
}

/**
 * Multiplicador de XP da conta (padrão 100% = ×1.0).
 * Futuro: premium, events, party… aumentam este valor.
 *
 * Stamina NÃO mexe em XP: sem stamina não entra em hunt (canEnterHunt).
 */
export function getAccountXpMult(_player) {
  return 1.0;
}

/** @deprecated stamina não altera XP — sempre 1 */
export function getStaminaXpMult(_player) {
  return 1.0;
}

/** Mult final de XP (hoje = conta 100%). */
export function getXpBonusMult(player) {
  return getAccountXpMult(player);
}

/** Label curto: "100% XP" ou "+X% XP" se no futuro mult > 1 */
export function getXpBonusLabel(player) {
  const m = getXpBonusMult(player);
  const pct = Math.round(m * 100);
  if (m > 1.001) return `+${pct - 100}% XP`;
  if (m < 0.999) return `${pct}% XP`;
  return "100% XP";
}

/** Detalhe pro drawer / tooltip (extensível). */
export function getXpBonusBreakdown(player) {
  const acc = getAccountXpMult(player);
  const total = acc;
  return {
    account: acc,
    stamina: 1,
    total,
    totalPct: Math.round(total * 100),
    accountPct: Math.round(acc * 100),
    staminaPct: 100,
    label: getXpBonusLabel(player),
  };
}

export function formatStamina(minutes) {
  const m = Math.max(0, Math.floor(minutes || 0));
  const h = Math.floor(m / 60);
  const min = m % 60;
  return `${h}h ${String(min).padStart(2, "0")}m`;
}

export function staminaPercent(player) {
  ensureStaminaFields(player);
  return Math.max(0, Math.min(100, (player.stamina / player.staminaMax) * 100));
}

export function canEnterHunt(player) {
  ensureStaminaFields(player);
  syncStamina(player);
  return player.stamina > 0;
}

export function setActivity(player, activity) {
  syncStamina(player);
  player.activity = activity;
  if (activity === "hunting") player.location = player.location || "instance";
  player.staminaUpdatedAt = Date.now();
}
