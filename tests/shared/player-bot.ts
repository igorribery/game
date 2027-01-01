// Jogador simulado, para medir o ritmo e o ouro com o motor real.
import { advance } from "../../shared/advance.js";
import { build, buildCost, BUILDING_IDS, materialsFor, missingToBuild, type BuildCost, type BuildingId } from "../../shared/buildings.js";
import { CLASSES, FIRST_CRAFT_RANK, ITEM_LEVELS, kindOf, PIECES, slotsOf, TIERS, WAND_IDS, type ClassId, type Kind, type Slot, type Tier, type WandId } from "../../shared/catalog.js";
import type { MaterialId } from "../../shared/materials.js";
import { FLOORS, foeOf, HUNT_TYPES, HUNTS, huntById, powerOn, reachOf, type HuntType } from "../../shared/dungeons.js";
import { equipBest, fuse, fuseCost, piecesToFuse, worthOf } from "../../shared/items.js";
import { MAX_PLUS, refine, refineCost } from "../../shared/refine.js";
import { openChests } from "../../shared/chests.js";
import { bestLevel, challengeBoss, elixirFor, fighters, newGame, openFloor, setHunt, setTeam, startTraining, addHero, type GameState, type Hero } from "../../shared/state.js";
import { buyWand, chargesOf, SECONDS_PER_CHARGE, setWand, WAND_SIZES, wandPrice } from "../../shared/wands.js";
import { elementsOf, POTION_SIZES, POTIONS, type PotionId, type PotionSize } from "../../shared/potions.js";
import { canCraft, CRAFT_CAP, elixirRecipe, FLOORS_PER_GRADE, forge, LOT_DOSES, missingFor, order, PIECE_RECIPES, pieceRecipe } from "../../shared/work.js";

const HALF_HOUR = 30 * 60_000;
const DAY = 24 * 3_600_000;
const FIRST_SESSION = 6 * 3_600_000;
/** Um dia de jogo: 14 horas na masmorra e 10 no treino. */
const TRAINING_PER_HUNT = 10 / 14;
const TRIO: ClassId[] = ["warrior", "mage", "archer"];
/** Meia hora em cada, quando não falta ouro. */
const ROUTINE: HuntType[] = ["items", "xp", "xp"];
const DOSES_PER_SESSION = 40;
/** Antes dele o jogador fica na masmorra inicial: não corre atrás de ouro nem de material. */
const BEGINNER_LEVEL = 8;
/** Tempo de sobra para a luta com o boss terminar. */
const BOSS_TIME = 5 * 60_000;

/** Dia em que cada marco foi atingido, e a parte do treino feita com varinha (`wandShare`). As primeiras 6 horas são de jogo contínuo, só na masmorra. */
export type Milestones = Partial<Record<string, number>>;

interface BotOptions {
  seed: number;
  days: number;
  solo?: ClassId;
  /** Gasta em varinhas o ouro que sobra da forja e dos elixires. */
  wands?: boolean;
  /** Refina o que os heróis usam com o ouro que sobra. */
  refines?: boolean;
  /** Para de jogar no fim da sessão em que isto for verdade. */
  enough?(reached: Milestones, day: number): boolean;
  /** Chamado a cada sessão, para medir. */
  watch?(state: GameState, day: number): void;
}

