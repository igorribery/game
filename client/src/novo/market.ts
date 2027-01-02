// Mercado entre jogadores, como o do Tibia: o item de um lado e, do outro, as vendas, as compras e a criação de oferta.
import type { Tier } from "../../../shared/catalog.js";
import { canTrade, goodId, readGood, type Good, type Mail } from "../../../shared/market.js";
import { paintParts } from "./dom.js";
import { bookHead, bookOffers, bookStats, noBook, stackPick } from "./market-book.js";
import { askBook, askIndex, askMine, bookPage, forgetPages, indexPage, minePage, stalePages } from "./market-data.js";
import { clearDeal, dealBox, dropGone, handleDeal, place, resetDeal, startDeal, take, takingNow, typeDeal, type Deal } from "./market-deal.js";
import { clearQuery, goodsFilters, goodsList, handleGoods, pickStack, resetGoods, shelfRail, typeGoods } from "./market-goods.js";
import { logHead, logList, mailText, mineHead, mineList, withdraw } from "./market-mine.js";
import type { Store } from "./store.js";
import { say, screenTitle, toggle, type After, type Tab } from "./ui.js";

export { setMarketReader } from "./market-data.js";

type Page = "market" | "mine" | "log";
let open: Page = "market";
let current: Good | null = null;
/** A última entrega já avisada: a mesma resposta é desenhada mais de uma vez. */
let told: Mail[] | null = null;

/** Outra conta começa do zero: as linhas guardadas marcam o que era do dono. */
export function resetMarket(): void {
  open = "market";
  current = null;
  resetGoods();
  resetDeal();
  forgetPages();
}

/** O aviso do que chegou nesta resposta, uma vez só. Nulo quando não há nada novo. */
export function receiveMail(mail: Mail[] | null): string | null {
  if (!mail?.length || mail === told) return null;
  told = mail;
  stalePages();
  return mailText(mail);
}

// ---------- desenho ----------
const TABS = `<div class="market-tabs">${screenTitle("Mercado")}<div class="rail" role="group" aria-label="Partes do mercado" data-part="market-tabs"></div></div>`;
const MARKET = `${TABS}<section class="box goods-box" aria-label="Itens"><header><div class="rail-slot" data-part="market-shelves"></div>
    <input class="find" type="search" data-key="find" placeholder="Buscar…" aria-label="Buscar item" autocomplete="off"><div class="goods-filters" data-part="market-filters"></div></header><div class="fill" data-part="market-goods"></div></section>
  <section class="box book" aria-label="Ofertas do item"><header data-part="book-head"></header><div class="book-facts"><div data-part="book-stats"></div><div class="row" data-part="book-stack"></div></div><div class="book-offers" data-part="book-offers"></div></section>
  <section class="box deal" aria-label="Negócio" data-part="deal"></section>`;
const LEDGER = `${TABS}<section class="box"><header data-part="ledger-head"></header><div class="fill" data-part="ledger"></div></section>`;

function tabs(): string {
  const offers = minePage()?.data?.offers.length;
  const tab = (id: Page, label: string): string => toggle(id === open, label, `tab-${id}`, "tab", `data-tab="${id}"`);
  return tab("market", "Mercado") + tab("mine", `Minhas ofertas${offers ? ` ${offers}` : ""}`) + tab("log", "Histórico");
}

const dealOf = (store: Store): Deal | null =>
  current && { view: store.view!, good: current, book: bookPage(goodId(current))?.data, open: minePage()?.data?.offers.length ?? 0 };

function drawMarket(root: HTMLElement, store: Store): void {
  // A moldura é nova: a tela acabou de abrir. O que foi digitado e não enviado se perde.
  if (!root.querySelector('[data-part="market-goods"]')) {
    clearQuery();
    clearDeal();
  }
  const view = store.view!, deal = dealOf(store), book = current ? bookPage(goodId(current)) : undefined, goods = indexPage()?.data?.goods ?? {};
  if (deal && dropGone(deal)) say("Essa oferta acabou de sair.", "bad");
  paintParts(root, MARKET, {
    "market-tabs": tabs(),
    "market-shelves": shelfRail(),
    "market-filters": goodsFilters(view),
    "market-goods": goodsList(view, indexPage(), current),
    "book-head": current ? bookHead(current, book) : "",
    "book-stats": current ? bookStats(view, current, book?.data) : "",
    "book-stack": current ? stackPick(current, goods) : "", // à parte: redesenhar fecharia a lista de refinos aberta
    "book-offers": current ? bookOffers(current, book, canTrade(view), takingNow()) : noBook(),
    deal: dealBox(view, deal),
  });
}

