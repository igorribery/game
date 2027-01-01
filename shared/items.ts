// Equipar, tirar, vender, desmontar e fundir. Toda recusa acontece antes de mudar o estado.
import { bonusOf, cents } from "./buildings.js";
import { CLASSES, LEVEL_GOLD, masteryOf, PIECES, rankOf, slotsOf, TIERS, type ClassId, type Kind, type Rank, type Slot, type Tier } from "./catalog.js";
import { piecePrice } from "./prices.js";
import { heroOf, holdFight, nextRandom, RuleError, wornAttack, wornHealth, type GameState, type Hero, type Worn } from "./state.js";
import { quality } from "./stats.js";
import { fusionBonus } from "./work.js";

const FUSE_PIECES = { early: 3, full: 5 };
/** Até esta faixa a fusão é barata: o time passa por ela em um dia e meio e não teria tempo de juntar. */
const EARLY_RANK = 1;
/** Quantas peças iguais cada tentativa de fusão gasta. */
export const piecesToFuse = (kind: Kind): number => (rankOf(kind) <= EARLY_RANK ? FUSE_PIECES.early : FUSE_PIECES.full);
const MAX_BOOST = 4;
/** A Comum já parte de 80%: os passos dela são fixos e o último fecha os 100%. */
const COMMON_BOOST: readonly number[] = [0, 8, 13, 20];
/** Nas outras raridades, cada passo de essência aumenta a chance em 10% dela mesma. */
const BOOST_SHARE = 0.1;
/** Pontos somados à próxima tentativa a cada falha. */
export const PITY_POINTS = 5;
/** As falhas não levam a chance além disto: a certeza só vem no erro da garantia. */
const PITY_CAP = 95;

const isIndex = (value: unknown, length: number): boolean => Number.isInteger(value) && (value as number) >= 0 && (value as number) < length;

function assertItem(kind: Kind, tier: Tier): void {
  if (!isIndex(kind, PIECES.length) || !isIndex(tier, TIERS.length)) throw new RuleError("item", "Peça desconhecida.");
}

const isSame = (a: Worn, b: Worn): boolean => a.kind === b.kind && a.tier === b.tier && (a.plus ?? 0) === (b.plus ?? 0);
/** Quantas peças iguais a esta estão guardadas, com o mesmo refino. */
export const ownedOf = ({ bag, refined }: Pick<GameState, "bag" | "refined">, piece: Worn): number =>
  piece.plus ? refined.filter((one) => isSame(one, piece)).length : bag[piece.kind][piece.tier];

export function assertAvailable(state: GameState, piece: Worn, count: number): void {
  assertItem(piece.kind, piece.tier);
  if (!Number.isInteger(count) || count < 1) throw new RuleError("count", "Escolha uma quantidade válida.");
  if (ownedOf(state, piece) < count) throw new RuleError("count", "Você não tem tantas peças assim.");
}

/** Guarda uma peça. */
export function store(state: GameState, { kind, tier, plus }: Worn): void {
  if (plus) state.refined.push({ kind, tier, plus });
  else state.bag[kind][tier]++;
}
/** Tira do inventário o que `assertAvailable` já conferiu. */
export function take(state: GameState, piece: Worn, count: number): void {
  if (!piece.plus) state.bag[piece.kind][piece.tier] -= count;
  else for (let i = 0; i < count; i++) state.refined.splice(state.refined.findIndex((one) => isSame(one, piece)), 1);
}

export function sell(state: GameState, kind: Kind, tier: Tier, count: number, plus = 0): number {
  assertAvailable(state, { kind, tier, plus }, count);
  const gold = piecePrice(kind, tier) * count;
  take(state, { kind, tier, plus }, count);
  state.gold += gold;
  return gold;
}

/** Comum e Incomum não pagam essência: servem para fundir e vender. */
export const canMelt = (tier: Tier): boolean => TIERS[tier].melt > 0;
/** Essência de desmontar, com o bônus do Depósito. */
export const meltEssence = (state: Pick<GameState, "buildings">, tier: Tier, count: number): number => cents(TIERS[tier].melt * count * (1 + bonusOf(state, "depot")));