export function runBot({ seed, days, solo, wands, refines = true, enough, watch }: BotOptions): Milestones {
  const classes = solo ? [solo] : TRIO;
  const state = newGame(classes[0], 0, seed);
  const reached: Milestones = {};
  let turn = 0;
  /** Sessões de treino, contadas por herói, e quantas delas foram com varinha. */
  let sessions = 0, covered = 0;
  for (let now = 0; now <= days * DAY && !enough?.(reached, now / DAY); turn++) {
    now = fightBosses(state, now);
    chooseHunt(state, needsGold(state) ? "gold" : ROUTINE[turn % ROUTINE.length]);
    for (const end = now + HALF_HOUR; now < end; ) {
      now += now < FIRST_SESSION ? HALF_HOUR / 30 : HALF_HOUR;
      advance(state, now);
      state.chest = null;
      manage(state, classes, refines, wands);
      note(state, now / DAY, reached);
      watch?.(state, now / DAY);
    }
    if (now >= FIRST_SESSION && wands) buyWands(state);
    if (now >= FIRST_SESSION) {
      sessions += state.heroes.length;
      const charges = trainFor(state, TRAINING_TIME, now);
      covered += (charges * SECONDS_PER_CHARGE * 1000) / TRAINING_TIME;
      now += TRAINING_TIME;
    }
  }
  if (sessions) reached.wandShare = covered / sessions;
  return reached;
}

/** Gasta todas as chaves guardadas antes de voltar à caçada. */
function fightBosses(state: GameState, now: number): number {
  for (const { id } of HUNTS) {
    while (state.keys[id] && (state.cleared[id] ?? 0) >= FLOORS) {
      challengeBoss(state, id, now);
      advance(state, (now += BOSS_TIME));
      if (state.bossChests.length) openChests(state, { all: true });
      state.chest = null;
    }
  }
  return now;
}

/** Devolve as cargas de varinha que o time gastou. */
function trainFor(state: GameState, time: number, now: number): number {
  startTraining(state, now);
  return Object.values(advance(state, now + time).wands).reduce<number>((sum, used) => sum + used!, 0);
}

/** Deixa uma sessão de treino coberta para cada herói, enquanto sobrar ouro, e treina a skill mais baixa. */
function buyWands(state: GameState): void {
  const share = (state.gold - wandReserve(state)) / state.heroes.length;
  for (const hero of state.heroes) {
    const skill = nextToTrain(hero);
    const count = Math.min(wandsMissing(state, hero, skill), Math.floor(share / wandPrice(skill, 0)));
    if (count > 0) buyWand(state, skill, 0, count);
    if (chargesOf(state, hero, skill) > 0) setWand(state, hero.cls, skill);
  }
}

const TRAINING_TIME = HALF_HOUR * TRAINING_PER_HUNT;
/** Quantas varinhas pequenas faltam para cobrir a próxima sessão de treino do herói. */
const wandsMissing = (state: GameState, hero: Hero, skill: WandId): number =>
  Math.max(0, Math.ceil((TRAINING_TIME / 1000 / SECONDS_PER_CHARGE - chargesOf(state, hero, skill)) / WAND_SIZES[0].charges));
/** O ouro das varinhas da próxima sessão. O refino espera por ele. */
const wandBudget = (state: GameState): number =>
  state.heroes.length * Math.max(...state.heroes.map((hero) => {
    const skill = nextToTrain(hero);
    return wandsMissing(state, hero, skill) * wandPrice(skill, 0);
  }));

/** A arma da maestria mais baixa. O Guerreiro só paga o escudo elemental, que é caro, quando ele fica muito para trás. */
function nextToTrain({ cls, skills }: Hero): WandId {
  const level = (id: WandId) => skills[id]!.level + (id === "resistance" ? RARE_BEHIND : 0);
  return WAND_IDS.filter((id) => CLASSES[cls].skills.includes(id)).reduce((low, id) => (level(id) < level(low) ? id : low));
}
const RARE_BEHIND = 15;

/** O nível de item mais alto que o herói mais forte usa e a forja cria. */
const bestRank = (state: GameState): number => Math.max(FIRST_CRAFT_RANK, ITEM_LEVELS.findLastIndex((level) => level <= bestLevel(state)));
/** A raridade mais alta que o rei já sabe fazer nesse nível de item. */
const bestTier = (state: GameState): Tier => Math.min(CRAFT_CAP[bestRank(state)], PIECE_RECIPES.findLastIndex(({ level }) => level <= state.work.skills.forge.level)) as Tier;
const bestRecipe = (state: GameState) => pieceRecipe(bestRank(state), bestTier(state));

