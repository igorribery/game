// O trabalho do rei: receitas, fila da forja e da alquimia, e a skill de cada lugar.
import { mob } from "./balance.js";
import { LEVEL_GOLD, PIECES, placeOf, rankOf, type Kind, type Tier } from "./catalog.js";
import { MATERIALS, materialsOf, type MaterialId } from "./materials.js";
import { isPotion, POTIONS } from "./potions.js";
import { bestLevel, RuleError, type GameState, type Order, type Report, type Workshop } from "./state.js";

export const WORKSHOPS: readonly Workshop[] = ["forge", "alchemy"];
export const MAX_ORDERS = 10;
export const MAX_COUNT = 999;
export const LOT_DOSES = 10;
export const FLOORS_PER_GRADE = 10;
export const HORN_FROM_GRADE = 9;
const LOT_MATERIAL = 5;
/** Peças altas caem prontas ou vêm da fusão: devolver a receita inteira delas daria material de graça. */
const SALVAGE_TIER = 3;
/** Pontos de um lote, vezes o grau: a skill acompanha a subida do time. */
const LOT_POINTS = 10;
const LOT_SECONDS = 300;
/** Quantos monstros comuns pagam uma dose, no último andar do grau. */
const DOSE_IN_MOBS = 12;
const FUSION_BONUS = { from: 30, perLevel: 1, max: 20 };

export interface Recipe {
  materials: Partial<Record<MaterialId, number>>;
  gold: number;
  seconds: number;
  /** Nível exigido na skill do lugar. */
  level: number;
  /** Pontos de skill de cada unidade pronta. */
  points: number;
}

/** O que uma raridade pede em qualquer peça. */
interface TierRecipe extends Omit<Recipe, "materials"> {
  /** Quantidade de cada material, do principal ao último: um tipo na Comum, seis na Divina. */
  amounts: readonly number[];
}

/** No primeiro nível de item. A Celestial só nasce da fusão. */
export const PIECE_RECIPES: readonly TierRecipe[] = [
  { amounts: [4], gold: 20, seconds: 48, level: 1, points: 4 },
  { amounts: [6, 4], gold: 100, seconds: 120, level: 5, points: 10 },
  { amounts: [13, 10, 9], gold: 600, seconds: 480, level: 15, points: 32 },
  { amounts: [42, 32, 26, 20], gold: 4000, seconds: 2880, level: 30, points: 120 },
  { amounts: [730, 570, 480, 400, 330], gold: 105_000, seconds: 57_600, level: 40, points: 2500 },
  { amounts: [17_000, 13_500, 11_400, 9800, 8200, 7200], gold: 3_000_000, seconds: 1_555_200, level: 55, points: 65_000 },
];

/** Os materiais são da faixa de nível da peça e da faixa logo antes. O nível também encarece o ouro. */
export function pieceRecipe(kind: Kind, tier: Tier): Recipe {
  const { amounts, gold, ...rest } = PIECE_RECIPES[tier];
  const { cls, slot } = PIECES[kind];
  const rank = rankOf(kind);
  const ids = materialsOf(cls, placeOf(slot), rank, amounts.length);
  return { ...rest, gold: gold * LEVEL_GOLD[rank], materials: Object.fromEntries(amounts.map((need, i) => [ids[i], need])) };
}

/** Um lote de elixir. O preço cresce junto com o ouro dos monstros. */
export const elixirRecipe = (grade: number): Recipe => ({
  materials: { [grade < HORN_FROM_GRADE ? "slime" : "horn"]: LOT_MATERIAL },
  gold: Math.round(LOT_DOSES * DOSE_IN_MOBS * mob(grade * FLOORS_PER_GRADE).gold),
  seconds: LOT_SECONDS,
  level: grade * 2 - 1,
  points: LOT_POINTS * grade,
});

export const recipeOf = (order: Order): Recipe => ("potion" in order ? POTIONS[order.potion] : "grade" in order ? elixirRecipe(order.grade) : pieceRecipe(order.kind, order.tier));
export const workshopOf = (order: Order): Workshop => ("kind" in order ? "forge" : "alchemy");

/** Pontos para sair deste nível. */
export const workCost = (level: number): number => 90 * 1.1 ** (level - 1);
/** Quanto um ferreiro experiente aumenta a chance de fusão, em % da própria chance. */
export const fusionBonus = (level: number): number => Math.min(FUSION_BONUS.max, Math.max(0, level - FUSION_BONUS.from) * FUSION_BONUS.perLevel);

const isCount = (value: unknown, max: number): boolean => Number.isInteger(value) && (value as number) >= 1 && (value as number) <= max;

