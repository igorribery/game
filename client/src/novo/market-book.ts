// Mercado: o livro de um item, com os números dele, a raridade e o refino, e as ofertas dos dois lados.
import { PIECES, TIERS, type Tier } from "../../../shared/catalog.js";
import { BOOK_ROWS, goodId, ownedGood, shopPrice, type BookResponse, type Good, type MarketResponse, type OfferRow, type Side } from "../../../shared/market.js";
import { MAX_PLUS } from "../../../shared/refine.js";
import type { GameView } from "../../../shared/view.js";
import { decimal, full, whole } from "./format.js";
import type { Page } from "./market-data.js";
import { goodIcon, goodName, lateNotice, offersOf, offersOfTier, offersText, waitingState } from "./market-goods.js";
import { plusText, stillSlot } from "./slots.js";
import { emptyState, picker, tierName, toggle } from "./ui.js";

/** Daqui em diante o preço está longe da média: ganha etiqueta, e pede confirmação a quem perde com ele. */
const FAR = 0.25;
/** Quanto o preço passa da média, em partes de 1. Negativo: abaixo. Zero sem média ou perto dela. */
export function farFrom(price: number, average: number | null): number {
  const off = average ? price / average - 1 : 0;
  return Math.abs(off) >= FAR ? off : 0;
}
export const farText = (off: number): string => (Math.abs(off) < 10 ? `${Math.round(Math.abs(off) * 100)}%` : "+999%");

/** `whole` encurta os números grandes: a dica mostra o inteiro. */
export const gold = (n: number): string => (whole(n) === full(n) ? full(n) : `<span title="${full(n)}">${whole(n)}</span>`);
export const ownerName = ({ name }: OfferRow): string => name ?? "Anônimo";

// ---------- cabeçalho e números ----------
/** O desenho abre a janelinha de sempre. */
function picture(good: Good): string {
  if (good.type === "piece") return stillSlot(good.kind, good.tier, undefined, good.plus);
  const card = good.type === "material" ? `data-material="${good.material}"` : good.type === "elixir" ? `data-elixir="${good.grade}"` : `data-potion="${good.potion}"`;
  return `<span class="picture" ${card}>${goodIcon(good)}</span>`;
}

export function bookHead(good: Good, page: Page<BookResponse> | undefined): string {
  const name = good.type === "piece" ? `${PIECES[good.kind].name}${plusText(good.plus)}` : goodName(good);
  return `${picture(good)}<h2 data-key="book-title" tabindex="-1">${name}</h2>${good.type === "piece" ? tierName(good.tier) : ""}${lateNotice(page)}`;
}

const stat = (label: string, value: string): string => `<div><small>${label}</small><b>${value}</b></div>`;
const orDash = (value: number | null | undefined): string => (value == null ? "–" : value < 100 ? decimal(value) : gold(Math.round(value)));
export function bookStats(view: GameView, good: Good, book: BookResponse | undefined): string {
  const shop = shopPrice(good);
  return `<div class="supply-stats">${stat("Você tem", gold(ownedGood(view, good)))}${stat("Média", orDash(book?.average))}${stat("Última", orDash(book?.last))}${shop === null ? "" : stat("Loja", gold(shop))}</div>`;
}

/** Só em peças. O número ao lado da raridade é o de ofertas abertas nela. */
export function stackPick(good: Good, goods: MarketResponse["goods"]): string {
  if (good.type !== "piece") return "";
  const { kind, tier, plus } = good;
  const tiers = TIERS.map(({ name, color }, i) => {
    const offers = offersOfTier(goods, kind, i as Tier);
    return toggle(i === tier, `<i class="dot" style="--c:${color}"></i>${name}${offers ? ` ${whole(offers)}` : ""}`, `tier-${i}`, "tier", `data-tier="${i}"${offers ? ` aria-label="${name}, ${offersText(offers)}"` : ""}`, { size: "small" });
  });
  const pluses = Array.from({ length: MAX_PLUS }, (_, i): [string, string] => {
    const offers = offersOf(goods, { ...good, plus: i + 1 });
    return [String(i + 1), `Refino +${i + 1}${offers ? ` · ${offersText(offers)}` : ""}`];
  });
  return `<div class="rail" role="group" aria-label="Raridade">${tiers.join("")}</div>${picker("market-plus", "Refino +0", plus ? String(plus) : null, pluses, "Refino")}`;
}

// ---------- ofertas ----------
const LISTS: Readonly<Record<Side, { title: string; verb: string; to: string; none: string }>> = {
  sell: { title: "Vendas", verb: "Comprar", to: "de", none: "Ninguém vendendo" },
  buy: { title: "Compras", verb: "Vender", to: "para", none: "Ninguém comprando" },
};
/** Ex.: "Comprar de Morgana". `side`: o lado de quem fez a oferta. */
export const dealTitle = (side: Side, offer: OfferRow): string => `${LISTS[side].verb} ${LISTS[side].to} ${ownerName(offer)}`;
export const verbFor = (side: Side): string => LISTS[side].verb;

/** `trades`: pode negociar; `chosen`: a oferta que está no quadro de baixo. */
interface TableLook { average: number | null; trades: boolean; chosen: number | null }

function offerLine(side: Side, offer: OfferRow, { average, trades, chosen }: TableLook): string {
  const { id, price, left, mine } = offer, off = farFrom(price, average);
  const far = off ? ` <span class="tag">${off > 0 ? "▲" : "▼"} ${farText(off)}</span>` : "";
  const act = mine ? '<span class="tag">Sua</span>' : trades
    ? toggle(id === chosen, verbFor(side), `offer-${id}`, "offer", `data-id="${id}" aria-label="${dealTitle(side, offer)}, ${full(left)} a ${full(price)} de ouro cada"`, { size: "small" }) : "";
  return `<tr${mine ? ' class="mine"' : ""}><td>${mine ? "Você" : ownerName(offer)}</td><td>${whole(left)}</td><td>${far}${gold(price)}</td><td>${gold(price * left)}</td><td>${act}</td></tr>`;
}

function offersTable(side: Side, rows: readonly OfferRow[], look: TableLook): string {
  const { title, none } = LISTS[side];
  return `<table class="offers-table" aria-label="${title}"><thead><tr><th scope="col">${title}</th><th scope="col">Qtd.</th><th scope="col">Preço</th><th scope="col">Total</th><th scope="col"><span class="unseen">Negociar</span></th></tr></thead>
    <tbody>${rows.length ? rows.map((row) => offerLine(side, row, look)).join("") + (rows.length < BOOK_ROWS ? "" : `<tr><td colspan="5" class="none">As ${BOOK_ROWS} melhores</td></tr>`) : `<tr><td colspan="5" class="none">${none}</td></tr>`}</tbody></table>`;
}

export function bookOffers(good: Good, page: Page<BookResponse> | undefined, trades: boolean, chosen: number | null): string {
  if (!page?.data) return waitingState(page);
  const { sells, buys, average } = page.data;
  return (["sell", "buy"] as const).map((side) => `<div class="offers-list" tabindex="0" role="group" aria-label="Lista de ${LISTS[side].title.toLowerCase()}" data-key="list-${side}" data-scroll="${side}-${goodId(good)}">${
    offersTable(side, side === "sell" ? sells : buys, { average, trades, chosen })}</div>`).join("");
}

export const noBook = (): string => emptyState("Escolha um item");
