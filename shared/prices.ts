// Quanto a Loja paga pelo que cai nas masmorras. É o piso da economia: fazer uma peça só para vender dá sempre prejuízo.
import { LEVEL_GOLD, rankOf, TIERS, type Kind, type Tier } from "./catalog.js";
import { extractElement, MATERIAL_IDS, type MaterialId } from "./materials.js";
import { RuleError, type GameState, type Tally } from "./state.js";

/** Material de forja, por faixa. Na masmorra de itens, vender todos soma perto de 15% do ouro dela. */
const FORGE_PRICES: readonly number[] = [1, 1, 2, 3, 4, 5, 6, 9, 12];
const EXTRACT_PRICE = 2;
const OTHER_PRICES = { slime: 1, horn: 5, scale: 10, heart: 250 } as const;

/** `ouro da raridade × nível do item`, sem centavos. */
export const piecePrice = (kind: Kind, tier: Tier): number => Math.ceil(TIERS[tier].sell * LEVEL_GOLD[rankOf(kind)]);

export function materialPrice(id: MaterialId): number {
  if (id in OTHER_PRICES) return OTHER_PRICES[id as keyof typeof OTHER_PRICES];
  return extractElement(id) ? EXTRACT_PRICE : FORGE_PRICES[Number(id.at(-1))];
}

/** O Coração só vem dos chefes: vender pede confirmação. */
export const isPrecious = (id: unknown): boolean => id === "heart";

/** Vende materiais para a Loja. Devolve o ouro recebido. */
export function sellMaterial(state: GameState, id: MaterialId, count: number): number {
  if (!MATERIAL_IDS.includes(id)) throw new RuleError("material", "Material desconhecido.");
  if (!Number.isInteger(count) || count < 1) throw new RuleError("count", "Escolha uma quantidade válida.");
  if (state.materials[id] < count) throw new RuleError("count", "Você não tem tanto material assim.");
  const gold = materialPrice(id) * count;
  state.materials[id] -= count;
  state.gold += gold;
  return gold;
}

/** Quanto a Loja pagaria por tudo que caiu nesta caçada. */
export const lootValue = ({ items, materials }: Pick<Tally, "items" | "materials">): number =>
  items.reduce((sum, tiers, kind) => tiers.reduce((all, count, tier) => all + count * piecePrice(kind, tier as Tier), sum), 0)
  + (Object.entries(materials) as [MaterialId, number][]).reduce((sum, [id, count]) => sum + count * materialPrice(id), 0);