function drawLedger(root: HTMLElement, store: Store): void {
  const mine = open === "mine", page = minePage(), now = store.now();
  paintParts(root, LEDGER, {
    "market-tabs": tabs(),
    "ledger-head": mine ? mineHead(page) : logHead(page),
    ledger: `<div class="in" tabindex="0" role="group" aria-label="${mine ? "Minhas ofertas" : "Histórico"}" data-key="ledger-list" data-scroll="ledger-${open}">${mine ? mineList(page, now) : logList(page, now)}</div>`,
  });
}
const draw = (root: HTMLElement, store: Store): void => (open === "market" ? drawMarket : drawLedger)(root, store);

/** Pede o que esta parte mostra. A resposta só desenha se o mercado ainda estiver aberto. */
function load(root: HTMLElement, store: Store): void {
  const done = (): void => { if (store.view && root.querySelector('[data-part="market-tabs"]')) draw(root, store); };
  askMine(done); // também no livro: a aba mostra quantas ofertas a conta tem, e há um limite
  if (open !== "market") return;
  askIndex(done);
  if (current) askBook(goodId(current), done);
}

// ---------- ações ----------
function openGood(good: Good, store: Store): After {
  const same = current && good.type === "piece" && current.type === "piece" ? current.kind === good.kind : !!current && goodId(current) === goodId(good);
  if (!same) {
    const tier = current?.type === "piece" ? current.tier : 0;
    current = good.type === "piece" ? pickStack(store.view!, indexPage()?.data?.goods ?? {}, good.kind, tier) : good;
    startDeal(store.view!, current);
  }
  return { focus: ['[data-key="book-title"]'], reveal: ".book" };
}
/** Outra raridade ou refino é outro livro: a oferta e o preço digitado não valem nele. */
function changeStack(change: { tier?: Tier; plus?: number }): void {
  if (current?.type !== "piece") return;
  current = { ...current, ...change };
  clearDeal();
}

/** Deu certo ou não, o mercado mudou: tudo é pedido de novo no desenho seguinte. */
async function trade(action: string, data: DOMStringMap, store: Store): Promise<void | After> {
  const deal = dealOf(store);
  if (action === "withdraw") {
    const done = await withdraw(store, minePage(), Number(data.id));
    stalePages();
    if (!done) return; // o foco já voltou ao botão
    return { focus: ['[data-key="ledger-list"]'] };
  }
  if (!deal) return;
  const done = await (action === "take" ? take : place)(store, deal);
  stalePages();
  if (done) return { focus: ['[data-key="price"]'] };
}

export const marketTab: Tab = {
  get layout() { return open === "market" ? "market" : "market ledger"; },
  render(root, store) {
    load(root, store);
    draw(root, store);
  },
  handle(action, data, store) {
    if (action === "again") return stalePages();
    if (action === "tab") {
      open = data.tab as Page;
      if (open !== "market") stalePages();
      return { focus: [`[data-key="tab-${open}"]`] }; // a moldura trocou, e o foco teria ido para o título
    }
    if (handleGoods(action, data)) return;
    if (action === "good") return openGood(readGood(data.good)!, store);
    if (action === "tier") return changeStack({ tier: Number(data.tier) as Tier });
    if (action === "place" || action === "take" || action === "withdraw") return trade(action, data, store);
    const deal = dealOf(store);
    if (!deal || !handleDeal(action, data, deal)) return;
    if (action === "offer") return { focus: ['[data-key="count"]'], reveal: ".deal" };
  },
  input(key, value, store) {
    if (key === "market-plus") {
      changeStack({ plus: Number(value) });
      return true;
    }
    const deal = dealOf(store);
    if (deal && typeDeal(key, value, deal)) return false;
    return typeGoods(key, value);
  },
};
