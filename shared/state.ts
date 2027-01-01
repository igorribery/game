// Estado do jogo de uma conta, com criação, liberação de heróis, grupo e hunt.
// As funções alteram o estado recebido e lançam RuleError antes de qualquer mudança.
import { ABILITY_SLOTS, choicesOf, startingAbilities, type ChoiceId } from "./abilities.js";
import { bestSkill, byFrontOrder, STARTING_SKILL, teamPay, type Fighter } from "./balance.js";
import { attackOf, CLASSES, ELEMENTS, CLASS_IDS, GUARD_SKILLS, healthOf, ITEM_LEVELS, kindOf, masteryOf, MAX_TEAM, FRONT_ORDER, PIECES, SKILLS, slotsOf, TIERS, WAND_IDS, type ClassId, type Element, type Kind, type SkillId, type Slot, type Tier, type WandId } from "./catalog.js";
import { MATERIAL_IDS, type MaterialId } from "./materials.js";
import type { Vital } from "./combat.js";
import { FLOORS, foeOf, HUNT_TYPES, huntById, HUNTS, powerOn, stagesOn, type HuntId } from "./dungeons.js";
import { step } from "./rng.js";
import { newBuildings, type Buildings } from "./buildings.js";
import { BOSSES, DIFFICULTIES, foeNow, isBoss, isDifficulty, LORD, type BossId, type Difficulty } from "./bosses.js";
import { effectsOf, refined, wornStats } from "./stats.js";
import { isPotion, POTION_SECONDS, POTION_USES, POTIONS, strongest, suits, XP_POTION_WAIT_MS, type Buffs, type PotionId } from "./potions.js";

export const STATE_VERSION = 27;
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

/** O que o grupo faz: um ou outro, nunca os dois. `idle`: reino novo, ninguém caça nem treina até o jogador escolher. */
export type Activity = "dungeon" | "training" | "idle";

export interface Hunt {
  id: HuntId;
  floor: number;
  /** Andar escolhido: com a trava, o grupo não passa dele. */
  home: number;
  locked: boolean;
  /** Luta atual do andar: as ondas e, por último, o capitão. */
  wave: number;
  /** Vida e recarga de cada herói ao começar a luta atual, com quem está na frente primeiro. Vazio: começo do andar. */
  vitals: Vital[];
  /** Capitães vencidos neste andar, de `need` para subir. */
  wins: number;
  need: number;
  /** Quedas seguidas neste andar. */
  falls: number;
  /** O grupo bebeu elixir neste andar. */
  shielded: boolean;
  /** O grupo está enfrentando o boss: uma luta só, com a chave já gasta. */
  challenge: boolean;
  /** Boss da aba Chefes em luta, e a caçada para a qual o grupo volta. `training`: ele treinava, e volta ao treino. */
  summon?: { boss: BossId; difficulty: Difficulty; back: Hunt; training?: boolean };
}

export interface Training {
  level: number;
  /** Pontos rumo ao próximo nível. */
  points: number;
}

/** Peça vestida. `plus`: o refino dela, ausente em quem nunca foi refinada. */
export interface Worn {
  kind: Kind;
  tier: Tier;
  plus?: number;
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
  /** A escolha feita durante uma luta. Passa a valer na seguinte. */
  nextAbilities?: ChoiceId[];
  /** Poções em efeito. O tempo só corre na masmorra. */
  buffs: Buffs;
  /** Bebe sozinho a poção que serve ao andar, quando a dele acaba. */
  autoPotions: boolean;
  /** Quando bebeu a última Poção de XP, em ms. */
  xpPotionAt?: number;
}

/** Lugares com uma skill do rei. */
export type Workshop = "forge" | "alchemy";
/** Pedido na fila da Alquimia: lotes de elixir de um grau, ou poções.
 * `paidGold`: o ouro que cada unidade custou, quando foi pedida com uma receita antiga. É o que o cancelamento devolve. */
export type Order = ({ grade: number } | { potion: PotionId }) & { count: number; paidGold?: number };
/** Peças para a Forja fazer na hora. */
export interface PieceOrder { kind: Kind; tier: Tier; count: number }