function assertOrder(order: Order): void {
  const known = "potion" in order ? isPotion(order.potion) : "grade" in order ? isCount(order.grade, MAX_COUNT) : Number.isInteger(order.kind) && PIECES[order.kind] && Number.isInteger(order.tier) && PIECE_RECIPES[order.tier];
  if (!known) throw new RuleError("recipe", "O rei não sabe fazer isso.");
  if (!isCount(order.count, MAX_COUNT)) throw new RuleError("count", `Escolha de 1 a ${MAX_COUNT}.`);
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

const sameItem = (a: Order, b: Order): boolean =>
  "potion" in a ? "potion" in b && a.potion === b.potion
    : "grade" in a ? "grade" in b && a.grade === b.grade
      : "kind" in b && a.kind === b.kind && a.tier === b.tier;

/** Põe um pedido na fila. O material e o ouro saem na hora. */
export function order(state: GameState, wanted: Order): void {
  assertOrder(wanted);
  if ("potion" in wanted && POTIONS[wanted.potion].closed) throw new RuleError("closed", POTIONS[wanted.potion].closed!);
  const recipe = recipeOf(wanted);
  const place = workshopOf(wanted);
  const queue = state.work.queues[place];
  const last = queue.at(-1);
  // Um pedido pago com receita antiga fica separado: os dois devolvem coisas diferentes.
  const joins = last !== undefined && !last.paid && last.paidGold === undefined && sameItem(last, wanted);
  if (state.work.skills[place].level < recipe.level) throw new RuleError("level", `Precisa de nível ${recipe.level} ${place === "forge" ? "na forja" : "na alquimia"}.`);
  if (!joins && queue.length >= MAX_ORDERS) throw new RuleError("queue", "A fila está cheia.");
  if ("kind" in wanted && PIECES[wanted.kind].level > bestLevel(state)) throw new RuleError("level", `${PIECES[wanted.kind].name} exige um herói no nível ${PIECES[wanted.kind].level}.`);
  const missing = missingFor(state, recipe, wanted.count);
  if (missing) throw new RuleError("cost", missing);
  pay(state, recipe, wanted.count, -1);
  if (joins) last.count += wanted.count;
  else queue.push(wanted);
  // Sem nada para fazer onde está, o rei vem na hora.
  if (!state.work.queues[state.work.place].length) state.work.place = place;
}

/** Tira um pedido da fila e devolve tudo o que ainda não ficou pronto. */
export function cancelOrder(state: GameState, place: Workshop, index: number, expected: Order): void {
  if (!WORKSHOPS.includes(place)) throw new RuleError("place", "Lugar desconhecido.");
  const queue = state.work.queues[place];
  // A fila anda sozinha: sem conferir, um clique atrasado cancelaria outro pedido.
  if (!Number.isInteger(index) || !queue[index] || !sameItem(queue[index], expected)) throw new RuleError("queue", "Esse pedido já saiu da fila.");
  const [gone] = queue.splice(index, 1);
  const recipe = recipeOf(gone);
  pay(state, { ...recipe, materials: gone.paid ?? recipe.materials, gold: gone.paidGold ?? recipe.gold }, gone.count, 1);
  if (index === 0) state.work.elapsed[place] = 0;
}

/** Leva o rei para trabalhar em outro lugar. O que estava no meio espera por ele. */
export function goToWork(state: GameState, place: Workshop): void {
  if (!WORKSHOPS.includes(place)) throw new RuleError("place", "Lugar desconhecido.");
  state.work.place = place;
}

/** Trabalha até `until`. Quando a fila do lugar acaba, o rei passa para a outra. */
export function advanceWork(state: GameState, until: number, report: Report): void {
  const { work } = state;
  while (work.clock < until) {
    if (!work.queues[work.place].length) {
      const other = WORKSHOPS.find((place) => work.queues[place].length);
      if (!other) break;
      work.place = other;
    }
    const { place } = work;
    const [current] = work.queues[place];
    const left = recipeOf(current).seconds * 1000 - work.elapsed[place];
    if (work.clock + left > until) {
      work.elapsed[place] += until - work.clock;
      break;
    }
    work.clock += left;
    work.elapsed[place] = 0;
    finishOne(state, current, report);
  }
  work.clock = Math.max(work.clock, until);
}

function finishOne(state: GameState, current: Order, report: Report): void {
  const place = workshopOf(current);
  if ("potion" in current) {
    state.potions[current.potion] = (state.potions[current.potion] ?? 0) + 1;
    report.potions++;
  } else if ("grade" in current) {
    state.elixirs[current.grade] = (state.elixirs[current.grade] ?? 0) + LOT_DOSES;
    report.elixirs += LOT_DOSES;
  } else {
    state.bag[current.kind][current.tier]++;
    report.made[current.kind][current.tier]++;
  }
  if (--current.count === 0) state.work.queues[place].shift();
  learn(state, place, recipeOf(current).points, report);
}

function learn(state: GameState, place: Workshop, points: number, report: Report): void {
  const skill = state.work.skills[place];
  skill.points += points;
  while (skill.points >= workCost(skill.level)) {
    skill.points -= workCost(skill.level);
    skill.level++;
    report.work[place] = (report.work[place] ?? 0) + 1;
  }
}

/** Material devolvido ao desmontar: um quarto da receita. De Mítico para cima, como um Lendário. */
export function salvage(kind: Kind, tier: Tier, count: number): Partial<Record<MaterialId, number>> {
  const { materials } = pieceRecipe(kind, Math.min(tier, SALVAGE_TIER) as Tier);
  return Object.fromEntries(Object.entries(materials).map(([id, need]) => [id, Math.floor((need * count) / 4)]));
}