const elixirNow = (state: GameState) => elixirRecipe(Math.ceil(state.record / FLOORS_PER_GRADE));

/** Quer sempre ouro para duas peças e meia sessão de elixir, e o material do elixir, que só cai nas masmorras de ouro. */
function needsGold(state: GameState): boolean {
  if (bestLevel(state) < BEGINNER_LEVEL) return false; // quem começa segue na masmorra inicial
  const lots = DOSES_PER_SESSION / LOT_DOSES / 2;
  const elixir = elixirNow(state);
  const [[id, need]] = Object.entries(elixir.materials) as [MaterialId, number][];
  return state.gold < 2 * bestRecipe(state).gold + lots * elixir.gold || state.materials[id] < lots * need;
}

/** Peças que o rei sabe fazer nesta raridade, da que mais ajuda à que menos ajuda. */
function wishes(state: GameState, tier: Tier): { kind: Kind; gain: number }[] {
  return state.heroes.flatMap(({ cls, level }) => slotsOf(cls).map((slot) => {
    const kind = kindOf(slot, usableRank(level));
    return { kind, gain: worthOf({ kind, tier }) / wornWorth(state, slot)! };
  })).filter(({ kind }) => canCraft(kind, tier)).sort((a, b) => b.gain - a.gain || state.bag[b.kind][tier] - state.bag[a.kind][tier]);
}

/** Materiais que faltam para a peça mais desejada, para o elixir e para fundir. */
function missingMaterials(state: GameState): MaterialId[] {
  const [wanted] = wishes(state, bestTier(state));
  const needs: [MaterialId, number][] = [...(wanted ? Object.entries(pieceRecipe(wanted.kind, bestTier(state)).materials) : []), ...Object.entries(elixirNow(state).materials)] as [MaterialId, number][];
  if (state.bag.some((row, kind) => row[3] >= piecesToFuse(kind))) needs.push(["scale", TIERS[3].fuseScales]);
  // Do que mais falta ao que menos falta, em proporção ao que a receita pede.
  const short = needs.filter(([id, need]) => state.materials[id] < 2 * need).sort((a, b) => state.materials[a[0]] / a[1] - state.materials[b[0]] / b[1]);
  return [...new Set(short.map(([id]) => id))];
}

/** Ouro sobrando e forja parada: falta material, e só indo buscar ele o jogo anda. */
const starved = (state: GameState): boolean =>
  bestLevel(state) >= BEGINNER_LEVEL && state.gold >= bestRecipe(state).gold;

/** Entre as masmorras abertas do tipo, vai onde o time chega mais longe, de preferência atrás de um material que falta.
 * Com a forja parada, vai atrás do que mais falta, mesmo que ele more em outro tipo ou em uma faixa baixa. */
function chooseHunt(state: GameState, wanted: HuntType): void {
  const noAir = HUNT_TYPES[wanted].heavyAir && elixirFor(state.elixirs, powerOn(huntById(state.hunt.id), state.hunt.floor)) === null;
  const open = HUNTS.filter((hunt) => hunt.type === (noAir ? "items" : wanted) && hunt.level <= bestLevel(state));
  const missing = missingMaterials(state);
  const [first] = starved(state) ? missing : [];
  const holds = HUNTS.filter((hunt) => hunt.level <= bestLevel(state) && first !== undefined && hunt.materials.includes(first));
  const inType = open.filter((hunt) => hunt.materials.includes(first));
  const useful = inType.length ? inType : holds.length ? holds : open.filter((hunt) => hunt.materials.some((id) => missing.includes(id)));
  // O andar de cada faixa vale uma força diferente: o que se compara é a força alcançada.
  const ranked = (useful.length ? useful : open)
    .map((hunt) => {
      const reach = reachOf(fighters(state), hunt);
      return { id: hunt.id, reach, power: reach ? powerOn(hunt, reach) : 0 };
    })
    .sort((a, b) => b.power - a.power);
  setHunt(state, ranked[0].id, Math.min(openFloor(state, ranked[0].id), Math.max(1, ranked[0].reach)), false, state.seenAt);
}