export interface Work {
  /** Fila da Alquimia. A Forja entrega na hora. */
  queue: Order[];
  /** Tempo já gasto na unidade que está sendo feita, em ms. */
  elapsed: number;
  skills: Record<Workshop, Training>;
  /** Até quando o trabalho já foi contado, em ms. */
  clock: number;
}

/** De quem veio o baú: o boss de uma masmorra, ou um da aba Chefes com a dificuldade. */
export type ChestSource = HuntId | `${BossId}:${Difficulty}`;
/** Baú de boss por abrir. A peça sai sorteada na vitória: guardar o baú não muda o que vem nele. */
export interface BossChest { from: ChestSource; kind: Kind; tier: Tier }

/** O que aconteceu em um intervalo de tempo. */
export interface Report {
  seconds: number;
  kills: number;
  gold: number;
  losses: number;
  golden: number;
  /** Chaves de boss que caíram. */
  keys: Partial<Record<HuntId, number>>;
  /** Bosses vencidos e a essência que pagaram. */
  slain: number;
  essence: number;
  /** Baús que os bosses deram. */
  chests: ChestSource[];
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
  /** Doses de elixir que o rei terminou. */
  elixirs: number;
  /** Poções que o rei terminou. */
  potions: number;
  /** Cargas de varinha gastas por herói. */
  wands: Partial<Record<ClassId, number>>;
  /** Varinhas ganhas dos chefes, por `maestria:tamanho`. */
  wandsWon: Partial<Record<`${WandId}:${number}`, number>>;
  /** Níveis que o rei ganhou em cada lugar. */
  work: Partial<Record<Workshop, number>>;
  /** O time ficou 12 horas sozinho na masmorra e saiu para treinar. */
  rested: boolean;
}

/** O que a caçada rendeu desde a entrada na masmorra, para o analisador. */
export interface Tally {
  /** Tempo lutando, com o jogo aberto ou fechado. */
  seconds: number;
  kills: number;
  gold: number;
  /** XP média que cada herói do time recebeu. */
  xp: number;
  /** Dano que cada herói deu. */
  damage: Partial<Record<ClassId, number>>;
  items: number[][];
  materials: Partial<Record<MaterialId, number>>;
  keys: number;
  /** Baús de boss. Ausente em contagens de antes deles. */
  chests?: number;
}

export interface GameState {
  version: typeof STATE_VERSION;
  seed: number;
  /** Sorte da alquimia, separada da luta: o resultado não pode depender de quando o jogo pergunta. */
  brewSeed: number;
  /** Nulo em contas antigas, até o jogador escolher. */
  ruler: Ruler | null;
  heroes: Hero[];
  team: ClassId[];
  activity: Activity;
  /** Ausente em contas que ainda não lutaram desde que o analisador chegou. */
  tally?: Tally;
  /** Última troca de ordem, em ms. */
  orderedAt?: number;
  hunt: Hunt;
  /** Maior força com o capitão vencido. */
  record: number;
  /** Andares com o capitão vencido em cada masmorra, de 0 a 10. */
  cleared: Partial<Record<HuntId, number>>;
  /** Chaves de boss guardadas. */
  keys: Partial<Record<HuntId, number>>;
  /** Bosses vencidos em cada masmorra. */
  slain: Partial<Record<HuntId, number>>;
  /** Abates guardados por elemento, que invocam os chefes. */
  souls: Partial<Record<Element, number>>;
  /** Chefes de elemento já vencidos em cada dificuldade, até completar os 7. */
  beaten: Partial<Record<Difficulty, BossId[]>>;
  /** Invocações do Final Lord guardadas. */
  lordCalls: Partial<Record<Difficulty, number>>;
  /** Chefes já vencidos ao menos uma vez em cada dificuldade: a varinha só sai nessa vez. */
  firstWins: Partial<Record<Difficulty, BossId[]>>;
  kills: number;
  gold: number;
  essence: number;
  /** Quantidade por [peça][raridade]. */
  bag: number[][];
  /** Peças refinadas guardadas, uma por uma: não se misturam com as pilhas, e a fusão não as gasta. */
  refined: Required<Worn>[];
  /** Baús de boss guardados, do mais antigo para o mais novo. */
  bossChests: BossChest[];
  materials: Record<MaterialId, number>;
  /** Doses de elixir por grau. */
  elixirs: Record<number, number>;
  /** O time bebe o elixir sozinho nas masmorras de ar pesado. */
  autoElixir: boolean;
  /** Poções guardadas. */
  potions: Partial<Record<PotionId, number>>;
  /** Armas de treino fechadas, por tamanho. */
  wands: Record<WandId, number[]>;
  work: Work;
  /** Nível de cada prédio da vila. */
  buildings: Buildings;
  /** Proteção por falha, em pontos: `pity[faixa de nível][raridade de origem]`. Separada por nível para uma falha barata não valer numa peça cara. */
  pity: number[][];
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
  return { cls, level, xp: 0, skills, focus: null, wand: null, charges: {}, gear, abilities: [...startingAbilities(cls)], buffs: {}, autoPotions: false };
}

