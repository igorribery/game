// Estado do jogo de uma conta, com criação, liberação de heróis, grupo e hunt.
// As funções alteram o estado recebido e lançam RuleError antes de qualquer mudança.
import { ABILITY_SLOTS, choicesOf, startingAbilities, type ChoiceId } from "./abilities.js";
import { byFrontOrder, STARTING_SKILL, type Fighter } from "./balance.js";
import { CLASSES, CLASS_IDS, damageShare, EMPTY_POWER, GUARD_SKILLS, kindOf, lifeShare, MAX_TEAM, PIECES, powerOf, slotsOf, TIERS, UNLOCK_LEVELS, WAND_IDS, type ClassId, type Kind, type SkillId, type Slot, type Tier, type WandId } from "./catalog.js";
import { MATERIAL_IDS, type MaterialId } from "./materials.js";
import type { Vital } from "./combat.js";
import { HUNT_TYPES, huntById, HUNTS, stagesOn, type HuntId } from "./dungeons.js";
import { step } from "./rng.js";
import { effectsOf, statsOf } from "./stats.js";

export const STATE_VERSION = 11;
/** Chefes que o grupo vence antes de subir: um, ou três depois de descer. */
export const BOSSES_TO_CLIMB = 1;
export const BOSSES_AFTER_RETREAT = 3;
/** Quedas seguidas que fazem o grupo descer um andar. */
export const FALLS_TO_RETREAT = 3;

export const LOOKS = ["king", "queen"] as const;
/** O jogador dentro do jogo. Não luta e não tem nível. */
export interface Ruler {
  look: (typeof LOOKS)[number];
  name: string;
}

/** O que o grupo faz: um ou outro, nunca os dois. */
export type Activity = "dungeon" | "training";

export interface Hunt {
  id: HuntId;
  floor: number;
  /** Andar escolhido: com a trava, o grupo não passa dele. */
  home: number;
  locked: boolean;
  /** Luta atual do andar: as ondas e, por último, o chefe. */
  wave: number;
  /** Vida e recarga de cada herói ao começar a luta atual, com quem está na frente primeiro. Vazio: começo do andar. */
  vitals: Vital[];
  /** Chefes vencidos neste andar, de `need` para subir. */
  wins: number;
  need: number;
  /** Quedas seguidas neste andar. */
  falls: number;
  /** O grupo bebeu elixir neste andar. */
  shielded: boolean;
}

export interface Training {
  level: number;
  /** Pontos rumo ao próximo nível. */
  points: number;
}

/** Peça vestida. */
export interface Worn {
  kind: Kind;
  tier: Tier;
}

export interface Hero {
  cls: ClassId;
  level: number;
  xp: number;
  skills: Partial<Record<SkillId, Training>>;
  /** Maestria que recebe o treino inteiro. Nulo: todas sobem juntas. */
  focus: SkillId | null;
  /** Arma de treino em uso. Nulo: nenhuma. */
  wand: WandId | null;
  /** Cargas que sobraram nas armas de treino já abertas. */
  charges: Partial<Record<WandId, number>>;
  gear: Partial<Record<Slot, Worn>>;
  /** As habilidades que ele leva para a luta, e a passiva se ele a escolheu. A primeira é usada antes, se as duas estiverem prontas. */
  abilities: ChoiceId[];
}

/** Onde o rei trabalha: um lugar por vez. */
export type Workshop = "forge" | "alchemy";
/** Pedido na fila: peças, ou lotes de elixir de um grau. */
export type Order = { kind: Kind; tier: Tier; count: number } | { grade: number; count: number };

export interface Work {
  place: Workshop;
  queues: Record<Workshop, Order[]>;
  /** Tempo já gasto na unidade que está sendo feita, em ms. */
  elapsed: Record<Workshop, number>;
  skills: Record<Workshop, Training>;
  /** Até quando o trabalho já foi contado, em ms. */
  clock: number;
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
  bosses: number;
  /** Parte do tempo em que o grupo treinou. */
  trainingSeconds: number;
  levels: Partial<Record<ClassId, number>>;
  /** Níveis de skill ganhos por herói. */
  skills: Partial<Record<ClassId, Partial<Record<SkillId, number>>>>;
  /** Peças que caíram prontas, por [peça][raridade]. */
  items: number[][];
  materials: Partial<Record<MaterialId, number>>;
  /** Peças que o rei terminou, por [peça][raridade]. */
  made: number[][];
  /** Doses de elixir que o rei terminou. */
  elixirs: number;
  /** Cargas de varinha gastas por herói. */
  wands: Partial<Record<ClassId, number>>;
  /** Níveis que o rei ganhou em cada lugar. */
  work: Partial<Record<Workshop, number>>;
  /** O limite de ausência foi atingido. */
  capped: boolean;
}

