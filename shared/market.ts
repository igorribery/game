// Mercado entre jogadores: o que se negocia, a taxa, os limites e o que o servidor responde. As ofertas ficam no banco (marketService.ts).
import { CONFIRM_TIER, PIECES, TIERS, type Kind, type Tier } from "./catalog.js";
import { ownedOf, store, take } from "./items.js";
import { MATERIAL_IDS, type MaterialId } from "./materials.js";
import { isPotion, type PotionId } from "./potions.js";
import { isPrecious, materialPrice, piecePrice } from "./prices.js";
import { MAX_PLUS } from "./refine.js";
import { bestLevel, RuleError, type GameState } from "./state.js";
import { MAX_GRADE } from "./work.js";

/** Nível do herói mais forte para criar e aceitar ofertas. Abaixo dele o mercado é só para olhar. */
export const MARKET_LEVEL = 20;
export const FEE_PERCENT = 1;
export const MAX_OFFERS = 100;
export const MAX_PRICE = 1_000_000_000;
export const MAX_UNITS = 100_000;
/** Quanto uma oferta dura, e também até onde vão a média e o histórico. */
export const OFFER_MS = 30 * 24 * 3_600_000;
/** Linhas de cada lado que o livro mostra. */
export const BOOK_ROWS = 100;
/** Linhas que o histórico da conta mostra. */
export const LOG_ROWS = 200;

export type Side = "sell" | "buy";
export const isSide = (side: unknown): side is Side => side === "sell" || side === "buy";

/** O que se negocia. Varinha, essência, chave e baú ficam de fora. */
export type Good =
  | { type: "piece"; kind: Kind; tier: Tier; plus: number }
  | { type: "material"; material: MaterialId }
  | { type: "elixir"; grade: number }
  | { type: "potion"; potion: PotionId };
/** O nome curto do que se negocia, igual no banco e no navegador. Os números de peça nunca mudam (ver `kindOf`).
 * As tabelas do mercado não passam por upgrade.ts: trocar o nome de um material ou poção exige trocar lá também. */
export type GoodId = `piece:${Kind}:${number}:${number}` | `material:${MaterialId}` | `elixir:${number}` | `potion:${PotionId}`;

export function goodId(good: Good): GoodId {
  if (good.type === "piece") return `piece:${good.kind}:${good.tier}:${good.plus}`;
  if (good.type === "material") return `material:${good.material}`;
  return good.type === "elixir" ? `elixir:${good.grade}` : `potion:${good.potion}`;
}

const within = (value: number, min: number, max: number): boolean => Number.isInteger(value) && value >= min && value <= max;

/** Nulo quando não existe ou não se negocia. */
export function readGood(id: unknown): Good | null {
  if (typeof id !== "string") return null;
  const [type, ...rest] = id.split(":");
  const good = parse(type, rest);
  return good && goodId(good) === id ? good : null; // só a forma exata: "01" não pode virar outra pilha
}
function parse(type: string, rest: string[]): Good | null {
  const [first, second, third] = rest.map(Number);
  if (type === "piece") return within(first, 0, PIECES.length - 1) && within(second, 0, TIERS.length - 1) && within(third, 0, MAX_PLUS) ? { type, kind: first, tier: second as Tier, plus: third } : null;
  if (type === "material") return MATERIAL_IDS.includes(rest[0] as MaterialId) ? { type, material: rest[0] as MaterialId } : null;
  if (type === "elixir") return within(first, 1, MAX_GRADE) ? { type, grade: first } : null;
  return type === "potion" && isPotion(rest[0]) ? { type, potion: rest[0] } : null;
}

type Stock = Pick<GameState, "bag" | "refined" | "materials" | "elixirs" | "potions">;
export function ownedGood(state: Stock, good: Good): number {
  if (good.type === "piece") return ownedOf(state, good);
  if (good.type === "material") return state.materials[good.material];
  return (good.type === "elixir" ? state.elixirs[good.grade] : state.potions[good.potion]) ?? 0;
}

export function giveGood(state: GameState, good: Good, count: number): void {
  if (good.type === "piece" && good.plus) for (let i = 0; i < count; i++) store(state, { kind: good.kind, tier: good.tier, plus: good.plus });
  else if (good.type === "piece") state.bag[good.kind][good.tier] += count;
  else if (good.type === "material") state.materials[good.material] += count;
  else if (good.type === "elixir") state.elixirs[good.grade] = (state.elixirs[good.grade] ?? 0) + count;
  else state.potions[good.potion] = (state.potions[good.potion] ?? 0) + count;
}

/** Tira do jogador, ou recusa antes de mudar qualquer coisa. */
export function takeGood(state: GameState, good: Good, count: number): void {
  if (ownedGood(state, good) < count) throw new RuleError("count", "Você não tem tudo isso.");
  if (good.type === "piece") take(state, good, count);
  else giveGood(state, good, -count);
}

/** `taxa = teto(preço × quantidade × 1%)`, no mínimo 1. Paga por quem cria a oferta, e não volta. */
export const feeOf = (price: number, count: number): number => Math.max(1, Math.ceil((price * count * FEE_PERCENT) / 100));

/** O que a Loja paga por um. Nulo no que ela não compra. */
export function shopPrice(good: Good): number | null {
  if (good.type === "piece") return piecePrice(good.kind, good.tier);
  return good.type === "material" ? materialPrice(good.material) : null;
}

/** Entregar isto pede confirmação, como na Loja. */
export const isValuable = (good: Good): boolean => (good.type === "piece" ? good.tier >= CONFIRM_TIER || good.plus > 0 : good.type === "material" && isPrecious(good.material));

export const canTrade = (state: Pick<GameState, "heroes">): boolean => bestLevel(state) >= MARKET_LEVEL;

// ---------- respostas do servidor ----------
export interface OfferRow {
  id: number;
  /** Nulo: o dono pediu para não aparecer. */
  name: string | null;
  price: number;
  left: number;
  mine: boolean;
}
/** O livro de um item: vendas da mais barata para a mais cara, compras da que paga mais para a que paga menos. */
export interface BookResponse {
  ok: true;
  sells: OfferRow[];
  buys: OfferRow[];
  /** Preço médio e último das trocas dos últimos 30 dias. Nulo: nenhuma. */
  average: number | null;
  last: number | null;
}
/** Quantas ofertas abertas há de cada item. Quem não tem nenhuma não vem. */
export interface MarketResponse {
  ok: true;
  goods: Partial<Record<GoodId, number>>;
}
export interface MyOffer {
  id: number;
  good: GoodId;
  side: Side;
  price: number;
  left: number;
  /** Quantas eram na criação. */
  count: number;
  /** Quando vence, em ms do relógio do servidor. */
  endsAt: number;
}
/** Uma linha do histórico. `side`: se o jogador vendia ou comprava. */
export interface LogRow {
  good: GoodId;
  side: Side;
  what: "traded" | "cancelled" | "expired";
  price: number;
  count: number;
  at: number;
}
export interface MineResponse {
  ok: true;
  offers: MyOffer[];
  log: LogRow[];
}
/** O que o mercado entregou desde a resposta anterior. `gold`: o ouro recebido; zero quando o que chegou foram itens. */
export interface Mail {
  what: "sold" | "bought" | "expired";
  good: GoodId;
  count: number;
  gold: number;
}
/** Resposta de criar uma oferta: quanto fechou na hora, por quanto ouro, e quanto ficou esperando. */
export interface PlaceResult { traded: number; gold: number; left: number; fee: number }
/** Resposta de aceitar uma oferta. */
export interface AcceptResult { count: number; gold: number }
