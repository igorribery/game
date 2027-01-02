// O trabalho do rei: receitas, a forja, que entrega na hora, a fila da alquimia e a skill de cada lugar.
import { mob } from "./balance.js";
import { bonusOf } from "./buildings.js";
import { FIRST_CRAFT_RANK, LEVEL_GOLD, PIECES, placeOf, rankOf, TIERS, type Kind, type Tier } from "./catalog.js";
import { FLOORS, HUNT_TYPES, HUNTS, powerOn } from "./dungeons.js";
import { MATERIALS, materialsOf, type MaterialId } from "./materials.js";
import { isPotion, POTIONS } from "./potions.js";
import { step } from "./rng.js";
import { bestLevel, RuleError, type GameState, type Order, type PieceOrder, type Report, type Training } from "./state.js";

export const MAX_ORDERS = 10;
export const MAX_COUNT = 999;
export const LOT_DOSES = 10;
export const FLOORS_PER_GRADE = 10;
export const HORN_FROM_GRADE = 9;
/** Grau de elixir que protege contra monstros desta força: um a cada dez. */
export const gradeFor = (power: number): number => Math.ceil(power / FLOORS_PER_GRADE);
/** O maior grau que alguma masmorra pede. */
export const MAX_GRADE = Math.max(...HUNTS.filter(({ type }) => HUNT_TYPES[type].heavyAir).map((def) => gradeFor(powerOn(def, FLOORS))));
/** Muco ou pó de um lote. Depois do grau `flatTo`, cada grau pede `perGrade` a mais. */
const LOT_MATERIAL = { base: 5, flatTo: 2, perGrade: 1 };
/** Pontos de um lote, vezes o grau: a skill acompanha a subida do time. */
const LOT_POINTS = 6;
const LOT_SECONDS = 180;
/** Quantos monstros comuns pagam uma dose, no último andar do grau. */
const DOSE_IN_MOBS = 12;
const FUSION_BONUS = { from: 30, perLevel: 1, max: 20 };

export interface Recipe {
  materials: Partial<Record<MaterialId, number>>;
  gold: number;
  /** Nível exigido na skill do lugar. */
  level: number;
  /** Pontos de skill de cada unidade pronta. */
  points: number;
}
/** Receita da Alquimia, que leva tempo. */
export interface BrewRecipe extends Recipe { seconds: number }

/** O que uma raridade pede em qualquer peça. */
interface TierRecipe extends Omit<Recipe, "materials"> {
  /** Quantidade de cada material, do principal ao último: um tipo na Comum, seis na Divina. */
  amounts: readonly number[];
}

/** No primeiro nível de item. A Celestial só nasce da fusão. */
export const PIECE_RECIPES: readonly TierRecipe[] = [
  { amounts: [10], gold: 40, level: 1, points: 4 },
  { amounts: [18, 12], gold: 220, level: 5, points: 10 },
  { amounts: [28, 21, 19], gold: 1000, level: 10, points: 32 },
  { amounts: [42, 32, 26, 20], gold: 4000, level: 18, points: 120 },
  { amounts: [730, 570, 480, 400, 330], gold: 105_000, level: 28, points: 2500 },
  { amounts: [17_000, 13_500, 11_400, 9800, 8200, 7200], gold: 3_000_000, level: 55, points: 65_000 },
];

/** A maior raridade que a forja cria em cada nível de ITEM_LEVELS, a partir de FIRST_CRAFT_RANK. Acima dela a peça só vem de queda ou fusão: ninguém fica no nível baixo tempo bastante para pagar uma Mítica. */
export const CRAFT_CAP: readonly Tier[] = [0, 2, 3, 3, 4, 4, 5, 5, 5];
export const canCraft = (kind: Kind, tier: Tier): boolean => rankOf(kind) >= FIRST_CRAFT_RANK && tier <= CRAFT_CAP[rankOf(kind)];

