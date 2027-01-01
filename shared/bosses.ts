// Os chefes da aba Chefes: os 7 de elemento e o Final Lord, com força, prêmios e a luta deles.
import { areaOf, foeOf, HUNTS, huntById, MONSTERS, rankFor, type BossId, type HuntId, type WingFoe } from "./dungeons.js";
import { ELEMENT_SKILLS, type BossKit, type BossSkillId } from "./boss-skills.js";
import { ELEMENTS, ITEM_LEVELS, type Element, type Rank, type Tier } from "./catalog.js";

export type { BossId };
export type Difficulty = "easy" | "hard" | "inferno";

/** Varinhas da primeira vitória sobre cada chefe, em cada dificuldade. */
export const FIRST_WANDS = 3;
export interface DifficultyDef {
  name: string;
  /** Abates do elemento que a invocação gasta. */
  cost: number;
  /** O tamanho da varinha da primeira vitória, na ordem de WAND_SIZES. */
  wand: number;
  /** Nível máximo da peça: sem ele, o jogador forte tiraria do Fácil as peças do nível dele. */
  maxItem: number;
  /** A raridade que a ficha destaca. */
  star: Tier;
}
export const DIFFICULTIES: Readonly<Record<Difficulty, DifficultyDef>> = {
  easy: { name: "Fácil", cost: 2000, wand: 0, maxItem: 40, star: 3 },
  hard: { name: "Difícil", cost: 5000, wand: 1, maxItem: 100, star: 4 },
  inferno: { name: "Inferno", cost: 10_000, wand: 2, maxItem: 250, star: 5 },
};
export const DIFFICULTY_IDS = Object.keys(DIFFICULTIES) as Difficulty[];

export interface Prize {
  essence: number;
  hearts: number;
}

export interface BossDef {
  element: Element;
  /** Quanto entra o golpe de cada elemento: 0 é imune, acima de 1 é fraqueza. */
  takes: Readonly<Record<Element, number>>;
  defense: number;
  /** Masmorra do elemento dele, que empresta o cenário. */
  arena: HuntId;
  /** Acerto na força, por dificuldade: uns bosses seguram o time mais que outros. */
  shift?: Readonly<Partial<Record<Difficulty, number>>>;
}

const GUARD = 0.3, LORD_GUARD = 0.9;

/** Em %, na ordem de ELEMENTS: Físico, Fogo, Gelo, Raio, Terra, Luz, Trevas. */
const takesOf = (...parts: number[]): BossDef["takes"] => Object.fromEntries((Object.keys(ELEMENTS) as Element[]).map((element, i) => [element, parts[i] / 100])) as BossDef["takes"];

/** Cada boss é imune ao próprio elemento e fraco ao oposto dele. O resto fica perto de 100%. */
const elemental = (element: Element, arena: HuntId, takes: BossDef["takes"]): BossDef => ({ element, takes, defense: GUARD, arena });

export const LORD = "ashkaryn";

export const BOSSES: Readonly<Record<BossId, BossDef>> = {
  brakkar: { ...elemental("fisico", "arena", takesOf(0, 100, 100, 130, 85, 100, 105)), shift: { easy: -6, hard: -5, inferno: -5 } },
  ignivar: { ...elemental("fogo", "livingCrater", takesOf(100, 0, 130, 100, 85, 95, 100)), shift: { easy: -1, hard: -1, inferno: -1 } },
  skadryn: { ...elemental("gelo", "frozenPass", takesOf(105, 130, 0, 85, 100, 100, 95)), shift: { easy: -2, hard: -3, inferno: -4 } },
  voltharion: { ...elemental("raio", "stormTower", takesOf(100, 105, 95, 0, 130, 100, 100)), shift: { easy: -3, hard: -3, inferno: -2 } },
  morgrum: { ...elemental("terra", "buriedCity", takesOf(105, 130, 100, 85, 0, 100, 95)), shift: { easy: -1, hard: -1, inferno: -1 } },
  serapheon: { ...elemental("luz", "glassCathedral", takesOf(100, 95, 105, 100, 100, 0, 130)), shift: { easy: -2, hard: -1, inferno: -2 } },
  nyxara: { ...elemental("trevas", "abyss", takesOf(95, 100, 85, 100, 100, 130, 0)), shift: { easy: -3, hard: -4, inferno: -4 } },
  ashkaryn: { element: "fogo", takes: takesOf(130, 5, 5, 5, 5, 5, 5), defense: LORD_GUARD, arena: "livingCrater", shift: { easy: -2, hard: -2, inferno: -2 } },
};
export const BOSS_IDS = Object.keys(BOSSES) as BossId[];
export const ELEMENT_BOSSES = BOSS_IDS.filter((id) => id !== LORD);

