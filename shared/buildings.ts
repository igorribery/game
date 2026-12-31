// Prédios da vila: o que cada um melhora, quanto custa evoluir e a evolução.
import { ITEM_LEVELS, type Rank } from "./catalog.js";
import { materialOf, type Family } from "./materials.js";
import { bestLevel, RuleError, type GameState } from "./state.js";

export const BUILDING_IDS = ["gate", "temple", "forge", "training", "alchemy", "depot"] as const;
export type BuildingId = (typeof BUILDING_IDS)[number];
/** Nível de cada prédio, de 0 (sem bônus) a 10. */
export type Buildings = Record<BuildingId, number>;
export const MAX_BUILDING = 10;
/** Deste nível em diante a obra custa 500 mil de ouro ou mais, e o jogo pede para confirmar. */
export const CONFIRM_BUILDING = 5;
/** Níveis em que o desenho muda. */
const PHASE_LEVELS = [5, 8] as const;

/** O que cada nível soma, em centésimos, e a família de material que o prédio pede. */
const BUILDINGS: Readonly<Record<BuildingId, { percent: number; family: Family }>> = {
  gate: { percent: 1, family: "bone" }, // XP, material, extrato e peça do capitão
  temple: { percent: 1, family: "cloth" }, // abates que invocam os chefes
  forge: { percent: 1, family: "metal" }, // chance de fusão
  training: { percent: 2, family: "leather" }, // pontos de maestria; a XP do banco tem conta própria, logo abaixo
  alchemy: { percent: 2, family: "gem" }, // chance de sair uma unidade a mais
  depot: { percent: 2, family: "wood" }, // essência ao desmontar
};

/** Do nível 1 ao 10. Os dois primeiros usam a primeira faixa de material; dali em diante, uma faixa por nível, com o herói do nível dela. */
const STEPS: readonly { gold: number; material: number; essence: number }[] = [
  { gold: 3000, material: 100, essence: 0 },
  { gold: 10_000, material: 150, essence: 0 },
  { gold: 30_000, material: 300, essence: 0 },
  { gold: 80_000, material: 500, essence: 0 },
  { gold: 200_000, material: 700, essence: 200 },
  { gold: 500_000, material: 1000, essence: 0 },
  { gold: 1_200_000, material: 1500, essence: 0 },
  { gold: 3_000_000, material: 2500, essence: 1000 },
  { gold: 7_000_000, material: 3500, essence: 0 },
  { gold: 15_000_000, material: 5000, essence: 6000 },
];

export interface BuildCost {
  /** Nível exigido do herói mais forte da conta. */
  level: number;
  gold: number;
  family: Family;
  /** Faixa mais baixa de material que serve. */
  rank: Rank;
  material: number;
  essence: number;
}

/** Como cada família aparece no aviso do que falta. */
export const FAMILY_NAMES: Readonly<Record<Family, string>> = { metal: "Metal", wood: "Madeira", leather: "Couro", cloth: "Tecido", bone: "Osso", gem: "Gema" };

export const newBuildings = (): Buildings => Object.fromEntries(BUILDING_IDS.map((id) => [id, 0])) as Buildings;
/** Desenho do prédio: o pequeno, o médio ou o grande. */
export const phaseOf = (level: number): 0 | 1 | 2 => PHASE_LEVELS.filter((from) => level >= from).length as 0 | 1 | 2;
/** Bônus do prédio, em parte de 1. No nível 0 não há bônus. */
export const bonusAt = (id: BuildingId, level: number): number => (BUILDINGS[id].percent * level) / 100;
export const bonusOf = ({ buildings }: Pick<GameState, "buildings">, id: BuildingId): number => bonusAt(id, buildings[id]);

/** XP de quem está fora do time: parte da XP de um herói do time. Já começa em 20% e vai a 60% com o Centro de Treinamento no nível 10. */
const BENCH = { start: 20, perLevel: 4, reach: 70 } as const;
export const benchXpAt = (level: number): number => (BENCH.start + BENCH.perLevel * level) / 100;
/** Até que nível o banco sobe sem lutar: 70% do nível do herói mais forte. */
export const benchLimit = (best: number): number => Math.floor((best * BENCH.reach) / 100);

/** O que custa sair deste nível. Nulo no último. */
export function buildCost(id: BuildingId, level: number): BuildCost | null {
  const step = STEPS[level];
  if (!step) return null;
  const rank = Math.max(0, level - 1) as Rank;
  return { level: ITEM_LEVELS[rank], gold: step.gold, family: BUILDINGS[id].family, rank, material: step.material, essence: step.essence };
}

/** Os materiais que servem: o da faixa pedida e os das faixas acima, nessa ordem. */
export const materialsFor = ({ family, rank }: BuildCost) => ITEM_LEVELS.slice(rank).map((_, i) => materialOf(family, (rank + i) as Rank));
export const stockFor = (materials: GameState["materials"], cost: BuildCost): number => materialsFor(cost).reduce((sum, id) => sum + materials[id], 0);

type Payer = Pick<GameState, "buildings" | "heroes" | "gold" | "essence" | "materials">;

/** O que falta para evoluir. Nulo: pode, ou já está no máximo. */
export function missingToBuild(state: Payer, id: BuildingId): string | null {
  const cost = buildCost(id, state.buildings[id]);
  if (!cost) return null;
  if (bestLevel(state) < cost.level) return `Precisa de um herói no nível ${cost.level}.`;
  if (state.gold < cost.gold) return "Falta ouro.";
  if (stockFor(state.materials, cost) < cost.material) return `Falta ${FAMILY_NAMES[cost.family].toLowerCase()}.`;
  return state.essence < cost.essence ? "Falta essência." : null;
}

/** Sobe um nível. `from`: o nível que o jogador via, para um clique repetido não pagar o seguinte. */
export function build(state: GameState, id: BuildingId, from: number): void {
  if (!BUILDING_IDS.includes(id)) throw new RuleError("building", "Prédio desconhecido.");
  if (state.buildings[id] !== from) throw new RuleError("building", "Esse prédio já mudou de nível.");
  const cost = buildCost(id, from);
  if (!cost) throw new RuleError("building", "Esse prédio já está no nível máximo.");
  const missing = missingToBuild(state, id);
  if (missing) throw new RuleError("cost", missing);
  state.gold -= cost.gold;
  state.essence -= cost.essence;
  let left = cost.material;
  for (const material of materialsFor(cost)) {
    const used = Math.min(left, state.materials[material]);
    state.materials[material] -= used;
    left -= used;
  }
  state.buildings[id]++;
}

/** Guarda frações em centésimos: somar aos poucos não pode virar 10,99999. */
export const cents = (value: number): number => Math.round(value * 100) / 100;