/** Os materiais são da faixa de nível da peça e da faixa logo antes. O nível também encarece o ouro. */
export function pieceRecipe(kind: Kind, tier: Tier): Recipe {
  const { amounts, gold, ...rest } = PIECE_RECIPES[tier];
  const { cls, slot } = PIECES[kind];
  const rank = rankOf(kind);
  const ids = materialsOf(cls, placeOf(slot), rank, amounts.length);
  return { ...rest, gold: gold * LEVEL_GOLD[rank], materials: Object.fromEntries(amounts.map((need, i) => [ids[i], need])) };
}

const lotMaterial = (grade: number): number => LOT_MATERIAL.base + LOT_MATERIAL.perGrade * Math.max(0, grade - LOT_MATERIAL.flatTo);

/** Um lote de elixir. O preço cresce junto com o ouro dos monstros. */
export const elixirRecipe = (grade: number): BrewRecipe => ({
  materials: { [grade < HORN_FROM_GRADE ? "slime" : "horn"]: lotMaterial(grade) },
  gold: Math.round(LOT_DOSES * DOSE_IN_MOBS * mob(grade * FLOORS_PER_GRADE).gold),
  seconds: LOT_SECONDS,
  level: grade * 2 - 1,
  points: LOT_POINTS * grade,
});

export const recipeOf = (order: Order): BrewRecipe => ("potion" in order ? POTIONS[order.potion] : elixirRecipe(order.grade));

/** Pontos para sair deste nível. */
export const workCost = (level: number): number => 90 * 1.1 ** (level - 1);
/** Quanto um ferreiro experiente aumenta a chance de fusão, em % da própria chance. */
export const fusionBonus = (level: number): number => Math.min(FUSION_BONUS.max, Math.max(0, level - FUSION_BONUS.from) * FUSION_BONUS.perLevel);

const isCount = (value: unknown, max: number): boolean => Number.isInteger(value) && (value as number) >= 1 && (value as number) <= max;

function assertMakes(known: unknown, count: number): void {
  if (!known) throw new RuleError("recipe", "O rei não sabe fazer isso.");
  if (!isCount(count, MAX_COUNT)) throw new RuleError("count", `Escolha de 1 a ${MAX_COUNT}.`);
}

/** O que falta para fazer `count` unidades. Nulo: pode fazer. */
export function missingFor({ gold, materials }: Pick<GameState, "gold" | "materials">, recipe: Recipe, count: number): string | null {
  for (const [id, need] of Object.entries(recipe.materials) as [MaterialId, number][]) {
    if (materials[id] < need * count) return `Falta ${MATERIALS[id].name.toLowerCase()}.`;
  }
  return gold < recipe.gold * count ? "Falta ouro." : null;
}

/** Tira do estoque, ou devolve quando `sign` é 1. */
function pay(state: GameState, recipe: Recipe, count: number, sign: 1 | -1): void {
  state.gold += sign * recipe.gold * count;
  for (const [id, need] of Object.entries(recipe.materials) as [MaterialId, number][]) state.materials[id] += sign * need * count;
}

/** Faz as peças na hora: paga, entrega e dá os pontos de skill. */
export function forge(state: GameState, { kind, tier, count }: PieceOrder): void {
  assertMakes(Number.isInteger(kind) && PIECES[kind] && Number.isInteger(tier) && PIECE_RECIPES[tier], count);
  if (rankOf(kind) < FIRST_CRAFT_RANK) throw new RuleError("recipe", `Peça de nível ${PIECES[kind].level} não se cria na forja.`);
  if (!canCraft(kind, tier)) throw new RuleError("recipe", `Peça de nível ${PIECES[kind].level} só se cria até ${TIERS[CRAFT_CAP[rankOf(kind)]].name}.`);
  const recipe = pieceRecipe(kind, tier);
  if (state.work.skills.forge.level < recipe.level) throw new RuleError("level", `Precisa de nível ${recipe.level} na forja.`);
  if (PIECES[kind].level > bestLevel(state)) throw new RuleError("level", `${PIECES[kind].name} exige um herói no nível ${PIECES[kind].level}.`);
  const missing = missingFor(state, recipe, count);
  if (missing) throw new RuleError("cost", missing);
  pay(state, recipe, count, -1);
  state.bag[kind][tier] += count;
  learn(state.work.skills.forge, recipe.points * count);
}

