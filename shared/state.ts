// Estado do jogo de uma conta, com criação, liberação de heróis, grupo e hunt.
// As funções alteram o estado recebido e lançam RuleError antes de qualquer mudança.
import { ABILITY_SLOTS, choicesOf, startingAbilities, type ChoiceId } from "./abilities.js";
import { bestSkill, byFrontOrder, STARTING_SKILL, teamPay, forceOf, MARCH_PART, type Fighter } from "./balance.js";
import { attackOf, CLASSES, damageElement, ELEMENTS, CLASS_IDS, GUARD_SKILLS, healthOf, ITEM_LEVELS, kindOf, masteryOf, MAX_TEAM, FRONT_ORDER, PIECES, SKILLS, slotsOf, TIERS, WAND_IDS, type ClassId, type Element, type Kind, type SkillId, type Slot, type Tier, type WandId } from "./catalog.js";
import { MATERIAL_IDS, type MaterialId } from "./materials.js";
import { fight, type FightResult, type Vital } from "./combat.js";
import { FLOORS, foeOf, HUNT_TYPES, huntById, HUNTS, powerOn, stagesOn, type HuntId } from "./dungeons.js";
import { step } from "./rng.js";
import { BOSS_STAGE } from "./waves.js";
import { newBuildings, type Buildings } from "./buildings.js";
import { BOSSES, DIFFICULTIES, foeNow, isBoss, isDifficulty, LORD, type BossId, type Difficulty } from "./bosses.js";
import { effectsOf, refined, wornStats, type Stats } from "./stats.js";
import { isPotion, POTION_SECONDS, POTION_USES, POTIONS, strongest, suits, XP_POTION_WAIT_MS, type Buffs, type PotionId } from "./potions.js";

export const STATE_VERSION = 32;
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
  /** Vida de quem saiu do time neste andar: se voltar, volta com ela. */
  bench?: Partial<Record<ClassId, number>>;
  /** Capitães vencidos neste andar, de `need` para subir. */
  wins: number;
  need: number;
  /** Quedas seguidas neste andar. */
  falls: number;
  /** O grupo bebeu elixir neste andar. */
  shielded: boolean;
  /** O grupo está enfrentando o boss: uma luta só, com a chave já gasta. */
  challenge: boolean;
  /** O boss da masmorra volta a cada luta, com outra chave, até acabarem ou o jogador desligar. */
  repeat?: boolean;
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
  /** Quando as cargas da arma em uso acabam, ele pega a próxima que tiver. Ausente: volta a treinar todas juntas. */
  nextWand?: boolean;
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
 * `paidGold` e `paidMaterials`: o que cada unidade custou, quando foi pedida com uma receita antiga. É o que o cancelamento devolve. */
export type Order = ({ grade: number } | { potion: PotionId }) & { count: number; paidGold?: number; paidMaterials?: Partial<Record<MaterialId, number>> };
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

/** De quem veio o baú: o boss de uma masmorra, o chefe dos andares dela, ou um da aba Chefes com a dificuldade. */
export type ChestSource = HuntId | `${HuntId}:captain` | `${BossId}:${Difficulty}`;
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
  /** Baús que os bosses e os chefes dos andares deram. */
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
  /** Baús de varinhas ganhos dos chefes, por tamanho. */
  wandChests: Partial<Record<number, number>>;
  /** Níveis que o rei ganhou em cada lugar. */
  work: Partial<Record<Workshop, number>>;
  /** O time ficou 12 horas sozinho na masmorra e saiu para treinar. */
  rested: boolean;
}