function assertClass(cls: ClassId): void {
  if (!CLASS_IDS.includes(cls)) throw new RuleError("class", "Classe desconhecida.");
}

/** Começo de um andar: primeira onda e vida cheia. */
export const newHunt = (id: HuntId, floor: number, locked = false): Hunt => ({
  id, floor, home: floor, locked, wave: 0, vitals: [], wins: 0, need: BOSSES_TO_CLIMB, falls: 0, shielded: false, challenge: false,
});

export const noMaterials = (): Record<MaterialId, number> => Object.fromEntries(MATERIAL_IDS.map((id) => [id, 0])) as Record<MaterialId, number>;

export const newWork = (now: number): Work => ({
  queue: [], elapsed: 0,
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

const FIRST_TEAM: readonly ClassId[] = ["warrior", "priest", "mage"];

export const brewSeedOf = (seed: number): number => step(seed ^ 0x5bd1e995).seed;

export function newGame(cls: ClassId, now: number, seed: number, ruler: Ruler | null = null): GameState {
  assertClass(cls);
  return {
    version: STATE_VERSION,
    seed,
    brewSeed: brewSeedOf(seed),
    ruler,
    heroes: [newHero(cls, 1, STARTING_SKILL)],
    team: [cls],
    activity: "dungeon",
    hunt: newHunt("rats", 1),
    record: 1,
    cleared: {},
    keys: {},
    slain: {},
    souls: {},
    beaten: {},
    lordCalls: {},
    firstWins: {},
    kills: 0,
    gold: 0,
    essence: 0,
    bag: emptyItems(),
    refined: [],
    bossChests: [],
    materials: noMaterials(),
    elixirs: {},
    autoElixir: true,
    potions: {},
    wands: noWands(),
    work: newWork(now),
    buildings: newBuildings(),
    pity: ITEM_LEVELS.map(() => TIERS.map(() => 0)),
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

/** Nível do herói mais forte. */
export const bestLevel = (state: Pick<GameState, "heroes">): number => Math.max(...state.heroes.map((h) => h.level));

/** Parte do ouro e da XP que o time de agora recebe. */
export const payOf = (state: Pick<GameState, "team">): number => teamPay(state.team.length);

/** Traz ao reino uma vocação que falta, no nível 1 e com a menor maestria de ataque do grupo. */
export function addHero(state: GameState, cls: ClassId): void {
  assertClass(cls);
  if (state.heroes.some((h) => h.cls === cls)) throw new RuleError("hero", "Esse herói já está com você.");
  const lowest = Math.min(...state.heroes.flatMap((h) => CLASSES[h.cls].skills.filter((id) => !GUARD_SKILLS.includes(id)).map((id) => h.skills[id]!.level)));
  state.heroes.push(newHero(cls, 1, lowest));
}

/** O reino de uma conta nova: as sete vocações de uma vez, com o trio clássico no time, todos parados. */
export function newKingdom(now: number, seed: number, ruler: Ruler | null = null): GameState {
  const state = newGame(FIRST_TEAM[0], now, seed, ruler);
  for (const cls of CLASS_IDS) if (cls !== FIRST_TEAM[0]) addHero(state, cls);
  state.team = [...FIRST_TEAM];
  state.activity = "idle";
  return state;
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

/** Quem caça também sobe maestria, 30% mais devagar que no treino e sem gastar a arma de treino. */
export const HUNT_TRAINING = 0.7;

/** Escolhe a maestria que recebe o treino inteiro. Nulo volta a treinar todas juntas. */
export function setFocus(state: GameState, cls: ClassId, skill: SkillId | null): void {
  const hero = heroOf(state, cls);
  if (skill !== null && !CLASSES[hero.cls].skills.includes(skill)) throw new RuleError("skill", `${CLASSES[hero.cls].name} não treina essa maestria.`);
  hero.focus = skill;
}

/** O herói está na masmorra agora, e não na vila. */
export const isInDungeon = ({ team, activity }: Pick<GameState, "team" | "activity">, cls: ClassId): boolean => activity === "dungeon" && team.includes(cls);

/** As que o jogador escolheu, mesmo que a luta em curso ainda use as antigas. */
export const chosenAbilities = ({ abilities, nextAbilities }: Hero): readonly ChoiceId[] => nextAbilities ?? abilities;

/** O herói como entra na próxima luta. */
export const withChosen = (hero: Hero): Hero => (hero.nextAbilities ? { ...hero, abilities: hero.nextAbilities } : hero);

/** A luta acabou ou foi abandonada: as trocas pedidas durante ela passam a valer. */
export function settleAbilities(state: Pick<GameState, "heroes">): void {
  for (const hero of state.heroes) {
    if (!hero.nextAbilities) continue;
    hero.abilities = hero.nextAbilities;
    delete hero.nextAbilities;
  }
}

/** Põe uma habilidade ou a passiva em um dos lugares. Se ela já está no outro, as duas trocam.
 * Na masmorra a luta em curso não muda: a troca espera a próxima. */
export function setAbility(state: GameState, cls: ClassId, slot: number, ability: ChoiceId): void {
  const hero = heroOf(state, cls);
  if (!Number.isInteger(slot) || slot < 0 || slot >= ABILITY_SLOTS) throw new RuleError("slot", `Cada herói leva ${ABILITY_SLOTS} habilidades.`);
  if (!choicesOf(cls).includes(ability)) throw new RuleError("ability", `${CLASSES[hero.cls].name} não tem essa habilidade.`);
  const chosen = [...chosenAbilities(hero)];
  const other = chosen.indexOf(ability);
  if (other === slot) return;
  if (other >= 0) chosen[other] = chosen[slot];
  chosen[slot] = ability;
  delete hero.nextAbilities;
  if (!isInDungeon(state, cls)) hero.abilities = chosen;
  else if (chosen.some((id, i) => id !== hero.abilities[i])) hero.nextAbilities = chosen; // desfeita antes da hora, a troca some
}

/** Grau do elixir que este estoque oferece para a força: o menor que serve. */
export function elixirFor(elixirs: GameState["elixirs"], power: number): number | null {
  const grades = Object.keys(elixirs).map(Number).filter((grade) => grade * 10 >= power && elixirs[grade] > 0);
  return grades.length ? Math.min(...grades) : null;
}

/** Nas masmorras de ar pesado, o grupo bebe uma dose ao começar o andar, se tiver. */
export function drinkElixir(state: GameState): void {
  const { hunt, elixirs } = state;
  if (!state.autoElixir || hunt.shielded || state.activity !== "dungeon" || !HUNT_TYPES[huntById(hunt.id).type].heavyAir) return;
  const grade = elixirFor(elixirs, powerOn(huntById(hunt.id), hunt.floor));
  if (grade === null) return;
  if (--elixirs[grade] === 0) delete elixirs[grade];
  hunt.shielded = true;
}

/** Tira uma do estoque e troca a que estava em efeito naquele uso. */
function takePotion(state: GameState, hero: Hero, id: PotionId): void {
  if (--state.potions[id]! === 0) delete state.potions[id];
  const { use } = POTIONS[id];
  hero.buffs[use] = { id, left: POTION_SECONDS };
  if (use === "xp") hero.xpPotionAt = state.clock;
}

const xpPotionReady = (hero: Hero, now: number): boolean => hero.xpPotionAt === undefined || now - hero.xpPotionAt >= XP_POTION_WAIT_MS;

/** O herói bebe agora, por ordem do jogador. */
export function drinkPotion(state: GameState, cls: ClassId, id: PotionId): void {
  const hero = heroOf(state, cls);
  if (!isPotion(id)) throw new RuleError("potion", "Poção desconhecida.");
  if (!state.potions[id]) throw new RuleError("potion", "Você não tem essa poção.");
  const { use, element, name } = POTIONS[id];
  if (!suits(id, cls)) throw new RuleError("potion", `${CLASSES[cls].name} não usa golpes de ${ELEMENTS[element!].name}.`);
  if (hero.buffs[use]?.id === id) throw new RuleError("potion", `${CLASSES[cls].name} já está com a ${name}.`);
  if (use === "xp" && !xpPotionReady(hero, state.clock)) throw new RuleError("potion", "Cada herói bebe uma Poção de XP por dia.");
  takePotion(state, hero, id);
}

/** No começo do andar, quem está no automático repõe o que acabou: o elemento que ele mais usa ali, o elemento do monstro e a XP. */
export function refillPotions(state: GameState): void {
  if (state.activity !== "dungeon") return;
  const thirsty = state.team.map((cls) => heroOf(state, cls)).filter(({ autoPotions }) => autoPotions);
  if (!thirsty.length || !Object.keys(state.potions).length) return;
  const foe = foeNow(state.hunt);
  for (const hero of thirsty) {
    const wanted: Record<(typeof POTION_USES)[number], () => PotionId | null> = {
      attack: () => strongest(state.potions, "attack", SKILLS[bestSkill(toFighter(hero), foe)].element!),
      guard: () => strongest(state.potions, "guard", foe.element),
      xp: () => (state.potions.xp && xpPotionReady(hero, state.clock) ? "xp" : null),
    };
    for (const use of POTION_USES) {
      const id = hero.buffs[use] ? null : wanted[use]();
      if (id) takePotion(state, hero, id);
    }
  }
}

/** Gasta o tempo de caçada das poções do time. */
export function wearPotions(state: GameState, seconds: number): void {
  for (const cls of state.team) {
    const { buffs } = heroOf(state, cls);
    for (const use of POTION_USES) {
      const buff = buffs[use];
      if (buff && (buff.left -= seconds) <= 0) delete buffs[use];
    }
  }
}

/** Liga ou desliga o automático do herói. Ligado na masmorra, ele já bebe. */
export function setAutoPotions(state: GameState, cls: ClassId, on: boolean): void {
  heroOf(state, cls).autoPotions = on === true;
  refillPotions(state);
}

/** Liga ou desliga o elixir automático do time. */
export function setAutoElixir(state: GameState, on: boolean): void {
  state.autoElixir = on === true;
  drinkElixir(state);
}

/** O que o time bebe ao começar um andar. */
export function drinkAll(state: GameState): void {
  drinkElixir(state);
  refillPotions(state);
}

/** Recomeça o andar, sem perder a escolha de andar, a trava e a dose já bebida. Um boss em andamento é abandonado. */
function restartFloor(state: GameState, now: number): void {
  state.clock = now;
  delete state.tally; // o analisador conta só a sessão: o mesmo time, sem sair da masmorra
  state.hunt = state.hunt.summon?.back ?? state.hunt;
  state.hunt = { ...state.hunt, wave: 0, vitals: [], wins: 0, need: BOSSES_TO_CLIMB, falls: 0, challenge: false };
  settleAbilities(state);
  drinkAll(state);
}

/** O que vem depois de uma luta. Não altera a caçada recebida. */
export function nextHunt(hunt: Hunt, win: boolean, vitals: Vital[]): Hunt {
  // Vencendo ou não o boss, o grupo volta ao andar de onde saiu, do começo.
  if (hunt.summon) return { ...hunt.summon.back, wave: 0, vitals: [] };
  if (hunt.challenge) return { ...hunt, challenge: false, wave: 0, vitals: [], shielded: false, wins: 0, falls: 0 };
  if (win && hunt.wave < stagesOn(huntById(hunt.id), hunt.floor)) return { ...hunt, wave: hunt.wave + 1, vitals };
  return { ...hunt, wave: 0, vitals: [], shielded: false, ...(win ? afterBoss(hunt) : afterFall(hunt)) };
}

function afterBoss({ floor, home, locked, wins, need }: Hunt): Partial<Hunt> {
  if (locked && floor >= home) return { wins: 0, falls: 0 };
  if (wins + 1 < need) return { wins: wins + 1, falls: 0 };
  return { floor: Math.min(FLOORS, floor + 1), wins: 0, need: BOSSES_TO_CLIMB, falls: 0 };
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
  // Quem fica mantém a ordem escolhida; quem entra ocupa o lugar padrão da vocação.
  const order = state.team.filter((cls) => team.includes(cls));
  for (const { cls } of byFrontOrder(heroes)) {
    if (order.includes(cls)) continue;
    const behind = order.findIndex((other) => FRONT_ORDER.indexOf(other) > FRONT_ORDER.indexOf(cls));
    order.splice(behind < 0 ? order.length : behind, 0, cls);
  }
  state.team = order;
  restartFloor(state, now);
}

export const ORDER_WAIT_MS = 60_000;

/** Milissegundos até a próxima troca de ordem. */
export const orderWait = ({ orderedAt }: Pick<GameState, "orderedAt">, now: number): number => Math.max(0, (orderedAt ?? -ORDER_WAIT_MS) + ORDER_WAIT_MS - now);

/** O primeiro vai na frente. A onda atual recomeça, e a vida e as recargas acompanham cada herói. */
export function setOrder(state: GameState, order: ClassId[], now: number): void {
  const same = Array.isArray(order) && order.length === state.team.length && state.team.every((cls) => order.includes(cls));
  if (!same) throw new RuleError("team", "A ordem precisa ter os mesmos heróis do time.");
  if (order.every((cls, i) => state.team[i] === cls)) return;
  const wait = orderWait(state, now);
  if (wait > 0) throw new RuleError("order", `Troque a ordem de novo em ${Math.ceil(wait / 1000)} s.`);
  const { vitals } = state.hunt;
  if (vitals.length) state.hunt = { ...state.hunt, vitals: order.map((cls) => vitals[state.team.indexOf(cls)]) };
  state.team = [...order];
  state.orderedAt = now;
  if (state.activity === "dungeon") state.clock = now;
}

/** Traz o grupo de volta para a vila. */
export function startTraining(state: GameState, now: number): void {
  if (state.activity === "training") throw new RuleError("activity", "O grupo já está treinando.");
  state.activity = "training";
  restartFloor(state, now);
}

/** Andar mais alto em que o grupo pode entrar: o seguinte ao último vencido. */
export const openFloor = ({ cleared }: Pick<GameState, "cleared">, id: HuntId): number => Math.min(FLOORS, (cleared[id] ?? 0) + 1);

/** Leva o grupo para a masmorra. */
export function setHunt(state: GameState, id: HuntId, floor: number, locked: boolean, now: number): void {
  const hunt = HUNTS.find((h) => h.id === id);
  if (!hunt) throw new RuleError("hunt", "Masmorra desconhecida.");
  // Quem já caça em um lugar pode continuar nele, mesmo que a exigência tenha mudado.
  if (id !== state.hunt.id && hunt.level > bestLevel(state)) throw new RuleError("hunt", `${hunt.name} exige nível ${hunt.level}.`);
  const open = openFloor(state, id);
  if (!Number.isInteger(floor) || floor < 1 || floor > open) throw new RuleError("floor", `Escolha um andar de 1 a ${open}.`);
  const { hunt: last } = state;
  const samePlace = last.id === id && last.floor === floor;
  if (state.activity === "training" || last.id !== id) delete state.tally;
  state.activity = "dungeon";
  state.hunt = { ...newHunt(id, floor, locked === true), shielded: samePlace && last.shielded };
  settleAbilities(state);
  state.clock = now;
  drinkAll(state);
}

/** Enfrenta o boss: pede o andar 10 vencido e gasta uma chave, vença ou não. */
export function challengeBoss(state: GameState, id: HuntId, now: number): void {
  const hunt = HUNTS.find((h) => h.id === id);
  if (!hunt) throw new RuleError("hunt", "Masmorra desconhecida.");
  if (id !== state.hunt.id && hunt.level > bestLevel(state)) throw new RuleError("hunt", `${hunt.name} exige nível ${hunt.level}.`);
  if (state.activity === "dungeon" && state.hunt.challenge && state.hunt.id === id) throw new RuleError("boss", "O grupo já está enfrentando o boss.");
  if ((state.cleared[id] ?? 0) < FLOORS) throw new RuleError("floor", `Vença o andar ${FLOORS} antes do boss.`);
  if (!state.keys[id]) throw new RuleError("key", "Falta a chave desta masmorra.");
  if (--state.keys[id]! === 0) delete state.keys[id];
  const { hunt: last } = state;
  const samePlace = last.id === id && last.floor === FLOORS;
  if (state.activity === "training" || last.id !== id) delete state.tally;
  state.activity = "dungeon";
  state.hunt = { ...newHunt(id, FLOORS, samePlace && last.locked), shielded: samePlace && last.shielded, challenge: true };
  settleAbilities(state);
  state.clock = now;
  drinkAll(state);
}

/** Invoca um chefe da aba Chefes: gasta os abates do elemento, ou a invocação do Lord, vença ou não. */
export function summonBoss(state: GameState, id: BossId, difficulty: Difficulty, now: number): void {
  if (!isBoss(id) || !isDifficulty(difficulty)) throw new RuleError("boss", "Chefe desconhecido.");
  if (state.activity === "dungeon" && state.hunt.summon) throw new RuleError("boss", "O grupo já está enfrentando um chefe.");
  if (state.activity === "dungeon" && state.hunt.challenge) throw new RuleError("boss", "O grupo está enfrentando o boss da masmorra.");
  spendCall(state, id, difficulty);
  const training = state.activity === "training";
  const { arena } = BOSSES[id];
  const back = state.hunt.summon?.back ?? { ...state.hunt, wave: 0, vitals: [], challenge: false };
  delete state.tally;
  state.activity = "dungeon";
  // `shielded`: o ar pesado não vale na luta de um chefe, e nenhum elixir é gasto.
  state.hunt = { ...newHunt(arena, FLOORS), challenge: true, shielded: true, summon: { boss: id, difficulty, back, ...(training && { training }) } };
  settleAbilities(state);
  state.clock = now;
  refillPotions(state);
}

function spendCall(state: GameState, id: BossId, difficulty: Difficulty): void {
  if (id === LORD) {
    if (!state.lordCalls[difficulty]) throw new RuleError("key", "Vença os 7 chefes nesta dificuldade para invocar o Lord.");
    state.lordCalls[difficulty]!--;
    return;
  }
  const { element } = BOSSES[id], { cost } = DIFFICULTIES[difficulty];
  if ((state.souls[element] ?? 0) < cost) throw new RuleError("key", `Faltam abates de ${ELEMENTS[element].name} para invocar.`);
  state.souls[element]! -= cost;
}

const wornBy = (hero: Hero): Worn[] => Object.values(hero.gear).filter((worn) => worn !== undefined);
const sumOf = (worn: readonly Worn[], part: (worn: Worn) => number): number => worn.reduce((sum, one) => sum + part(one), 0);
/** O ataque e a vida que a peça soma, com o refino. */
export const wornAttack = ({ kind, tier, plus }: Worn): number => attackOf(kind, tier) * refined(plus);
export const wornHealth = ({ kind, tier, plus }: Worn): number => healthOf(kind, tier) * refined(plus);
/** Pontos que as peças somam a uma maestria treinada. Só as que atacam ganham. */
export const extraMastery = (hero: Hero, id: SkillId): number => (SKILLS[id].element ? sumOf(wornBy(hero), ({ kind, tier }) => masteryOf(kind, tier)) : 0);

/** O efeito da poção que o herói bebeu, para a luta. */
function doseOf({ buffs }: Hero, use: "attack" | "guard"): { element: Element; part: number } | undefined {
  const buff = buffs[use];
  return buff && { element: POTIONS[buff.id].element!, part: POTIONS[buff.id].part };
}

export function toFighter(hero: Hero): Fighter {
  const worn = wornBy(hero);
  return {
    cls: hero.cls,
    level: hero.level,
    skills: Object.fromEntries((Object.entries(hero.skills) as [SkillId, Training][]).map(([id, { level }]) => [id, level + extraMastery(hero, id)])),
    attack: sumOf(worn, wornAttack),
    health: sumOf(worn, wornHealth),
    abilities: hero.abilities,
    ...(hero.buffs.attack || hero.buffs.guard ? { potions: { attack: doseOf(hero, "attack"), guard: doseOf(hero, "guard") } } : {}),
    stats: effectsOf(worn.map(wornStats)),
  };
}

export const fighters = (state: Pick<GameState, "heroes" | "team">): Fighter[] =>
  state.team.map((cls) => toFighter(state.heroes.find((h) => h.cls === cls)!));