const sameItem = (a: Order, b: Order): boolean => ("potion" in a ? "potion" in b && a.potion === b.potion : "grade" in b && a.grade === b.grade);

/** Põe um pedido na fila da Alquimia. O material e o ouro saem na hora. */
export function order(state: GameState, wanted: Order): void {
  assertMakes("potion" in wanted ? isPotion(wanted.potion) : isCount(wanted.grade, MAX_COUNT), wanted.count);
  if ("potion" in wanted && POTIONS[wanted.potion].closed) throw new RuleError("closed", POTIONS[wanted.potion].closed!);
  const recipe = recipeOf(wanted);
  const { queue, skills } = state.work;
  const last = queue.at(-1);
  // Um pedido pago com receita antiga fica separado: os dois devolvem coisas diferentes.
  const joins = last !== undefined && last.paidGold === undefined && last.paidMaterials === undefined && sameItem(last, wanted);
  if (skills.alchemy.level < recipe.level) throw new RuleError("level", `Precisa de nível ${recipe.level} na alquimia.`);
  if (!joins && queue.length >= MAX_ORDERS) throw new RuleError("queue", "A fila está cheia.");
  const missing = missingFor(state, recipe, wanted.count);
  if (missing) throw new RuleError("cost", missing);
  pay(state, recipe, wanted.count, -1);
  if (joins) last.count += wanted.count;
  else queue.push(wanted);
}

/** Tira um pedido da fila e devolve tudo o que ainda não ficou pronto. */
export function cancelOrder(state: GameState, index: number, expected: Order): void {
  const { queue } = state.work;
  // A fila anda sozinha: sem conferir, um clique atrasado cancelaria outro pedido.
  if (!Number.isInteger(index) || !queue[index] || !sameItem(queue[index], expected)) throw new RuleError("queue", "Esse pedido já saiu da fila.");
  const [gone] = queue.splice(index, 1);
  const recipe = recipeOf(gone);
  pay(state, { ...recipe, gold: gone.paidGold ?? recipe.gold, materials: gone.paidMaterials ?? recipe.materials }, gone.count, 1);
  if (index === 0) state.work.elapsed = 0;
}

/** A Alquimia trabalha até `until`, ou até a fila acabar. */
export function advanceWork(state: GameState, until: number, report: Report): void {
  const { work } = state;
  while (work.clock < until && work.queue.length) {
    const left = recipeOf(work.queue[0]).seconds * 1000 - work.elapsed;
    if (work.clock + left > until) {
      work.elapsed += until - work.clock;
      break;
    }
    work.clock += left;
    work.elapsed = 0;
    finishOne(state, work.queue[0], report);
  }
  work.clock = Math.max(work.clock, until);
}

/** Sorte do prédio da Alquimia: 1 quando sai uma unidade a mais. */
function extra(state: GameState): number {
  const { value, seed } = step(state.brewSeed);
  state.brewSeed = seed;
  return value < bonusOf(state, "alchemy") ? 1 : 0;
}

function finishOne(state: GameState, current: Order, report: Report): void {
  const made = 1 + extra(state);
  if ("potion" in current) {
    state.potions[current.potion] = (state.potions[current.potion] ?? 0) + made;
    report.potions += made;
  } else {
    state.elixirs[current.grade] = (state.elixirs[current.grade] ?? 0) + LOT_DOSES * made;
    report.elixirs += LOT_DOSES * made;
  }
  if (--current.count === 0) state.work.queue.shift();
  const levels = learn(state.work.skills.alchemy, recipeOf(current).points);
  if (levels) report.work.alchemy = (report.work.alchemy ?? 0) + levels;
}

/** Soma os pontos e devolve quantos níveis a skill subiu. */
export function learn(skill: Training, points: number): number {
  const before = skill.level;
  skill.points += points;
  while (skill.points >= workCost(skill.level)) skill.points -= workCost(skill.level++);
  return skill.level - before;
}
