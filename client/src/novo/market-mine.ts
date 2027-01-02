// Mercado: as ofertas abertas da conta, o histórico dela e o aviso do que aconteceu enquanto o jogador estava fora.
import { LOG_ROWS, MAX_OFFERS, readGood, type GoodId, type LogRow, type Mail, type MineResponse, type MyOffer } from "../../../shared/market.js";
import { full, whole } from "./format.js";
import type { Page } from "./market-data.js";
import { gold } from "./market-book.js";
import { goodIcon, goodName, lateNotice, waitingState } from "./market-goods.js";
import type { Store } from "./store.js";
import { button, confirmed, emptyState, say, send } from "./ui.js";

const MINUTE = 60_000, HOUR = 60 * MINUTE, DAY = 24 * HOUR;
/** Só a maior unidade. Ex.: "29 dias", "2 h" e "5 min". */
function roughly(ms: number): string {
  const days = Math.floor(ms / DAY);
  if (days) return `${days} ${days === 1 ? "dia" : "dias"}`;
  return ms >= HOUR ? `${Math.floor(ms / HOUR)} h` : `${Math.max(1, Math.floor(ms / MINUTE))} min`;
}

const nameOf = (id: GoodId): string => goodName(readGood(id)!);
const itemCell = (id: GoodId): string => `<span class="item">${goodIcon(readGood(id)!)}<b>${nameOf(id)}</b></span>`;

/** Uma tabela que no celular vira uma lista de fichas. Os papéis ficam escritos porque o navegador os esquece quando o CSS muda o desenho dela. */
function ledger(label: string, heads: readonly string[], rows: readonly (readonly string[])[]): string {
  return `<table class="ledger-table" role="table" aria-label="${label}"><thead role="rowgroup"><tr role="row">${heads.map((head) => `<th scope="col" role="columnheader">${head}</th>`).join("")}</tr></thead>
    <tbody role="rowgroup">${rows.map((cells) => `<tr role="row">${cells.map((cell, i) => `<td role="cell" data-head="${heads[i]}">${cell}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}

// ---------- minhas ofertas ----------
export function mineHead(page: Page<MineResponse> | undefined): string {
  if (!page?.data) return "<h2>Minhas ofertas</h2>";
  const { offers } = page.data, kept = offers.reduce((sum, { side, price, left }) => sum + (side === "buy" ? price * left : 0), 0);
  return `<h2>Minhas ofertas</h2><span class="tag">${offers.length} de ${MAX_OFFERS}</span><span class="tag kept">Ouro guardado em compras: ${gold(kept)}</span>${lateNotice(page)}`;
}
const offerCells = ({ id, good, side, price, left, count, endsAt }: MyOffer, now: number): string[] => [
  itemCell(good), side === "sell" ? "Venda" : "Compra", `${whole(left)} de ${whole(count)}`, gold(price), gold(price * left), roughly(endsAt - now),
  button("Cancelar", `withdraw-${id}`, "withdraw", { size: "small", attrs: `data-id="${id}" aria-label="Cancelar ${side === "sell" ? "venda" : "compra"} de ${whole(left)} ${nameOf(good)}"` }),
];
export function mineList(page: Page<MineResponse> | undefined, now: number): string {
  if (!page?.data) return waitingState(page);
  const { offers } = page.data;
  return offers.length ? ledger("Minhas ofertas", ["Item", "Tipo", "Restam", "Preço", "Total", "Vence em", "Ação"], offers.map((offer) => offerCells(offer, now))) : emptyState("Nenhuma oferta aberta");
}

/** Pergunta antes, porque a taxa se perde. Devolve se cancelou. */
export async function withdraw(store: Store, page: Page<MineResponse> | undefined, id: number): Promise<boolean> {
  const offer = page?.data?.offers.find((one) => one.id === id);
  if (!offer) return false;
  const { good, side, price } = offer, name = nameOf(good);
  if (!(await confirmed(`Cancelar a ${side === "sell" ? "venda" : "compra"} de ${whole(offer.left)}× ${name}? A taxa não volta.`, "Cancelar oferta"))) return false;
  const answer = await send(store, "/withdraw", { id });
  if (!answer) return false;
  const left: number = answer.result?.left ?? offer.left;
  say(`Oferta cancelada. Voltou: ${side === "sell" ? `${whole(left)}× ${name}` : `${full(left * price)} de ouro`}.`, "good");
  return true;
}

// ---------- histórico ----------
export const logHead = (page: Page<MineResponse> | undefined): string =>
  `<h2>Histórico</h2>${(page?.data?.log.length ?? 0) < LOG_ROWS ? "" : `<span class="tag">Últimos ${LOG_ROWS}</span>`}${lateNotice(page)}`;
const whatHappened = ({ what, side }: LogRow): string => (side === "sell"
  ? { traded: "Vendeu", cancelled: "Cancelou venda", expired: "Venda venceu" } : { traded: "Comprou", cancelled: "Cancelou compra", expired: "Compra venceu" })[what];
export function logList(page: Page<MineResponse> | undefined, now: number): string {
  if (!page?.data) return waitingState(page);
  const { log } = page.data;
  return log.length ? ledger("Histórico", ["Item", "Negócio", "Qtd.", "Preço", "Total", "Quando"],
    log.map((row) => [itemCell(row.good), whatHappened(row), whole(row.count), gold(row.price), gold(row.price * row.count), `há ${roughly(now - row.at)}`])) : emptyState("Nenhum negócio ainda");
}

// ---------- aviso ----------
const some = (count: number, one: string, many: string): string => (count ? `${whole(count)} ${count === 1 ? one : many}` : "");
/** Uma entrega é dita por inteiro; várias, só as contas. */
export function mailText(mail: readonly Mail[]): string {
  if (mail.length === 1) {
    const [{ what, good, count, gold: paid }] = mail, goods = `${whole(count)}× ${nameOf(good)}`;
    if (what === "sold") return `Mercado: vendeu ${goods} por ${whole(paid)} de ouro.`;
    if (what === "expired" && paid) return `Mercado: a compra de ${goods} venceu e voltaram ${full(paid)} de ouro.`;
    return what === "bought" ? `Mercado: comprou ${goods}.` : `Mercado: a venda de ${goods} venceu e os itens voltaram.`;
  }
  const of = (what: Mail["what"]): Mail[] => mail.filter((one) => one.what === what), sold = of("sold");
  const parts = [
    sold.length ? `${some(sold.length, "venda", "vendas")} por ${whole(sold.reduce((sum, one) => sum + one.gold, 0))} de ouro` : "",
    some(of("bought").length, "compra", "compras"), some(of("expired").length, "oferta vencida", "ofertas vencidas"),
  ].filter(Boolean);
  return `Mercado: ${parts.length > 1 ? `${parts.slice(0, -1).join(", ")} e ${parts.at(-1)}` : parts[0]}.`;
}