export function melt(state: GameState, kind: Kind, tier: Tier, count: number, plus = 0): number {
  assertAvailable(state, { kind, tier, plus }, count);
  if (!canMelt(tier)) throw new RuleError("melt", `Peça ${TIERS[tier].name} não dá essência.`);
  const essence = meltEssence(state, tier, count);
  take(state, { kind, tier, plus }, count);
  state.essence = cents(state.essence + essence);
  return essence;
}

function swapGear(state: GameState, hero: Hero, { kind, tier, plus }: Worn): void {
  const { slot } = PIECES[kind];
  const worn = hero.gear[slot];
  holdFight(state);
  if (worn) store(state, worn);
  take(state, { kind, tier, plus }, 1);
  hero.gear[slot] = plus ? { kind, tier, plus } : { kind, tier };
}

export function equip(state: GameState, cls: ClassId, kind: Kind, tier: Tier, plus = 0): void {
  assertAvailable(state, { kind, tier, plus }, 1);
  const hero = heroOf(state, cls);
  if (PIECES[kind].cls !== cls) throw new RuleError("class", `${CLASSES[cls].name} não usa ${PIECES[kind].name}.`);
  if (hero.level < PIECES[kind].level) throw new RuleError("level", `${PIECES[kind].name} exige nível ${PIECES[kind].level}.`);
  swapGear(state, hero, { kind, tier, plus });
}

export function unequip(state: GameState, cls: ClassId, slot: Slot): void {
  const hero = heroOf(state, cls);
  const worn = slotsOf(cls).includes(slot) ? hero.gear[slot] : undefined;
  if (!worn) throw new RuleError("empty", "Não há peça nesse espaço.");
  holdFight(state);
  delete hero.gear[slot];
  store(state, worn);
}

/** Quanto os atributos de uma peça perfeita valem perto do dano ou da vida dela. */
const STATS_WORTH = 0.3;
/** Quanto cada ponto de maestria vale em ataque, perto da maestria 70. */
const MASTERY_WORTH = 9;
/** Nota para comparar peças do mesmo espaço. */
export const worthOf = (worn: Worn): number =>
  (wornAttack(worn) + MASTERY_WORTH * masteryOf(worn.kind, worn.tier) + wornHealth(worn)) * (1 + STATS_WORTH * quality(worn.tier));

/** A melhor peça guardada que o herói já pode usar no espaço. */
function bestInBag(state: GameState, hero: Hero, slot: Slot): Worn | null {
  let best = state.refined.filter(({ kind }) => PIECES[kind].slot === slot && PIECES[kind].level <= hero.level)
    .reduce<Worn | null>((top, one) => (!top || worthOf(one) > worthOf(top) ? one : top), null);
  PIECES.forEach((piece, kind) => {
    if (piece.slot !== slot || piece.level > hero.level) return;
    const tier = state.bag[kind].findLastIndex((count) => count > 0) as Tier;
    if (tier >= 0 && (!best || worthOf({ kind, tier }) > worthOf(best))) best = { kind, tier };
  });
  return best;
}

/** Veste o melhor da bolsa que o herói já pode usar, primeiro em quem está caçando. Nunca piora uma peça. */
export function equipBest(state: GameState): void {
  const bench = state.heroes.filter((h) => !state.team.includes(h.cls));
  for (const hero of [...state.team.map((cls) => heroOf(state, cls)), ...bench]) {
    for (const slot of slotsOf(hero.cls)) {
      const best = bestInBag(state, hero, slot);
      const worn = hero.gear[slot];
      if (best && (!worn || worthOf(best) > worthOf(worn))) swapGear(state, hero, best);
    }
  }
}