function manage(state: GameState, classes: ClassId[], refining: boolean, wands = false): void {
  const next = classes[state.heroes.length];
  if (next) {
    addHero(state, next);
    // No trio, o Arqueiro leva a passiva: ela ajuda os três.
    if (next === "archer") state.heroes.at(-1)!.abilities = ["arrowRain", "barbedTips"];
    setTeam(state, state.heroes.map((h) => h.cls), state.seenAt);
  }
  equipBest(state);
  fuseAll(state);
  equipBest(state);
  buildAll(state);
  holdingMaterials(state, () => {
    brew(state);
    brewPotions(state);
    forgeAll(state);
  });
  if (refining) refineSpare(state, wands ? wandBudget(state) : 0);
}

/** Funde o que ainda pode melhorar alguém. O resto fica guardado, ou iria para o mercado. */
function fuseAll(state: GameState): void {
  for (let tier = 0 as Tier; tier < 6; tier++) {
    state.bag.forEach((row, kind) => {
      while (row[tier] >= piecesToFuse(kind) && improves(state, kind, (tier + 1) as Tier) && state.gold >= fuseCost(kind, tier) && state.materials.scale >= TIERS[tier].fuseScales) fuse(state, kind, tier, 0, false);
    });
  }
}

const wornWorth = (state: GameState, slot: Slot): number | null => {
  const hero = state.heroes.find(({ cls }) => slotsOf(cls).includes(slot));
  const worn = hero?.gear[slot];
  return hero ? (worn ? worthOf(worn) : 0) : null;
};
function improves(state: GameState, kind: Kind, tier: Tier): boolean {
  const worth = wornWorth(state, PIECES[kind].slot);
  return worth !== null && worthOf({ kind, tier }) > worth;
}

function brew(state: GameState): void {
  const grade = Math.ceil(state.record / FLOORS_PER_GRADE);
  const queued = state.work.queue.reduce((sum, { count }) => sum + count * LOT_DOSES, 0);
  const known = Math.min(grade, Math.floor((state.work.skills.alchemy.level + 1) / 2));
  // Um grau que ainda não alcança o andar só serve para treinar a alquimia.
  if (queued || (known === grade && (state.elixirs[known] ?? 0) >= DOSES_PER_SESSION)) return;
  if (!missingFor(state, elixirRecipe(known), 1)) order(state, { grade: known, count: 1 });
}

/** A obra seguinte de cada prédio que o herói mais forte já libera. */
const openWorks = (state: GameState): { id: BuildingId; cost: BuildCost }[] =>
  BUILDING_IDS.map((id) => ({ id, cost: buildCost(id, state.buildings[id])! })).filter(({ cost }) => cost && cost.level <= bestLevel(state));

/** Evolui o prédio mais barato que puder pagar, com o ouro que sobra da reserva da forja. */
function buildAll(state: GameState): void {
  for (;;) {
    const reserve = goldReserve(state);
    const [next] = openWorks(state).filter(({ id, cost }) => state.gold - reserve >= cost.gold && !missingToBuild(state, id)).sort((a, b) => a.cost.gold - b.cost.gold);
    if (!next) return;
    build(state, next.id, state.buildings[next.id]);
  }
}

/** Deixa de lado o material das próximas obras enquanto o rei trabalha. */
function holdingMaterials(state: GameState, work: () => void): void {
  const held: [MaterialId, number][] = [];
  for (const { cost } of openWorks(state)) {
    let left = cost.material;
    for (const id of materialsFor(cost)) {
      const kept = Math.min(left, state.materials[id]);
      state.materials[id] -= kept;
      left -= kept;
      held.push([id, kept]);
    }
  }
  work();
  for (const [id, kept] of held) state.materials[id] += kept;
}

