/**
 * Design Ashoria — fórmulas TibiaWiki (sem promotion no jogo;
 * rates de EK / RP / MS / ED usadas como referência).
 *
 * @see https://www.tibiawiki.com.br/wiki/F%C3%B3rmula
 *
 * Level/XP: (50/3)×(x³−6x²+17x−12)
 * HP/Mana/Cap: systems/vitals.ts
 * Speed: base 0 · só itens · cada 20 Spd = −1s CD hunt
 * Magic Level: mana = 1600×b^⌊ml⌋ · b EK=3 · RP=1.4 · MS/ED=1.1
 * Skills luta: P = 50×b^(skill−10)
 * Melee/Distance/Magia/Cura/Armor: systems/formulas.ts
 *
 * Premium futuro: crit bônus
 */

export const PREMIUM_CRIT_CHANCE = 5;
export const PREMIUM_CRIT_DAMAGE = 10;

/** Ashoria: speed base 0 (só equipamentos). */
export const BASE_SPEED = 0;

export function isPremiumAccount(player: any, user: any = null) {
  return !!(player?.isPremium || user?.isPremium || player?.premium);
}