/** O que a caçada rendeu, para o analisador. Trocar o time, sair e voltar não recomeçam a conta: só outra masmorra, um chefe ou o botão Zerar. */
export interface Tally {
  /** Tempo lutando, com o jogo aberto ou fechado. */
  seconds: number;
  kills: number;
  gold: number;
  /** XP média que cada herói do time recebeu. */
  xp: number;
  /** Dano que cada herói deu, também o de quem já saiu do time. */
  damage: Partial<Record<ClassId, number>>;
  /** Tempo lutando e XP de cada herói, também de quem já saiu do time. Ausente em contagens antigas. */
  heroes?: Partial<Record<ClassId, { seconds: number; xp: number }>>;
  items: number[][];
  materials: Partial<Record<MaterialId, number>>;
  keys: number;
  /** Baús de boss e de chefe. Ausente em contagens de antes deles. */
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
  /** O time como começou a luta em curso, quando o jogador mudou algo no meio dela. Peça, poção e elixir valem na próxima. */
  held?: { fighters: Fighter[]; shielded: boolean; seed: number };
  /** Última troca de ordem ou de herói na masmorra, em ms. */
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
  /** Baús de varinhas por abrir, por tamanho: o jogador escolhe as maestrias. */
  wandChests: number[];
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
    wandChests: [0, 0, 0],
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

/** As maestrias que sobem sem varinha: só a que está em foco, ou todas. */
export const trainedSkills = ({ cls, focus }: Pick<Hero, "cls" | "focus">): readonly SkillId[] => (focus ? [focus] : CLASSES[cls].skills);

/** Pontos por minuto que cada maestria do herói vale no treino. Em foco, uma só recebe os de todas. */
const POINTS_PER_SKILL = 17.5;
/** Pontos por minuto do treino normal que a maestria recebe, dividido entre as que estão subindo. */
export function trainingRate(hero: Pick<Hero, "cls" | "focus">, skill: SkillId, trained = trainedSkills(hero)): number {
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

/** Antes de mudar o que um herói leva ou de gastar um sorteio: a luta em curso segue como começou. */
export function holdFight(state: GameState): void {
  if (!state.held && state.activity === "dungeon") state.held = { fighters: fighters(state), shielded: state.hunt.shielded, seed: state.seed };
}

/** A luta acabou ou foi abandonada: as trocas pedidas durante ela passam a valer. */
export function settleFight(state: Pick<GameState, "heroes" | "held">): void {
  delete state.held;
  for (const hero of state.heroes) {
    for (const buff of Object.values(hero.buffs)) delete buff.waits;
    if (!hero.nextAbilities) continue;
    hero.abilities = hero.nextAbilities;
    delete hero.nextAbilities;
  }
}

/** Quando a troca de habilidade deste herói passa a valer: na hora, na próxima onda, ou nunca, em luta com chefe ou boss. */
export function swapTime(state: Pick<GameState, "team" | "activity" | "hunt">, cls: ClassId): "now" | "wave" | "never" {
  if (!isInDungeon(state, cls)) return "now";
  return state.hunt.challenge ? "never" : "wave";
}

/** Põe uma habilidade ou a passiva em um dos lugares. Se ela já está no outro, as duas trocam.
 * Na masmorra a onda em curso não muda: a troca espera a próxima. */
export function setAbility(state: GameState, cls: ClassId, slot: number, ability: ChoiceId): void {
  const hero = heroOf(state, cls);
  if (!Number.isInteger(slot) || slot < 0 || slot >= ABILITY_SLOTS) throw new RuleError("slot", `Cada herói leva ${ABILITY_SLOTS} habilidades.`);
  if (!choicesOf(cls).includes(ability)) throw new RuleError("ability", `${CLASSES[hero.cls].name} não tem essa habilidade.`);
  const time = swapTime(state, cls);
  if (time === "never") throw new RuleError("boss", "Na luta com chefe não dá para trocar de habilidade.");
  const chosen = [...chosenAbilities(hero)];
  const other = chosen.indexOf(ability);
  if (other === slot) return;
  if (other >= 0) chosen[other] = chosen[slot];
  chosen[slot] = ability;
  delete hero.nextAbilities;
  if (time === "now") hero.abilities = chosen;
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

/** Tira uma do estoque e troca a que estava em efeito naquele uso. `during`: no meio de uma luta. */
function takePotion(state: GameState, hero: Hero, id: PotionId, during: boolean): void {
  if (during) holdFight(state);
  if (--state.potions[id]! === 0) delete state.potions[id];
  const { use } = POTIONS[id];
  hero.buffs[use] = { id, left: POTION_SECONDS, ...(during && { waits: true }) };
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
  takePotion(state, hero, id, isInDungeon(state, cls));
}

/** No começo do andar, quem está no automático repõe o que acabou: o elemento que ele mais usa ali, o elemento do monstro e a XP. */
export function refillPotions(state: GameState, during = false): void {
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
      if (id) takePotion(state, hero, id, during);
    }
  }
}

/** Gasta o tempo de caçada das poções do time. */
export function wearPotions(state: GameState, seconds: number): void {
  for (const cls of state.team) {
    const { buffs } = heroOf(state, cls);
    for (const use of POTION_USES) {
      const buff = buffs[use];
      if (buff && !buff.waits && (buff.left -= seconds) <= 0) delete buffs[use];
    }
  }
}

/** Liga ou desliga o automático do herói. Ligado na masmorra, ele já bebe. */
export function setAutoPotions(state: GameState, cls: ClassId, on: boolean): void {
  heroOf(state, cls).autoPotions = on === true;
  refillPotions(state, true);
}

/** Liga ou desliga o elixir automático do time. A dose vale da próxima luta em diante: na última do andar, ele espera o seguinte. */
export function setAutoElixir(state: GameState, on: boolean): void {
  state.autoElixir = on === true;
  const { challenge, id, floor, wave } = state.hunt;
  if (challenge || wave >= stagesOn(huntById(id), floor)) return;
  holdFight(state);
  drinkElixir(state);
}

/** O que o time bebe ao começar um andar. */
export function drinkAll(state: GameState): void {
  drinkElixir(state);
  refillPotions(state);
}

/** A caçada no começo do andar dela: vida cheia e magias prontas, e ninguém lembra de quem saiu. */
const fromStart = ({ bench: _bench, repeat: _repeat, ...hunt }: Hunt): Hunt => ({ ...hunt, wave: 0, vitals: [] });

/** Recomeça o andar, sem perder a escolha de andar, a trava e a dose já bebida. Um boss em andamento é abandonado. */
function restartFloor(state: GameState, now: number): void {
  state.clock = now;
  state.hunt = { ...fromStart(state.hunt.summon?.back ?? state.hunt), wins: 0, need: BOSSES_TO_CLIMB, falls: 0, challenge: false };
  settleFight(state);
  drinkAll(state);
}

/** O que vem depois de uma luta. Não altera a caçada recebida. */
export function nextHunt(hunt: Hunt, win: boolean, vitals: Vital[]): Hunt {
  // Vencendo ou não o boss, o grupo volta ao andar de onde saiu, do começo.
  if (hunt.summon) return fromStart(hunt.summon.back);
  if (hunt.challenge) return { ...fromStart(hunt), challenge: false, shielded: false, wins: 0, falls: 0 };
  if (win && hunt.wave < stagesOn(huntById(hunt.id), hunt.floor)) return { ...hunt, wave: hunt.wave + 1, vitals };
  return { ...fromStart(hunt), shielded: false, ...(win ? afterBoss(hunt) : afterFall(hunt)) };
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

const LUCK_SPREAD = 0.05;

/** A luta em curso, com a sorte que a semente guarda para ela. Não altera o estado. `until`: só até este segundo dela. */
export function fightNow(state: GameState, until?: number): FightResult {
  const { hunt, held } = state;
  const shielded = held?.shielded ?? hunt.shielded;
  const force = forceOf(held?.fighters ?? fighters(state), foeNow(hunt), HUNT_TYPES[huntById(hunt.id).type].heavyAir && !shielded);
  const luck = step(held?.seed ?? state.seed);
  // Os críticos saem de uma semente própria: a luta inteira gasta um sorteio só.
  let crits = luck.seed;
  const roll = (): number => {
    const next = step(crits);
    crits = next.seed;
    return next.value;
  };
  return fight(force, hunt.floor, hunt.challenge ? BOSS_STAGE : hunt.wave, { luck: 1 + (luck.value * 2 - 1) * LUCK_SPREAD, roll, vitals: hunt.vitals, until });
}

/** Segundo que vem antes de qualquer golpe. */
const BEFORE_FIGHT = -1;

/** Vida e recargas de cada herói do time neste instante da luta. */
function vitalsNow(state: GameState, now: number): Vital[] {
  const march = fightNow(state, BEFORE_FIGHT).rest * MARCH_PART;
  return fightNow(state, (now - state.clock) / 1000 - march).vitals;
}

/** O time continua o andar de outro jeito: a onda recomeça, e ninguém ganha vida nem recarga.
 * Quem entra traz a vida com que saiu deste andar, ou cheia, e todas as magias em recarga. */
function continueFloor(state: GameState, order: ClassId[], now: number): void {
  const vitals = new Map(vitalsNow(state, now).map((vital, i) => [state.team[i], vital]));
  const bench = { ...state.hunt.bench };
  for (const [cls, { life }] of vitals) if (!order.includes(cls)) bench[cls] = life;
  settleFight(state);
  const entering = (cls: ClassId): Vital => ({ life: bench[cls] ?? 1, ready: {} });
  state.hunt = { ...state.hunt, vitals: order.map((cls) => vitals.get(cls) ?? entering(cls)) };
  for (const cls of order) delete bench[cls];
  if (Object.keys(bench).length) state.hunt.bench = bench;
  else delete state.hunt.bench;
  state.team = order;
  state.clock = now;
  state.hunt.vitals = fightNow(state, BEFORE_FIGHT).vitals; // escreve a recarga cheia de quem entrou
}

/** Na masmorra, o time muda uma vez a cada 60 s: a ordem ou um herói. Na vila não há espera. */
export const ORDER_WAIT_MS = 60_000;

/** Milissegundos até a próxima mudança do time. */
export const orderWait = ({ orderedAt, activity }: Pick<GameState, "orderedAt" | "activity">, now: number): number =>
  (activity === "dungeon" && orderedAt !== undefined ? Math.max(0, orderedAt + ORDER_WAIT_MS - now) : 0);

function assertRested(state: GameState, now: number): void {
  const wait = orderWait(state, now);
  if (wait > 0) throw new RuleError("order", `Mude o time de novo em ${Math.ceil(wait / 1000)} s.`);
}

/** Troca quem luta. Na masmorra o time continua a onda em que está; um boss em andamento é abandonado, com a chave. */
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
  if (order.length === state.team.length && order.every((cls, i) => state.team[i] === cls)) return;
  assertRested(state, now);
  if (state.activity !== "dungeon" || state.hunt.challenge) {
    state.team = order;
    restartFloor(state, now);
  } else continueFloor(state, order, now);
  if (state.activity === "dungeon") state.orderedAt = now;
}

/** O primeiro vai na frente. A luta atual recomeça, e a vida e as recargas de agora acompanham cada herói. */
export function setOrder(state: GameState, order: ClassId[], now: number): void {
  const same = Array.isArray(order) && order.length === state.team.length && state.team.every((cls) => order.includes(cls));
  if (!same) throw new RuleError("team", "A ordem precisa ter os mesmos heróis do time.");
  if (order.every((cls, i) => state.team[i] === cls)) return;
  assertRested(state, now);
  if (state.activity !== "dungeon") {
    state.team = [...order];
    return;
  }
  continueFloor(state, [...order], now);
  state.orderedAt = now;
}

/** Traz o grupo de volta para a vila. Quem já treina segue como está: a luta pode ter acabado enquanto o jogador clicava em Sair. */
export function startTraining(state: GameState, now: number): void {
  if (state.activity === "training") return;
  state.activity = "training";
  restartFloor(state, now);
}

/** Andar mais alto em que o grupo pode entrar: o seguinte ao último vencido. */
export const openFloor = ({ cleared }: Pick<GameState, "cleared">, id: HuntId): number => Math.min(FLOORS, (cleared[id] ?? 0) + 1);

/** Leva o grupo para a masmorra, do começo do andar. Travar ou soltar o andar em que ele já está não mexe na luta. */
export function setHunt(state: GameState, id: HuntId, floor: number, locked: boolean, now: number): void {
  const hunt = HUNTS.find((h) => h.id === id);
  if (!hunt) throw new RuleError("hunt", "Masmorra desconhecida.");
  // Quem já caça em um lugar pode continuar nele, mesmo que a exigência tenha mudado.
  if (id !== state.hunt.id && hunt.level > bestLevel(state)) throw new RuleError("hunt", `${hunt.name} exige nível ${hunt.level}.`);
  const open = openFloor(state, id);
  if (!Number.isInteger(floor) || floor < 1 || floor > open) throw new RuleError("floor", `Escolha um andar de 1 a ${open}.`);
  const { hunt: last } = state;
  const samePlace = last.id === id && last.floor === floor;
  if (samePlace && state.activity === "dungeon" && !last.challenge && last.locked !== (locked === true)) {
    state.hunt = { ...last, home: floor, locked: locked === true };
    return;
  }
  if (last.id !== id) delete state.tally;
  state.activity = "dungeon";
  state.hunt = { ...newHunt(id, floor, locked === true), shielded: samePlace && last.shielded };
  settleFight(state);
  state.clock = now;
  drinkAll(state);
}

/** Gasta uma chave da masmorra, se houver. */
function spendKey({ keys }: GameState, id: HuntId): boolean {
  if (!keys[id]) return false;
  if (--keys[id]! === 0) delete keys[id];
  return true;
}

/** Enfrenta o boss: pede o andar 10 vencido e gasta uma chave, vença ou não. `repeat`: de novo a cada luta, enquanto houver chave. */
export function challengeBoss(state: GameState, id: HuntId, now: number, repeat = false): void {
  const hunt = HUNTS.find((h) => h.id === id);
  if (!hunt) throw new RuleError("hunt", "Masmorra desconhecida.");
  if (id !== state.hunt.id && hunt.level > bestLevel(state)) throw new RuleError("hunt", `${hunt.name} exige nível ${hunt.level}.`);
  if (state.activity === "dungeon" && state.hunt.challenge && state.hunt.id === id) throw new RuleError("boss", "O grupo já está enfrentando o boss.");
  if ((state.cleared[id] ?? 0) < FLOORS) throw new RuleError("floor", `Vença o andar ${FLOORS} antes do boss.`);
  if (!spendKey(state, id)) throw new RuleError("key", "Falta a chave desta masmorra.");
  const { hunt: last } = state;
  const samePlace = last.id === id && last.floor === FLOORS;
  if (last.id !== id) delete state.tally;
  state.activity = "dungeon";
  state.hunt = { ...newHunt(id, FLOORS, samePlace && last.locked), shielded: samePlace && last.shielded, challenge: true, ...(repeat === true && { repeat: true }) };
  settleFight(state);
  state.clock = now;
  drinkAll(state);
}

/** Liga ou desliga a sequência do boss, sem mexer na luta em curso. */
export function setRepeat(state: GameState, on: boolean): void {
  const { activity, hunt } = state;
  if (activity !== "dungeon" || !hunt.challenge || hunt.summon) throw new RuleError("boss", "O grupo não está enfrentando o boss.");
  const { repeat: _repeat, ...once } = hunt;
  state.hunt = on === true ? { ...once, repeat: true } : once;
}

/** Depois de uma luta em sequência: outra chave, outra luta, do começo. Sem chave, o grupo fica no andar. */
export function faceAgain(state: GameState): void {
  if (spendKey(state, state.hunt.id)) state.hunt = { ...state.hunt, challenge: true, repeat: true };
}

/** Invoca um chefe da aba Chefes: os abates do elemento, ou a invocação do Lord, só são gastos na vitória. */
export function summonBoss(state: GameState, id: BossId, difficulty: Difficulty, now: number): void {
  if (!isBoss(id) || !isDifficulty(difficulty)) throw new RuleError("boss", "Chefe desconhecido.");
  if (state.activity === "dungeon" && state.hunt.summon) throw new RuleError("boss", "O grupo já está enfrentando um chefe.");
  if (state.activity === "dungeon" && state.hunt.challenge) throw new RuleError("boss", "O grupo está enfrentando o boss da masmorra.");
  assertCall(state, id, difficulty);
  const training = state.activity === "training";
  const { arena } = BOSSES[id];
  const back = state.hunt.summon?.back ?? { ...fromStart(state.hunt), challenge: false };
  delete state.tally;
  state.activity = "dungeon";
  // `shielded`: o ar pesado não vale na luta de um chefe, e nenhum elixir é gasto.
  state.hunt = { ...newHunt(arena, FLOORS), challenge: true, shielded: true, summon: { boss: id, difficulty, back, ...(training && { training }) } };
  settleFight(state);
  state.clock = now;
  refillPotions(state);
}

/** O preço da invocação tem de estar na mão, mas ainda não é gasto. */
function assertCall(state: GameState, id: BossId, difficulty: Difficulty): void {
  if (id === LORD) {
    if (!state.lordCalls[difficulty]) throw new RuleError("key", "Vença os 7 chefes nesta dificuldade para invocar o Lord.");
    return;
  }
  const { element } = BOSSES[id];
  if ((state.souls[element] ?? 0) < DIFFICULTIES[difficulty].cost) throw new RuleError("key", `Faltam abates de ${ELEMENTS[element].name} para invocar.`);
}

/** Cobra a invocação de um chefe vencido. */
export function spendCall(state: GameState, id: BossId, difficulty: Difficulty): void {
  if (id === LORD) state.lordCalls[difficulty]!--;
  else state.souls[BOSSES[id].element]! -= DIFFICULTIES[difficulty].cost;
}

const wornBy = (hero: Hero): Worn[] => Object.values(hero.gear).filter((worn) => worn !== undefined);
const sumOf = (worn: readonly Worn[], part: (worn: Worn) => number): number => worn.reduce((sum, one) => sum + part(one), 0);
/** O ataque e a vida que a peça soma, com o refino. */
export const wornAttack = ({ kind, tier, plus }: Worn): number => attackOf(kind, tier) * refined(plus);
export const wornHealth = ({ kind, tier, plus }: Worn): number => healthOf(kind, tier) * refined(plus);
/** Pontos que as peças somam a uma maestria treinada. Só as que atacam ganham. */
export const extraMastery = (hero: Hero, id: SkillId): number => (damageElement(id) ? outfitOf(hero).mastery : 0);

/** O efeito da poção que o herói bebeu, para a luta. */
function doseOf({ buffs }: Hero, use: "attack" | "guard"): { element: Element; part: number } | undefined {
  const buff = buffs[use];
  return buff && { element: POTIONS[buff.id].element!, part: POTIONS[buff.id].part };
}

/** O que as peças vestidas somam, todas juntas. */
interface Outfit { attack: number; health: number; mastery: number; stats: Readonly<Stats> }
/** Cada luta pergunta pelos mesmos conjuntos: a conta só é refeita quando uma peça muda. */
const KNOWN_OUTFITS = new Map<string, Outfit>();
const OUTFITS_KEPT = 1000;
function outfitOf(hero: Hero): Outfit {
  const worn = wornBy(hero);
  const key = worn.map(({ kind, tier, plus }) => `${kind}.${tier}.${plus ?? 0}`).join();
  const known = KNOWN_OUTFITS.get(key);
  if (known) return known;
  const outfit: Outfit = {
    attack: sumOf(worn, wornAttack),
    health: sumOf(worn, wornHealth),
    mastery: sumOf(worn, ({ kind, tier }) => masteryOf(kind, tier)),
    stats: Object.freeze(effectsOf(worn.map(wornStats))),
  };
  if (KNOWN_OUTFITS.size >= OUTFITS_KEPT) KNOWN_OUTFITS.clear();
  KNOWN_OUTFITS.set(key, outfit);
  return outfit;
}

export function toFighter(hero: Hero): Fighter {
  const { attack, health, mastery, stats } = outfitOf(hero);
  return {
    cls: hero.cls,
    level: hero.level,
    skills: Object.fromEntries((Object.entries(hero.skills) as [SkillId, Training][]).map(([id, { level }]) => [id, level + (damageElement(id) ? mastery : 0)])),
    attack,
    health,
    abilities: hero.abilities,
    ...(hero.buffs.attack || hero.buffs.guard ? { potions: { attack: doseOf(hero, "attack"), guard: doseOf(hero, "guard") } } : {}),
    stats,
  };
}

export const fighters = (state: Pick<GameState, "heroes" | "team">): Fighter[] =>
  state.team.map((cls) => toFighter(state.heroes.find((h) => h.cls === cls)!));
