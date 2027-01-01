// Refino: ouro e essência deixam uma peça, em uso ou guardada, mais forte, de +1 a +7. A peça nunca se perde.
import { LEVEL_GOLD, rankOf, slotsOf, type ClassId, type Slot } from "./catalog.js";
import { assertAvailable, store, take } from "./items.js";
import { heroOf, holdFight, nextRandom, RuleError, type GameState, type Worn } from "./state.js";

/** Chance de cada nível, do +1 ao +7, em porcentagem. */
export const REFINE_CHANCES: readonly number[] = [100, 100, 90, 80, 60, 45, 30];
export const MAX_PLUS = REFINE_CHANCES.length;
/** Até este nível a falha só gasta o ouro. Dali em diante a peça desce um, mas nunca abaixo dele. */
export const SAFE_PLUS = 4;
/** Ouro do +1 por raridade, no primeiro nível de item. Cada nível de refino dobra. */
const REFINE_GOLD: readonly number[] = [5, 25, 150, 1000, 11_000, 150_000, 2_000_000];
/** Depois do seguro, cada passo gasta essência: o +5 gasta isto, o +6 o dobro, o +7 o triplo. Por raridade. */
const REFINE_ESSENCE: readonly number[] = [5, 15, 40, 110, 325, 975, 2915];

export interface RefineCost {
  gold: number;
  essence: number;
}

/** Custo da próxima tentativa: `ouro da raridade × nível do item × 2^refino`. */
export function refineCost({ kind, tier, plus = 0 }: Worn): RefineCost {
  return { gold: Math.ceil(REFINE_GOLD[tier] * LEVEL_GOLD[rankOf(kind)] * 2 ** plus), essence: REFINE_ESSENCE[tier] * Math.max(0, plus + 1 - SAFE_PLUS) };
}
export const refineChance = ({ plus = 0 }: Worn): number => REFINE_CHANCES[plus] ?? 0;
/** Refino da peça se a tentativa falhar. */
export const plusAfterFail = (plus: number): number => (plus > SAFE_PLUS ? plus - 1 : plus);

export interface RefineResult {
  success: boolean;
  plus: number;
}

/** Cobra uma tentativa e sorteia o resultado. Quem chama põe o refino novo na peça. */
function attempt(state: GameState, piece: Worn): RefineResult {
  const { plus = 0 } = piece;
  if (plus >= MAX_PLUS) throw new RuleError("refine", `+${MAX_PLUS} é o refino máximo.`);
  const { gold, essence } = refineCost(piece);
  if (state.gold < gold) throw new RuleError("gold", "Falta ouro para refinar.");
  if (state.essence < essence) throw new RuleError("essence", "Falta essência para refinar.");
  state.gold -= gold;
  state.essence -= essence;
  holdFight(state);
  const success = nextRandom(state) * 100 < refineChance(piece);
  return { success, plus: success ? plus + 1 : plusAfterFail(plus) };
}

/** Uma tentativa na peça que o herói está usando. */
export function refine(state: GameState, cls: ClassId, slot: Slot): RefineResult {
  const hero = heroOf(state, cls);
  const worn = slotsOf(cls).includes(slot) ? hero.gear[slot] : undefined;
  if (!worn) throw new RuleError("empty", "Não há peça nesse espaço.");
  const result = attempt(state, worn);
  if (result.plus) worn.plus = result.plus;
  return result;
}

/** Uma tentativa em uma peça guardada, de qualquer nível. Só uma sai da pilha. */
export function refineStored(state: GameState, { kind, tier, plus = 0 }: Worn): RefineResult {
  const piece = { kind, tier, plus };
  assertAvailable(state, piece, 1);
  const result = attempt(state, piece);
  take(state, piece, 1);
  store(state, { ...piece, plus: result.plus });
  return result;
}