/** Quem quer varinha não espera juntar para duas peças caras: guarda só o ouro do elixir. */
const wandReserve = (state: GameState): number => 2 * elixirNow(state).gold;
const goldReserve = (state: GameState): number => 2 * bestRecipe(state).gold + 2 * elixirNow(state).gold;

/** Refina primeiro o passo mais barato, só com o ouro que sobra depois da reserva da forja, do elixir e das varinhas, e sem gastar a essência da próxima obra. */
function refineSpare(state: GameState, forWands: number): void {
  const reserve = goldReserve(state) + forWands;
  const saved = Math.max(0, ...openWorks(state).map(({ cost }) => cost.essence));
  for (;;) {
    const steps = state.heroes.flatMap(({ cls, gear }) => slotsOf(cls).flatMap((slot) => (gear[slot] && (gear[slot]!.plus ?? 0) < MAX_PLUS ? [{ cls, slot, ...refineCost(gear[slot]!) }] : [])))
      .filter(({ gold, essence }) => state.gold - reserve >= gold && state.essence - saved >= essence).sort((a, b) => a.gold - b.gold);
    if (!steps.length) return;
    refine(state, steps[0].cls, steps[0].slot);
  }
}

/** Uma poção de ataque e uma de defesa guardadas para cada herói, do maior tamanho que o rei sabe fazer. */
function brewPotions(state: GameState): void {
  const { level } = state.work.skills.alchemy;
  const size = POTION_SIZES.findLastIndex((one) => one.level <= level) as PotionSize;
  if (size < 0 || state.work.queue.length) return;
  const foe = foeOf(huntById(state.hunt.id), state.hunt.floor);
  for (const hero of state.heroes) {
    hero.autoPotions = true;
    const wanted: PotionId[] = [`attack_${elementsOf(hero.cls)[0]}_${size}`, `guard_${foe.element}_${size}`];
    for (const potion of wanted) {
      if (!state.potions[potion] && state.gold > 2 * bestRecipe(state).gold && !missingFor(state, POTIONS[potion], 1)) order(state, { potion, count: 1 });
    }
  }
}

/** Faz a melhor peça que o rei consegue para o espaço mais fraco. Se nada melhora, repete a melhor: treina a forja e junta peças para fundir. */
function forgeOne(state: GameState): boolean {
  const top = bestTier(state);
  for (let tier = top; tier >= 0; tier--) {
    const options = wishes(state, tier as Tier).filter(({ kind }) => !missingFor(state, pieceRecipe(kind, tier as Tier), 1));
    if (options.length && (options[0].gain > 1 || tier === top)) {
      forge(state, { kind: options[0].kind, tier: tier as Tier, count: 1 });
      return true;
    }
  }
  return false;
}
/** A forja entrega na hora: trabalha até acabar o material da visita. */
function forgeAll(state: GameState): void {
  for (let i = 0; i < 200 && forgeOne(state); i++);
}
const usableRank = (level: number): number => ITEM_LEVELS.findLastIndex((needed) => needed <= level);

function note(state: GameState, day: number, reached: Milestones): void {
  const level = bestLevel(state);
  for (const target of [2, 8, 20, 50, 100, 200]) if (level >= target) reached[`level${target}`] ??= day;
  const best = Math.max(...state.bag.map((row) => row.findLastIndex((n) => n > 0)), ...state.heroes.flatMap((h) => Object.values(h.gear).map((worn) => worn!.tier)));
  for (const [tier, name] of [[2, "Rare"], [3, "Legendary"], [4, "Mythic"], [5, "Divine"], [6, "Celestial"]] as const) if (best >= tier) reached[`first${name}`] ??= day;
}

