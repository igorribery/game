// Equipar, vender, desmontar e fundir. Toda recusa acontece antes de mudar o estado.
import { CLASSES, KINDS, TIERS, type ClassId, type Kind, type Tier } from "./catalog.js";
import { heroOf, nextRandom, RuleError, type GameState, type Hero } from "./state.js";

export const FUSE_PIECES = 3;
export const MAX_BOOST = 4;
const BOOST_POINTS = 5;
const PITY_POINTS = 10;
const FUSE_COST_RATE = 0.25;

const isIndex = (value: unknown, length: number): boolean => Number.isInteger(value) && (value as number) >= 0 && (value as number) < length;

function assertItem(kind: Kind, tier: Tier): void {
  if (!isIndex(kind, KINDS.length) || !isIndex(tier, TIERS.length)) throw new RuleError("item", "Item desconhecido.");
}

function assertAvailable(state: GameState, kind: Kind, tier: Tier, count: number): void {
  assertItem(kind, tier);
  if (!Number.isInteger(count) || count < 1) throw new RuleError("count", "Escolha uma quantidade válida.");
  if (state.bag[kind][tier] < count) throw new RuleError("count", "Você não tem tantas peças assim.");
}

export function sell(state: GameState, kind: Kind, tier: Tier, count: number): number {
  assertAvailable(state, kind, tier, count);
  const gold = TIERS[tier].sell * count;
  state.bag[kind][tier] -= count;
  state.gold += gold;
  return gold;
}

export function melt(state: GameState, kind: Kind, tier: Tier, count: number): number {
  assertAvailable(state, kind, tier, count);
  const essence = TIERS[tier].melt * count;
  state.bag[kind][tier] -= count;
  state.essence += essence;
  return essence;
}

export const slotsOf = (cls: ClassId): Kind[] => [CLASSES[cls].weapon, ...CLASSES[cls].armor];

function swapGear(state: GameState, hero: Hero, kind: Kind, tier: Tier): void {
  const worn = hero.gear[kind];
  if (worn !== undefined) state.bag[kind][worn]++;
  state.bag[kind][tier]--;
  hero.gear[kind] = tier;
}

export function equip(state: GameState, cls: ClassId, kind: Kind, tier: Tier): void {
  assertAvailable(state, kind, tier, 1);
  const hero = heroOf(state, cls);
  if (!slotsOf(cls).includes(kind)) throw new RuleError("class", `${CLASSES[cls].name} não usa ${KINDS[kind].toLowerCase()}.`);
  swapGear(state, hero, kind, tier);
}

/** Veste o melhor da bolsa, primeiro em quem está caçando. Nunca piora uma peça. */
export function equipBest(state: GameState): void {
  const bench = state.heroes.filter((h) => !state.team.includes(h.cls));
  for (const hero of [...state.team.map((cls) => heroOf(state, cls)), ...bench]) {
    for (const kind of slotsOf(hero.cls)) {
      const best = state.bag[kind].findLastIndex((count) => count > 0);
      if (best > (hero.gear[kind] ?? -1)) swapGear(state, hero, kind, best as Tier);
    }
  }
}

export const fuseCost = (tier: Tier): number => (TIERS[tier + 1]?.sell ?? 0) * FUSE_COST_RATE;
export const boostCost = (tier: Tier, boost: number): number => 3 ** tier * boost;
export const fuseChance = (state: Pick<GameState, "pity">, tier: Tier, boost: number): number =>
  Math.min(100, TIERS[tier].fuse + state.pity[tier] + boost * BOOST_POINTS);

export interface FuseResult {
  made: number;
  failed: number;
  spent: number;
}

function assertFusible(state: GameState, kind: Kind, tier: Tier, boost: number, all: boolean): void {
  assertItem(kind, tier);
  if (TIERS[tier].fuse === 0) throw new RuleError("fuse", "Celestial é a raridade máxima.");
  if (!isIndex(boost, MAX_BOOST + 1) || (all && boost > 0)) throw new RuleError("boost", "Reforço de essência inválido.");
  if (state.bag[kind][tier] < FUSE_PIECES) throw new RuleError("count", "Junte 3 peças iguais para fundir.");
  if (state.gold < fuseCost(tier)) throw new RuleError("gold", "Falta ouro para esta fusão.");
  if (state.essence < boostCost(tier, boost)) throw new RuleError("essence", "Falta essência para este reforço.");
}

function fuseOnce(state: GameState, kind: Kind, tier: Tier, boost: number): boolean {
  const success = nextRandom(state) * 100 < fuseChance(state, tier, boost);
  state.gold -= fuseCost(tier);
  state.essence -= boostCost(tier, boost);
  state.bag[kind][tier] -= success ? FUSE_PIECES : 1;
  if (success) state.bag[kind][tier + 1]++;
  state.pity[tier] = success ? 0 : state.pity[tier] + PITY_POINTS;
  return success;
}

export function fuse(state: GameState, kind: Kind, tier: Tier, boost: number, all: boolean): FuseResult {
  assertFusible(state, kind, tier, boost, all);
  const result: FuseResult = { made: 0, failed: 0, spent: 0 };
  do {
    if (fuseOnce(state, kind, tier, boost)) result.made++;
    else result.failed++;
    result.spent += fuseCost(tier);
  } while (all && state.bag[kind][tier] >= FUSE_PIECES && state.gold >= fuseCost(tier));
  return result;
}