export const fuseCost = (kind: Kind, tier: Tier): number => TIERS[tier].fuseGold * LEVEL_GOLD[rankOf(kind)];
export const boostCost = (tier: Tier, boost: number): number => 3 ** tier * boost;
/** Passos de essência que a raridade oferece. */
export const maxBoost = (tier: Tier): number => (tier === 0 ? COMMON_BOOST.length - 1 : MAX_BOOST);
/** Pontos que a essência soma à chance. */
export const boostPoints = (tier: Tier, boost: number): number => (tier === 0 ? COMMON_BOOST[boost] : TIERS[tier].fuse * BOOST_SHARE * boost);
/** chance = base × (1 + essência + skill da forja + prédio da Forja) + falhas do mesmo nível e raridade (até 95%). Com os erros da garantia, 100%. Essência e forja são uma parte da própria base, para não passar por cima das raras. */
export function fuseChance(state: Pick<GameState, "pity" | "work" | "buildings">, kind: Kind, tier: Tier, boost: number): number {
  const smith = (TIERS[tier].fuse * fusionBonus(state.work.skills.forge.level)) / 100;
  const own = TIERS[tier].fuse * (1 + bonusOf(state, "forge")) + boostPoints(tier, boost) + smith;
  const pity = state.pity[rankOf(kind)][tier];
  if (pity >= TIERS[tier].guarantee * PITY_POINTS) return 100;
  const chance = Math.max(own, Math.min(PITY_CAP, own + pity));
  return Math.min(100, Math.round(chance * 100) / 100);
}

export interface FuseResult {
  made: number;
  failed: number;
  spent: number;
}

function assertFusible(state: GameState, kind: Kind, tier: Tier, boost: number, all: boolean): void {
  assertItem(kind, tier);
  if (TIERS[tier].fuse === 0) throw new RuleError("fuse", "Celestial é a raridade máxima.");
  if (!isIndex(boost, maxBoost(tier) + 1)) throw new RuleError("boost", "Reforço de essência inválido.");
  if (state.bag[kind][tier] < piecesToFuse(kind)) throw new RuleError("count", `Junte ${piecesToFuse(kind)} peças iguais para fundir.`);
  if (state.gold < fuseCost(kind, tier)) throw new RuleError("gold", "Falta ouro para esta fusão.");
  if (state.materials.scale < TIERS[tier].fuseScales) throw new RuleError("scale", `Esta fusão gasta ${TIERS[tier].fuseScales} escamas.`);
  if (state.essence < boostCost(tier, boost)) throw new RuleError("essence", "Falta essência para este reforço.");
}

/** Uma tentativa: sorteia e conta o erro na garantia do nível e da raridade. Quem chama cobra as peças e o preço. */
export function tryFusion(state: GameState, rank: Rank, tier: Tier, chance: number): boolean {
  holdFight(state);
  const success = nextRandom(state) * 100 < chance;
  const pity = state.pity[rank];
  pity[tier] = success ? 0 : pity[tier] + PITY_POINTS;
  return success;
}

function fuseOnce(state: GameState, kind: Kind, tier: Tier, boost: number): boolean {
  const success = tryFusion(state, rankOf(kind), tier, fuseChance(state, kind, tier, boost));
  state.gold -= fuseCost(kind, tier);
  state.materials.scale -= TIERS[tier].fuseScales;
  state.essence -= boostCost(tier, boost);
  state.bag[kind][tier] -= piecesToFuse(kind); // dando certo ou não, as peças vão embora
  if (success) state.bag[kind][tier + 1]++;
  return success;
}

/** Há peças, ouro, escamas e essência para mais uma tentativa igual. */
const canFuseAgain = (state: GameState, kind: Kind, tier: Tier, boost: number): boolean =>
  state.bag[kind][tier] >= piecesToFuse(kind) && state.gold >= fuseCost(kind, tier)
  && state.materials.scale >= TIERS[tier].fuseScales && state.essence >= boostCost(tier, boost);

export function fuse(state: GameState, kind: Kind, tier: Tier, boost: number, all: boolean): FuseResult {
  assertFusible(state, kind, tier, boost, all);
  const result: FuseResult = { made: 0, failed: 0, spent: 0 };
  do {
    if (fuseOnce(state, kind, tier, boost)) result.made++;
    else result.failed++;
    result.spent += fuseCost(kind, tier);
  } while (all && canFuseAgain(state, kind, tier, boost));
  return result;
}