export interface GameState {
  version: typeof STATE_VERSION;
  seed: number;
  /** Nulo em contas antigas, até o jogador escolher. */
  ruler: Ruler | null;
  heroes: Hero[];
  team: ClassId[];
  activity: Activity;
  hunt: Hunt;
  /** Maior andar com o chefe vencido. */
  record: number;
  kills: number;
  gold: number;
  essence: number;
  /** Quantidade por [peça][raridade]. */
  bag: number[][];
  materials: Record<MaterialId, number>;
  /** Doses de elixir por grau. */
  elixirs: Record<number, number>;
  /** Armas de treino fechadas, por tamanho. */
  wands: Record<WandId, number[]>;
  work: Work;
  /** Bônus de fusão por raridade de origem, em pontos. */
  pity: number[];
  /** Fim da última luta completa ou do último trecho de treino, em ms. */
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

export const emptyItems = (): number[][] => PIECES.map(() => TIERS.map(() => 0));

/** Sorteia em [0, 1) e avança a semente do estado. */
export function nextRandom(state: GameState): number {
  const { value, seed } = step(state.seed);
  state.seed = seed;
  return value;
}

/** Uma quantidade por tamanho de WAND_SIZES. */
export const noWands = (): GameState["wands"] => Object.fromEntries(WAND_IDS.map((id) => [id, [0, 0, 0]])) as GameState["wands"];

function newHero(cls: ClassId, level: number, skill: number): Hero {
  const gear: Hero["gear"] = Object.fromEntries(slotsOf(cls).map((slot) => [slot, { kind: kindOf(slot, 0), tier: 0 }]));
  const skills = Object.fromEntries(CLASSES[cls].skills.map((id) => [id, { level: skill, points: 0 }]));
  return { cls, level, xp: 0, skills, focus: null, wand: null, charges: {}, gear, abilities: [...startingAbilities(cls)] };
}

function assertClass(cls: ClassId): void {
  if (!CLASS_IDS.includes(cls)) throw new RuleError("class", "Classe desconhecida.");
}

/** Começo de um andar: primeira onda e vida cheia. */
export const newHunt = (id: HuntId, floor: number, locked = false): Hunt => ({
  id, floor, home: floor, locked, wave: 0, vitals: [], wins: 0, need: BOSSES_TO_CLIMB, falls: 0, shielded: false,
});

export const noMaterials = (): Record<MaterialId, number> => Object.fromEntries(MATERIAL_IDS.map((id) => [id, 0])) as Record<MaterialId, number>;

export const newWork = (now: number): Work => ({
  place: "forge", queues: { forge: [], alchemy: [] }, elapsed: { forge: 0, alchemy: 0 },
  skills: { forge: { level: 1, points: 0 }, alchemy: { level: 1, points: 0 } }, clock: now,
});

const NAME = /^[\p{L}\d]+( [\p{L}\d]+)*$/u;
const NAME_LENGTH = { min: 2, max: 16 };

export function newRuler(look: Ruler["look"], name: string): Ruler {
  if (!LOOKS.includes(look)) throw new RuleError("look", "Escolha rei ou rainha.");
  const clean = typeof name === "string" ? name.trim() : "";
  if (clean.length < NAME_LENGTH.min || clean.length > NAME_LENGTH.max || !NAME.test(clean)) {
    throw new RuleError("name", `O nome precisa ter de ${NAME_LENGTH.min} a ${NAME_LENGTH.max} letras ou números.`);
  }
  return { look, name: clean };
}

/** Contas antigas escolhem rei ou rainha uma única vez. */
export function crown(state: GameState, look: Ruler["look"], name: string): void {
  if (state.ruler) throw new RuleError("ruler", "Seu reino já tem quem o governe.");
  state.ruler = newRuler(look, name);
}

export function newGame(cls: ClassId, now: number, seed: number, ruler: Ruler | null = null): GameState {
  assertClass(cls);
  return {
    version: STATE_VERSION,
    seed,
    ruler,
    heroes: [newHero(cls, 1, STARTING_SKILL)],
    team: [cls],
    activity: "dungeon",
    hunt: newHunt("rats", 1),
    record: 1,
    kills: 0,
    gold: 0,
    essence: 0,
    bag: emptyItems(),
    materials: noMaterials(),
    elixirs: {},
    wands: noWands(),
    work: newWork(now),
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

/** Nível do herói mais forte. */
export const bestLevel = (state: Pick<GameState, "heroes">): number => Math.max(...state.heroes.map((h) => h.level));

export function unlockHero(state: GameState, cls: ClassId): void {
  assertClass(cls);
  const level = nextUnlock(state);
  if (level === null || state.heroes.some((h) => h.cls === cls)) throw new RuleError("hero", "Esse herói já está com você.");
  if (bestLevel(state) < level) throw new RuleError("level", `O próximo herói chega no nível ${level}.`);
  const lowest = Math.min(...state.heroes.flatMap((h) => CLASSES[h.cls].skills.filter((id) => !GUARD_SKILLS.includes(id)).map((id) => h.skills[id]!.level)));
  state.heroes.push(newHero(cls, level, lowest));
}

/** As maestrias que sobem agora: só a que está em foco, ou todas. */
export const trainedSkills = ({ cls, focus }: Pick<Hero, "cls" | "focus">): readonly SkillId[] => (focus ? [focus] : CLASSES[cls].skills);

/** Pontos por minuto que cada maestria do herói vale no treino. Em foco, uma só recebe os de todas. */
const POINTS_PER_SKILL = 17.5;
/** Pontos por minuto que a maestria recebe agora, sem varinha. */
export function trainingRate(hero: Pick<Hero, "cls" | "focus">, skill: SkillId): number {
  const trained = trainedSkills(hero);
  return trained.includes(skill) ? (POINTS_PER_SKILL * CLASSES[hero.cls].skills.length) / trained.length : 0;
}

/** Escolhe a maestria que recebe o treino inteiro. Nulo volta a treinar todas juntas. */
export function setFocus(state: GameState, cls: ClassId, skill: SkillId | null): void {
  const hero = heroOf(state, cls);
  if (skill !== null && !CLASSES[hero.cls].skills.includes(skill)) throw new RuleError("skill", `${CLASSES[hero.cls].name} não treina essa maestria.`);
  hero.focus = skill;
}

/** O herói está na masmorra agora, e não na vila. */
export const isInDungeon = ({ team, activity }: Pick<GameState, "team" | "activity">, cls: ClassId): boolean => activity === "dungeon" && team.includes(cls);

/** Põe uma habilidade ou a passiva em um dos lugares, só com o herói na vila. Se ela já está no outro, as duas trocam. */
export function setAbility(state: GameState, cls: ClassId, slot: number, ability: ChoiceId): void {
  const hero = heroOf(state, cls);
  if (!Number.isInteger(slot) || slot < 0 || slot >= ABILITY_SLOTS) throw new RuleError("slot", `Cada herói leva ${ABILITY_SLOTS} habilidades.`);
  if (!choicesOf(cls).includes(ability)) throw new RuleError("ability", `${CLASSES[hero.cls].name} não tem essa habilidade.`);
  if (isInDungeon(state, cls)) throw new RuleError("activity", "Saia da masmorra para trocar as habilidades.");
  const other = hero.abilities.indexOf(ability);
  if (other === slot) return;
  if (other >= 0) hero.abilities[other] = hero.abilities[slot];
  hero.abilities[slot] = ability;
}

/** Grau do elixir que este estoque oferece para o andar: o menor que serve. */
export function elixirFor(elixirs: GameState["elixirs"], floor: number): number | null {
  const grades = Object.keys(elixirs).map(Number).filter((grade) => grade * 10 >= floor && elixirs[grade] > 0);
  return grades.length ? Math.min(...grades) : null;
}

/** Nas masmorras de ar pesado, o grupo bebe uma dose ao começar o andar, se tiver. */
export function drinkElixir(state: GameState): void {
  const { hunt, elixirs } = state;
  if (hunt.shielded || state.activity !== "dungeon" || !HUNT_TYPES[huntById(hunt.id).type].heavyAir) return;
  const grade = elixirFor(elixirs, hunt.floor);
  if (grade === null) return;
  if (--elixirs[grade] === 0) delete elixirs[grade];
  hunt.shielded = true;
}

/** Recomeça o andar, sem perder a escolha de andar, a trava e a dose já bebida. */
function restartFloor(state: GameState, now: number): void {
  state.clock = now;
  state.hunt = { ...state.hunt, wave: 0, vitals: [], wins: 0, need: BOSSES_TO_CLIMB, falls: 0 };
  drinkElixir(state);
}

/** O que vem depois de uma luta. Não altera a caçada recebida. */
export function nextHunt(hunt: Hunt, win: boolean, vitals: Vital[]): Hunt {
  if (win && hunt.wave < stagesOn(huntById(hunt.id), hunt.floor)) return { ...hunt, wave: hunt.wave + 1, vitals };
  return { ...hunt, wave: 0, vitals: [], shielded: false, ...(win ? afterBoss(hunt) : afterFall(hunt)) };
}

function afterBoss({ floor, home, locked, wins, need }: Hunt): Partial<Hunt> {
  if (locked && floor >= home) return { wins: 0, falls: 0 };
  if (wins + 1 < need) return { wins: wins + 1, falls: 0 };
  return { floor: floor + 1, wins: 0, need: BOSSES_TO_CLIMB, falls: 0 };
}

function afterFall({ floor, falls }: Hunt): Partial<Hunt> {
  if (floor === 1) return { falls: 0 };
  if (falls + 1 < FALLS_TO_RETREAT) return { falls: falls + 1 };
  return { floor: floor - 1, wins: 0, need: BOSSES_AFTER_RETREAT, falls: 0 };
}

export function setTeam(state: GameState, team: ClassId[], now: number): void {
  if (!Array.isArray(team) || team.length < 1 || team.length > MAX_TEAM) throw new RuleError("team", "Leve de 1 a 3 heróis.");
  if (new Set(team).size !== team.length) throw new RuleError("team", "Cada herói só pode ir uma vez.");
  const heroes = team.map((cls) => heroOf(state, cls));
  state.team = byFrontOrder(heroes).map((h) => h.cls);
  restartFloor(state, now);
}

/** Traz o grupo de volta para a vila. */
export function startTraining(state: GameState, now: number): void {
  if (state.activity === "training") throw new RuleError("activity", "O grupo já está treinando.");
  state.activity = "training";
  restartFloor(state, now);
}

/** Leva o grupo para a masmorra. */
export function setHunt(state: GameState, id: HuntId, floor: number, locked: boolean, now: number): void {
  const hunt = HUNTS.find((h) => h.id === id);
  if (!hunt) throw new RuleError("hunt", "Masmorra desconhecida.");
  // Quem já caça em um lugar pode continuar nele, mesmo que a exigência tenha mudado.
  if (id !== state.hunt.id && hunt.level > bestLevel(state)) throw new RuleError("hunt", `${hunt.name} exige nível ${hunt.level}.`);
  if (!Number.isInteger(floor) || floor < 1 || floor > state.record) throw new RuleError("floor", `Escolha um andar de 1 a ${state.record}.`);
  const { hunt: last } = state;
  const samePlace = last.id === id && last.floor === floor;
  state.activity = "dungeon";
  state.hunt = { ...newHunt(id, floor, locked === true), shielded: samePlace && last.shielded };
  state.clock = now;
  drinkElixir(state);
}

export function toFighter(hero: Hero): Fighter {
  const slots = slotsOf(hero.cls);
  const power = (slot: Slot): number => {
    const worn = hero.gear[slot];
    return worn ? powerOf(worn.kind, worn.tier) : EMPTY_POWER;
  };
  // Divide pela soma das partes: sem isso o arredondamento tiraria um ponto de vida na tela.
  const averageBy = (share: (slot: Slot) => number): number =>
    slots.reduce((sum, slot) => sum + share(slot) * power(slot), 0) / slots.reduce((sum, slot) => sum + share(slot), 0);
  return {
    cls: hero.cls,
    level: hero.level,
    skills: Object.fromEntries(Object.entries(hero.skills).map(([id, { level }]) => [id, level])),
    weapon: averageBy(damageShare),
    armor: averageBy(lifeShare),
    abilities: hero.abilities,
    stats: effectsOf(Object.values(hero.gear).map((worn) => statsOf(worn!.kind, worn!.tier))),
  };
}

export const fighters = (state: Pick<GameState, "heroes" | "team">): Fighter[] =>
  state.team.map((cls) => toFighter(state.heroes.find((h) => h.cls === cls)!));
