// Onde cada um fica na luta: quem bate de perto se amontoa encostado no herói da frente.
// Só desenho; dano e alvo são das regras. Distâncias em pontos do cenário, do meio do herói da frente.
import type { Role } from "../../../shared/waves.js";

/** Do herói da frente até o corpo do primeiro monstro. */
export const FRONT_GAP = 24;
/** Espaço entre os corpos de quem ataca de longe. */
const MOB_GAP = 10;
/** Parte do corpo que separa um monstro corpo a corpo do seguinte: eles se sobrepõem para todos alcançarem. */
const HUDDLE = 0.45;
/** O quanto a fila ainda aperta quando não cabe na tela. */
const TIGHTEST = 0.6;
/** Até onde a espada alcança e o maior passo que o golpe dá. */
const SWORD_REACH = 20;
const SWORD_STEP = 18;
/** Onde o monstro chega para morder e o maior bote que dá para chegar lá. */
const BITE_AT = 16;
const MOB_LEAP = 48;

export interface Queued { role: Role; half: number }

export const isRanged = (role: Role): boolean => role === "shooter" || role === "caster";
const stepOf = ({ role, half }: Queued): number => (isRanged(role) ? half * 2 + MOB_GAP : half * 2 * HUDDLE);
const between = (value: number, least: number, most: number): number => Math.max(least, Math.min(most, value));

/** Borda da frente de cada monstro vivo, na ordem da fila. `room`: do herói da frente até a borda da tela. */
export function placeQueue(mobs: readonly Queued[], shooterAt: number, room: number): number[] {
  const free = mobs.length ? room - FRONT_GAP - mobs[mobs.length - 1].half * 2 : 0;
  const needed = mobs.slice(0, -1).reduce((sum, mob) => sum + stepOf(mob), 0);
  const packed = needed ? between(free / needed, TIGHTEST, 1) : 1;
  let spot = FRONT_GAP;
  /** Fim do corpo do último corpo a corpo: quem ataca de longe não entra no bolo. */
  let pile = 0;
  return mobs.map((mob) => {
    if (isRanged(mob.role) && pile) spot = Math.max(spot, pile + MOB_GAP);
    if (isRanged(mob.role)) spot = Math.max(spot, shooterAt - mob.half);
    const left = spot;
    pile = isRanged(mob.role) ? 0 : left + mob.half * 2;
    spot += stepOf(mob) * packed;
    return left;
  });
}

/** Passo do golpe do guerreiro. `left`: até o corpo do alvo. */
export const swordStep = (left: number): number => between(left - SWORD_REACH, 0, SWORD_STEP);

/** Bote do monstro até o herói. `left`: do meio do herói até o corpo do monstro. */
export const biteLeap = (left: number): number => between(left - BITE_AT, 0, MOB_LEAP);

/**
 * Onde o guerreiro fica. Quem ataca de longe não vem: quando é o próximo, ele anda até lá.
 * Nunca volta: depois de matar, segue em frente dali. `left`: da linha da onda (`goal`) até o corpo do monstro.
 */
export const frontOf = (front: number, goal: number, first: { role: Role; left: number } | undefined): number =>
  Math.max(front, goal + (first && isRanged(first.role) ? Math.max(0, first.left - FRONT_GAP) : 0));