/** Força de cada dificuldade, calibrada para o trio dos níveis do desenho (ver tests/shared/chefes-forca.test.ts). */
const POWER: Readonly<Record<"element" | "lord", Readonly<Record<Difficulty, number>>>> = {
  element: { easy: 38, hard: 68, inferno: 83 },
  lord: { easy: 63, hard: 89, inferno: 115 },
};
const PRIZES: Readonly<Record<"element" | "lord", Readonly<Record<Difficulty, Prize>>>> = {
  element: { easy: { essence: 100, hearts: 0 }, hard: { essence: 300, hearts: 1 }, inferno: { essence: 800, hearts: 2 } },
  lord: { easy: { essence: 600, hearts: 1 }, hard: { essence: 1800, hearts: 3 }, inferno: { essence: 5000, hearts: 5 } },
};
/**
 * Peso (em %) de cada raridade na peça da vitória, que é uma só.
 * O Celestial só cai aqui em todo o jogo, do Lord no Inferno.
 */
const ODDS: Readonly<Record<"element" | "lord", Readonly<Record<Difficulty, readonly number[]>>>> = {
  element: { easy: [0, 0, 27, 70, 2.8, 0.2], hard: [0, 0, 0, 59, 40, 1], inferno: [0, 0, 0, 0, 75, 25] },
  lord: { easy: [0, 0, 0, 80, 17, 3], hard: [0, 0, 0, 0, 80, 20], inferno: [0, 0, 0, 0, 0, 90, 10] },
};

const rankOfBoss = (id: BossId): "element" | "lord" => (id === LORD ? "lord" : "element");
export const prizeOf = (id: BossId, difficulty: Difficulty): Prize => PRIZES[rankOfBoss(id)][difficulty];
export const oddsOf = (id: BossId, difficulty: Difficulty): readonly number[] => ODDS[rankOfBoss(id)][difficulty];
/** Peça e Coração: o Lord dá sempre; um dos 7, só na primeira vitória em cada dificuldade. Repetido, ele paga só essência. */
export const paysInFull = (firstWins: Partial<Record<Difficulty, readonly BossId[]>>, boss: BossId, difficulty: Difficulty): boolean =>
  boss === LORD || !firstWins[difficulty]?.includes(boss);
/** Faixa da peça: a do herói mais forte da conta, até o limite da dificuldade. */
export const pieceRank = (level: number, difficulty: Difficulty): Rank =>
  Math.min(rankFor(level), ITEM_LEVELS.findIndex((one) => one === DIFFICULTIES[difficulty].maxItem)) as Rank;
export const isDifficulty = (value: unknown): value is Difficulty => DIFFICULTY_IDS.includes(value as Difficulty);
export const isBoss = (value: unknown): value is BossId => BOSS_IDS.includes(value as BossId);

/** Vida e ataque, em bosses de masmorra: muita vida e golpe mais leve, para a luta durar sem ficar mais difícil. */
const BODY: Readonly<Record<"element" | "lord", Pick<BossKit, "hp" | "atk">>> = {
  element: { hp: 1.5, atk: 0.8 },
  lord: { hp: 5, atk: 0.19 },
};
const MIGHT: Readonly<Record<Difficulty, number>> = { easy: 0, hard: 0.5, inferno: 1 };
/** A terceira habilidade de cada um dos 7. O Final Lord tem as quatro. */
const EXTRA: Readonly<Record<Element, BossSkillId>> = { fisico: "summon", fogo: "stun", gelo: "push", raio: "stun", terra: "push", luz: "summon", trevas: "stun" };
const LORD_SKILLS: readonly BossSkillId[] = ["summon", "push", "stun", "silence"];

function kitOf(id: BossId, difficulty: Difficulty): BossKit {
  const { element } = BOSSES[id];
  return { skills: id === LORD ? LORD_SKILLS : [...ELEMENT_SKILLS[element], EXTRA[element]], might: MIGHT[difficulty], ...BODY[rankOfBoss(id)] };
}

/** O boss como a luta o vê, com a mesma força em qualquer andar. Quem ele chama é o filhote da masmorra do elemento dele. */
export function bossFoe(id: BossId, difficulty: Difficulty): WingFoe {
  const { element, takes, defense, arena } = BOSSES[id];
  return {
    monster: id, element, name: MONSTERS[id], attack: element, takes,
    defense, area: areaOf(id, element), pattern: HUNTS.indexOf(huntById(arena)), curve: { start: POWER[rankOfBoss(id)][difficulty] + (BOSSES[id].shift?.[difficulty] ?? 0), step: 0 }, pack: { small: huntById(arena).pack.small, brute: id, ranged: id },
    boss: kitOf(id, difficulty),
  };
}

interface Where { id: HuntId; floor: number; summon?: { boss: BossId; difficulty: Difficulty } }
/** Quem o grupo enfrenta agora: o boss invocado ou o monstro do andar. */
export const foeNow = ({ id, floor, summon }: Where): WingFoe => (summon ? bossFoe(summon.boss, summon.difficulty) : foeOf(huntById(id), floor));
