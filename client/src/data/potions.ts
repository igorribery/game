/**
 * Poções de uso direto (sem bag).
 * Valor fixo (range aleatório), nunca %.
 *
 * Cooldown GLOBAL (Tibia): 1s entre QUALQUER poção (HP e Mana compartilham).
 *
 * Poções grátis (cost 0): só em hunts com level mínimo ≤ 8
 * (Ratos, Insetos, Trolls, Rotworm). Em Minotauro 12+ não funcionam.
 *
 * @see Tibia — hard delay / potion cooldown ~1s
 */
import {
  FREE_POTION_MAX_HUNT_LEVEL,
  getHunt,
  huntAllowsFreePotions,
} from "./hunts";

export const POTION_GLOBAL_CD_MS = 1000;

export const POTIONS = {
  // ===== HP (3) =====
  pot_hp_0: {
    id: "pot_hp_0",
    name: "Poção de Vida Fraca",
    icon: "🧪",
    type: "hp",
    unlockLevel: 0,
    cost: 0,
    /** Só hunts com reqLevel ≤ 8 */
    freeMaxHuntLevel: FREE_POTION_MAX_HUNT_LEVEL,
    healMin: 30,
    healMax: 50,
    desc: `30–50 HP. Grátis · só hunts ≤ Lv.${FREE_POTION_MAX_HUNT_LEVEL}. CD 1s.`,
  },
  pot_hp_8: {
    id: "pot_hp_8",
    name: "Poção de Vida",
    icon: "💊",
    type: "hp",
    unlockLevel: 8,
    cost: 35,
    healMin: 70,
    healMax: 140,
    desc: "70–140 HP. 35 gold. Qualquer hunt. CD 1s.",
  },
  pot_hp_16: {
    id: "pot_hp_16",
    name: "Poção de Vida Forte",
    icon: "❤️‍🩹",
    type: "hp",
    unlockLevel: 16,
    cost: 80,
    healMin: 150,
    healMax: 250,
    desc: "150–250 HP. 80 gold. Qualquer hunt. CD 1s.",
  },
  // ===== MANA (3) =====
  pot_mana_0: {
    id: "pot_mana_0",
    name: "Poção de Mana Fraca",
    icon: "💙",
    type: "mana",
    unlockLevel: 0,
    cost: 0,
    freeMaxHuntLevel: FREE_POTION_MAX_HUNT_LEVEL,
    manaMin: 20,
    manaMax: 35,
    desc: `20–35 Mana. Grátis · só hunts ≤ Lv.${FREE_POTION_MAX_HUNT_LEVEL}. CD 1s.`,
  },
  pot_mana_8: {
    id: "pot_mana_8",
    name: "Poção de Mana",
    icon: "🔮",
    type: "mana",
    unlockLevel: 8,
    cost: 40,
    manaMin: 50,
    manaMax: 100,
    desc: "50–100 Mana. 40 gold. Qualquer hunt. CD 1s.",
  },
  pot_mana_16: {
    id: "pot_mana_16",
    name: "Poção de Mana Forte",
    icon: "💠",
    type: "mana",
    unlockLevel: 16,
    cost: 90,
    manaMin: 110,
    manaMax: 180,
    desc: "110–180 Mana. 90 gold. Qualquer hunt. CD 1s.",
  },
};

/** Poção sem custo de gold (tier iniciante). */
export function isFreePotion(potion) {
  if (!potion) return false;
  return (Number(potion.cost) || 0) <= 0;
}

/**
 * Pode usar esta poção no contexto atual?
 * Grátis: bloqueada em hunt com reqLevel > 8.
 */
export function canUsePotionInContext(player, potion) {
  if (!potion) return { ok: false, reason: "none" };
  if (!isFreePotion(potion)) return { ok: true, reason: null };

  // fora de hunt (hub/treino): ok
  if (player?.location !== "instance" || !player?.currentHuntId) {
    return { ok: true, reason: null };
  }
  const hunt = getHunt(player.currentHuntId);
  if (huntAllowsFreePotions(hunt)) return { ok: true, reason: null };
  return {
    ok: false,
    reason: "hunt",
    msg: `Poção grátis só em hunts até Lv.${FREE_POTION_MAX_HUNT_LEVEL} (esta: Lv.${hunt?.reqLevel ?? "?"})`,
  };
}

export const POTION_LIST = Object.values(POTIONS);

export function isPotionOnGlobalCd(player, now = Date.now()) {
  const until = Number(player?.potionCdUntil) || 0;
  return until > now;
}

/** Segundos restantes do CD global (0 se livre). */
export function potionGlobalCdLeftSec(player, now = Date.now()) {
  const until = Number(player?.potionCdUntil) || 0;
  if (until <= now) return 0;
  return Math.ceil((until - now) / 1000);
}

export function setPotionGlobalCd(player, now = Date.now()) {
  if (!player) return;
  player.potionCdUntil = now + POTION_GLOBAL_CD_MS;
  // limpa legado per-id (não usado mais)
  if (player.potionCds && typeof player.potionCds === "object") {
    player.potionCds = {};
  }
}
