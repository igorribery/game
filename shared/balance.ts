// Fórmulas de combate e evolução. Funções puras, usadas pelo servidor e pela tela.
import { CLASSES, FRONT_ORDER, type ClassId } from "./catalog.js";

export const PACK_SIZE = 3;
export const REST_SECONDS = 3;
export const STARTING_SKILL = 10;
const MOB_GROWTH = 1.06;
const GOLD_GROWTH = 1.04;
const MOB_FLOOR_1 = { hp: 143, atk: 4.8, xp: 1.05, gold: 1 };
const XP_BONUS_PER_EXTRA_HERO = 0.2;
const FLOOR_LIMIT = 5000;

export interface Fighter {
  cls: ClassId;
  level: number;
  skill: number;
  /** Multiplicador da arma. */
  weapon: number;
  /** Média dos multiplicadores das armaduras. */
  armor: number;
}

export const damage = (f: Fighter): number => (f.level * 2 + f.skill * 3) * f.weapon * CLASSES[f.cls].damage;
export const life = (f: Fighter): number => (150 + f.level * 15) * f.armor * CLASSES[f.cls].life;

export const byFrontOrder = <T extends { cls: ClassId }>(team: readonly T[]): T[] =>
  [...team].sort((a, b) => FRONT_ORDER.indexOf(a.cls) - FRONT_ORDER.indexOf(b.cls));
export const front = <T extends { cls: ClassId }>(team: readonly T[]): T => byFrontOrder(team)[0];

/** Vida curada por segundo no herói da frente. */
export const healing = (team: readonly Fighter[]): number =>
  team.reduce((sum, f) => sum + CLASSES[f.cls].heal, 0) * life(front(team));

export function mob(floor: number): { hp: number; atk: number; xp: number; gold: number } {
  const growth = MOB_GROWTH ** (floor - 1);
  return {
    hp: MOB_FLOOR_1.hp * growth,
    atk: MOB_FLOOR_1.atk * growth,
    xp: MOB_FLOOR_1.xp * growth,
    gold: MOB_FLOOR_1.gold * GOLD_GROWTH ** (floor - 1),
  };
}

/** Fatia da XP do monstro que cada herói da caça recebe. */
export const xpShare = (heroes: number): number => (1 + XP_BONUS_PER_EXTRA_HERO * (heroes - 1)) / heroes;
export const xpToNext = (level: number): number => 50 * level ** 2 - 150 * level + 200;
export const skillCost = (skill: number): number => 50 * 1.1 ** (skill - STARTING_SKILL);
/** XP ×5 no nível 1, caindo até ×1 no nível 10. */
export const earlyXp = (level: number): number => Math.max(1, 5 - ((level - 1) * 4) / 9);

export interface WaveResult {
  win: boolean;
  /** Duração da onda, com o descanso. */
  seconds: number;
}

/** O grupo ataca um monstro por vez, e todos os vivos batem no herói da frente. */
export function wave(team: readonly Fighter[], floor: number, luck = 1): WaveResult {
  const enemy = mob(floor);
  const secondsPerMob = enemy.hp / (team.reduce((sum, f) => sum + damage(f), 0) * luck);
  const maxLife = life(front(team));
  const heal = healing(team);
  let hp = maxLife;
  let seconds = REST_SECONDS;
  for (let alive = PACK_SIZE; alive > 0; alive--) {
    const lossPerSecond = enemy.atk * alive - heal;
    if (hp - lossPerSecond * secondsPerMob <= 0) return { win: false, seconds: seconds + hp / lossPerSecond };
    hp = Math.min(maxLife, hp - lossPerSecond * secondsPerMob);
    seconds += secondsPerMob;
  }
  return { win: true, seconds };
}

/** Maior andar que o grupo vence sem sorte nem azar. Zero se não vence nem o primeiro. */
export function maxFloor(team: readonly Fighter[]): number {
  let floor = 0;
  while (floor < FLOOR_LIMIT && wave(team, floor + 1).win) floor++;
  return floor;
}
