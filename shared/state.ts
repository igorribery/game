// Estado do jogo de uma conta, com criação, liberação de heróis, grupo e hunt.
// As funções alteram o estado recebido e lançam RuleError antes de qualquer mudança.
import { byFrontOrder, STARTING_SKILL, type Fighter } from "./balance.js";
import { CLASSES, CLASS_IDS, HUNTS, KINDS, MAX_TEAM, TIERS, UNLOCK_LEVELS, type ClassId, type HuntId, type Kind, type Tier } from "./catalog.js";
import { step } from "./rng.js";

export const STATE_VERSION = 1;
export const WINS_TO_CLIMB = 5;
export const WINS_AFTER_LOSS = 10;

export interface Hero {
  cls: ClassId;
  level: number;
  xp: number;
  skill: number;
  skillPoints: number;
  gear: Partial<Record<Kind, Tier>>;
}

/** O que aconteceu em um intervalo de tempo. */
export interface Report {
  seconds: number;
  kills: number;
  gold: number;
  losses: number;
  golden: number;
  floorFrom: number;
  floorTo: number;
  levels: Partial<Record<ClassId, number>>;
  /** Quantidade por [tipo][raridade]. */
  items: number[][];
  /** O limite de ausência foi atingido. */
  capped: boolean;
}

export interface GameState {
  version: typeof STATE_VERSION;
  seed: number;
  heroes: Hero[];
  team: ClassId[];
  /** `home` é o andar escolhido: com a trava, o grupo que recua volta para ele. */
  hunt: { id: HuntId; floor: number; home: number; locked: boolean; wins: number; need: number };
  /** Maior andar vencido. */
  record: number;
  kills: number;
  gold: number;
  essence: number;
  /** Quantidade por [tipo][raridade]. */
  bag: number[][];
  /** Bônus de fusão por raridade de origem, em pontos. */
  pity: number[];
  /** Fim da última onda completa, em ms. */
  clock: number;
  /** Último acerto de contas, em ms. */
  seenAt: number;
  /** O que rendeu a ausência, até o jogador ver. */
  chest: Report | null;
  /** Pedidos já atendidos, para não repetir. */
  requests: string[];
}

export class RuleError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
  }
}

export const emptyItems = (): number[][] => KINDS.map(() => TIERS.map(() => 0));

/** Sorteia em [0, 1) e avança a semente do estado. */
export function nextRandom(state: GameState): number {
  const { value, seed } = step(state.seed);
  state.seed = seed;
  return value;
}

function newHero(cls: ClassId, level: number, skill: number): Hero {
  const gear: Hero["gear"] = {};
  for (const kind of [CLASSES[cls].weapon, ...CLASSES[cls].armor]) gear[kind] = 0;
  return { cls, level, xp: 0, skill, skillPoints: 0, gear };
}

function assertClass(cls: ClassId): void {
  if (!CLASS_IDS.includes(cls)) throw new RuleError("class", "Classe desconhecida.");
}

export function newGame(cls: ClassId, now: number, seed: number): GameState {
  assertClass(cls);
  return {
    version: STATE_VERSION,
    seed,
    heroes: [newHero(cls, 1, STARTING_SKILL)],
    team: [cls],
    hunt: { id: "rats", floor: 1, home: 1, locked: false, wins: 0, need: WINS_TO_CLIMB },
    record: 1,
    kills: 0,
    gold: 0,
    essence: 0,
    bag: emptyItems(),
    pity: TIERS.map(() => 0),
    clock: now,
    seenAt: now,
    chest: null,
    requests: [],
  };
}

export function heroOf(state: GameState, cls: ClassId): Hero {
  const hero = state.heroes.find((h) => h.cls === cls);
  if (!hero) throw new RuleError("hero", "Esse herói ainda não foi liberado.");
  return hero;
}

/** Nível exigido para o próximo herói, ou null se todos já chegaram. */
export const nextUnlock = (state: Pick<GameState, "heroes">): number | null => UNLOCK_LEVELS[state.heroes.length - 1] ?? null;

export function unlockHero(state: GameState, cls: ClassId): void {
  assertClass(cls);
  const level = nextUnlock(state);
  if (level === null || state.heroes.some((h) => h.cls === cls)) throw new RuleError("hero", "Esse herói já está com você.");
  if (Math.max(...state.heroes.map((h) => h.level)) < level) throw new RuleError("level", `O próximo herói chega no nível ${level}.`);
  state.heroes.push(newHero(cls, level, Math.min(...state.heroes.map((h) => h.skill))));
}

function restartWave(state: GameState, now: number): void {
  state.clock = now;
  state.hunt.wins = 0;
  state.hunt.need = WINS_TO_CLIMB;
}

export function setTeam(state: GameState, team: ClassId[], now: number): void {
  if (!Array.isArray(team) || team.length < 1 || team.length > MAX_TEAM) throw new RuleError("team", "Leve de 1 a 3 heróis.");
  if (new Set(team).size !== team.length) throw new RuleError("team", "Cada herói só pode ir uma vez.");
  const heroes = team.map((cls) => heroOf(state, cls));
  state.team = byFrontOrder(heroes).map((h) => h.cls);
  restartWave(state, now);
}

export function setHunt(state: GameState, id: HuntId, floor: number, locked: boolean, now: number): void {
  const hunt = HUNTS.find((h) => h.id === id);
  if (!hunt) throw new RuleError("hunt", "Hunt desconhecida.");
  if (hunt.record > state.record) throw new RuleError("hunt", `${hunt.name} abre no andar ${hunt.record}.`);
  if (!Number.isInteger(floor) || floor < 1 || floor > state.record) throw new RuleError("floor", `Escolha um andar de 1 a ${state.record}.`);
  state.hunt = { id, floor, home: floor, locked: locked === true, wins: 0, need: WINS_TO_CLIMB };
  restartWave(state, now);
}

export function toFighter(hero: Hero): Fighter {
  const { weapon, armor } = CLASSES[hero.cls];
  const power = (kind: Kind) => TIERS[hero.gear[kind] ?? 0].power;
  return {
    cls: hero.cls,
    level: hero.level,
    skill: hero.skill,
    weapon: power(weapon),
    armor: armor.reduce<number>((sum, kind) => sum + power(kind), 0) / armor.length,
  };
}

export const fighters = (state: Pick<GameState, "heroes" | "team">): Fighter[] =>
  state.team.map((cls) => toFighter(state.heroes.find((h) => h.cls === cls)!));
