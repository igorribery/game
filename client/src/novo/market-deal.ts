// Mercado: o quadro de negócio. Cria uma oferta ou aceita a que foi escolhida no livro.
import { canTrade, feeOf, isValuable, MARKET_LEVEL, MAX_OFFERS, MAX_PRICE, MAX_UNITS, goodId, ownedGood, shopPrice, type AcceptResult, type BookResponse, type Good, type OfferRow, type PlaceResult, type Side } from "../../../shared/market.js";
import { bestLevel } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { byId } from "./dom.js";
import { full, whole } from "./format.js";
import { dealTitle, farFrom, farText, verbFor } from "./market-book.js";
import { goodName } from "./market-goods.js";
import type { Store } from "./store.js";
import { bar, button, confirmed, say, send, stepper, toggle } from "./ui.js";

/** O que o quadro precisa saber. `open`: quantas ofertas a conta já tem abertas. */
export interface Deal { view: GameView; good: Good; book: BookResponse | undefined; open: number }

/** Os campos ficam como foram digitados: o motivo no botão diz o que falta. */
let side: Side = "sell";
let price = "";
let count = "1";
let anonymous = false;
/** A oferta do livro que está sendo aceita. */
let taking: number | null = null;
/** Muda quando o jogo, e não o jogador, troca um campo. Sem isto, voltar ao valor já desenhado deixaria o digitado na tela. */
let turn = 0;

/** "1.000" é mil, como se escreve aqui: `Number` leria 1. O que não é número inteiro vira NaN, e o botão diz por quê. */
const amount = (text: string): number => (/^(\d*|\d{1,3}(\.\d{3})+)$/.test(text.trim()) ? Number(text.replaceAll(".", "")) : NaN);
const priceNow = (): number => amount(price);
const countNow = (): number => amount(count);

function refill(nextCount: number | string, nextPrice = price): void {
  count = String(nextCount);
  price = nextPrice;
  turn++;
}
export function clearDeal(): void {
  taking = null;
  refill(1, "");
}
export function resetDeal(): void {
  clearDeal();
  side = "sell";
  anonymous = false;
}
/** Outro item: quem tem quer vender, quem não tem quer comprar. */
export function startDeal(view: GameView, good: Good): void {
  clearDeal();
  side = ownedGood(view, good) ? "sell" : "buy";
}

// ---------- contas ----------
interface Taken { offer: OfferRow; from: Side }
function takenOf({ book }: Deal): Taken | null {
  const find = (from: Side, rows: readonly OfferRow[] = []): Taken | null => {
    const offer = rows.find(({ id }) => id === taking);
    return offer ? { offer, from } : null;
  };
  return taking === null ? null : find("sell", book?.sells) ?? find("buy", book?.buys);
}
export const takingNow = (): number | null => taking;
/** A oferta escolhida saiu do livro: volta a criar oferta. Devolve se foi isso. */
export function dropGone(deal: Deal): boolean {
  const gone = taking !== null && !!deal.book && !takenOf(deal);
  if (gone) clearDeal();
  return gone;
}

/** Quantas unidades o ouro compra, com a taxa junto em quem cria a oferta. */
function affordable(have: number, each: number, withFee: boolean): number {
  if (!(each > 0)) return 0;
  const cost = (n: number): number => each * n + (withFee ? feeOf(each, n) : 0);
  let n = Math.min(MAX_UNITS, Math.floor(have / each));
  if (withFee) n = Math.min(n, Math.floor((have * 100) / (each * 101)) + 1); // a taxa arredonda para cima: acerta por perto
  while (n > 0 && cost(n) > have) n--;
  return n;
}
/** O que "Tudo" preenche. Zero: não dá nenhuma. */
function most(deal: Deal): number {
  const { view, good } = deal, taken = takenOf(deal);
  if (taken) return Math.min(taken.offer.left, taken.from === "buy" ? ownedGood(view, good) : affordable(view.gold, taken.offer.price, false));
  return side === "sell" ? Math.min(MAX_UNITS, ownedGood(view, good)) : affordable(view.gold, priceNow(), true);
}
/** Até onde o "+" vai. */
const limitOf = (deal: Deal): number => Math.max(1, takenOf(deal) || side === "sell" ? most(deal) : MAX_UNITS);

/** As ofertas do outro lado que fecham com o preço digitado, pelo livro que está na tela. */
function meeting({ book }: Deal): OfferRow[] {
  const wanted = priceNow(), others = (side === "sell" ? book?.buys : book?.sells) ?? [];
  return wanted > 0 ? others.filter((offer) => (side === "sell" ? offer.price >= wanted : offer.price <= wanted)) : [];
}
/** Quanto fecha assim que a oferta for criada. */
const instant = (deal: Deal): number => Math.min(countNow(), meeting(deal).reduce((sum, { left }) => sum + left, 0));
/** O servidor recusa a oferta que fecharia com outra da própria conta. */
const meetsOwn = (deal: Deal): boolean => meeting(deal).some(({ mine }) => mine);

const isCount = (value: number): boolean => Number.isInteger(value) && value >= 1;
/** Por que a venda ou a compra ainda não pode ser feita. Vazio: pode. */
function whyNotUnits({ view, good }: Deal, selling: boolean, units: number, spend: number): string {
  if (!isCount(units)) return "Diga a quantidade";
  if (units > MAX_UNITS) return `Até ${whole(MAX_UNITS)} por oferta`;
  if (selling && ownedGood(view, good) < units) return "Você não tem tudo isso";
  return view.gold < spend ? (selling ? "Falta ouro para a taxa" : "Falta ouro") : "";
}
function whyNotPlace(deal: Deal): string {
  const each = priceNow(), units = countNow(), selling = side === "sell";
  if (deal.open >= MAX_OFFERS) return `Limite de ${MAX_OFFERS} ofertas`;
  if (selling && !ownedGood(deal.view, deal.good)) return "Você não tem";
  if (!price) return "Diga o preço";
  if (each > MAX_PRICE) return "Preço até 1 bilhão";
  if (!isCount(each)) return "Preço inválido";
  if (!deal.book) return "Espere as ofertas"; // sem a média, o aviso de preço ruim não teria como sair
  if (meetsOwn(deal)) return "Fecharia com outra sua";
  return whyNotUnits(deal, selling, units, (selling ? 0 : each * units) + feeOf(each, units));
}
function whyNotTake(deal: Deal, { offer, from }: Taken): string {
  const units = countNow(), selling = from === "buy";
  if (selling && !ownedGood(deal.view, deal.good)) return "Você não tem";
  if (units > offer.left) return `Só restam ${whole(offer.left)}`;
  return whyNotUnits(deal, selling, units, selling ? 0 : offer.price * units);
}

// ---------- desenho ----------
const sum = (label: string, value: number): string => `<span><small>${label}</small> <b>${full(value)}</b></span>`;
function sums(deal: Deal): string {
  const taken = takenOf(deal), each = taken ? taken.offer.price : priceNow(), units = countNow();
  const total = each > 0 && units > 0 ? each * units : 0;
  if (taken) return sum("Total", total);
  const meets = meetsOwn(deal) ? 0 : instant(deal);
  return `${sum("Total", total)}${sum("Taxa", total ? feeOf(each, units) : 0)}${meets > 0 ? `<span class="tag on">Fecha na hora com ${whole(meets)}</span>` : ""}`;
}
/** O texto do botão principal é o motivo, quando há um. */
function mainButton(deal: Deal): { text: string; off: boolean } {
  const taken = takenOf(deal), why = taken ? whyNotTake(deal, taken) : whyNotPlace(deal);
  return { text: why || (taken ? verbFor(taken.from) : "Criar oferta"), off: !!why };
}

/** Enter no campo aperta o botão principal. */
const CONFIRMS = 'data-confirm="deal-go" data-live';
/** Campo de texto: o de número do navegador lê "1.000" como 1. */
const asText = (field: string, value: string): string => field.replace("<input", `<input ${CONFIRMS}`).replace('type="number"', 'type="text" autocomplete="off"').replace(/value="[^"]*"/, () => `value="${value}"`);
function fields(deal: Deal): string {
  const taken = takenOf(deal), { text, off } = mainButton(deal);
  const priceField = taken ? "" : `<span class="field"><label for="price">Preço de cada</label><input id="price" class="price" data-key="price" ${CONFIRMS} type="text" inputmode="numeric" autocomplete="off" value="${price}"></span>`;
  return `<div class="in" data-turn="${turn}"><div class="row">${priceField}<span class="field"><label for="count">Quantidade</label>${
    asText(stepper("count", "count", 0, limitOf(deal)), count)}</span>${button("Tudo", "all", "all", { off: most(deal) < 1, attrs: 'id="deal-all"' })}</div>
    <div class="row apart"><div class="row sums" id="deal-sums">${sums(deal)}</div>${button(text, "deal-go", taken ? "take" : "place", { kind: "main", off, attrs: 'id="deal-go"' })}</div></div>`;
}

/** Abaixo do nível o mercado é só para olhar. */
function closedDeal(view: GameView): string {
  const level = bestLevel(view);
  return `<header><h2>Abre no nível ${MARKET_LEVEL}</h2></header><div class="in"><div class="progress">${bar(level / MARKET_LEVEL, "--gold")}<small>${level} de ${MARKET_LEVEL}</small></div></div>`;
}

export function dealBox(view: GameView, deal: Deal | null): string {
  if (!canTrade(view)) return closedDeal(view);
  if (!deal) return "";
  const taken = takenOf(deal);
  if (taken) return `<header><h2>${dealTitle(taken.from, taken.offer)}</h2>${button("Voltar", "deal-back", "back", { size: "small" })}</header>${fields(deal)}`;
  const choice = (id: Side, label: string): string => toggle(side === id, label, `side-${id}`, "side", `data-side="${id}"`, { size: "small" });
  return `<header><h2>Criar oferta</h2><div class="row"><div class="rail" role="group" aria-label="Vender ou comprar">${choice("sell", "Vender")}${choice("buy", "Comprar")}</div>${
    toggle(anonymous, `<i class="check" aria-hidden="true">${anonymous ? "✓" : ""}</i>Anônimo`, "anonymous", "anonymous", 'title="Esconde o seu nome na oferta"', { size: "small" })}</div></header>${fields(deal)}`;
}

/** Digitar muda só as contas e os botões: redesenhar tudo tiraria o cursor do lugar. Devolve se o campo era daqui. */
export function typeDeal(key: string, value: string, deal: Deal): boolean {
  const typed = value.replace(/["<>&]/g, ""); // volta para o campo como está
  if (key === "price") price = typed;
  else if (key === "count") count = typed;
  else return false;
  const { text, off } = mainButton(deal), go = byId<HTMLButtonElement>("deal-go");
  byId("deal-sums").innerHTML = sums(deal);
  go.textContent = text;
  go.disabled = off;
  byId<HTMLButtonElement>("deal-all").disabled = most(deal) < 1;
  return true;
}

// ---------- ações ----------
/** Devolve se a ação era dos campos. Nenhuma gasta nada. */
export function handleDeal(action: string, data: DOMStringMap, deal: Deal): boolean {
  const step = action === "more" ? 1 : action === "less" ? -1 : 0;
  if (step) refill(Math.max(1, Math.min(limitOf(deal), (countNow() || 0) + step)));
  else if (action === "all") refill(most(deal));
  else if (action === "side") side = data.side as Side;
  else if (action === "anonymous") anonymous = !anonymous;
  else if (action === "back") clearDeal();
  else if (action === "offer") {
    taking = Number(data.id);
    refill(Math.max(1, most(deal)));
  } else return false;
  return true;
}

interface Terms { selling: boolean; each: number; units: number; spend: number }
/** O que pode sair caro neste negócio, para quem confirma. */
function risks({ view, good, book }: Deal, { selling, each, spend }: Terms): string[] {
  const shop = shopPrice(good), off = farFrom(each, book?.average ?? null);
  return [
    selling && isValuable(good) ? "Item valioso." : "",
    spend * 2 > view.gold ? "Gasta mais da metade do seu ouro." : "",
    selling && shop !== null && each < shop ? `A Loja paga ${whole(shop)} cada.` : "",
    (selling ? off < 0 : off > 0) ? `Preço ${farText(off)} ${selling ? "abaixo" : "acima"} da média.` : "",
  ].filter(Boolean);
}
async function agreed(deal: Deal, terms: Terms, question: string): Promise<boolean> {
  const found = risks(deal, terms);
  return !found.length || confirmed(`${question} ${found.join(" ")}`, terms.selling ? "Confirmar venda" : "Confirmar compra");
}
const consent = (good: Good, selling: boolean): object => (selling && isValuable(good) ? { confirm: true } : {});

function placedText(result: PlaceResult | undefined, selling: boolean, units: number, name: string): string {
  if (!result) return `Oferta enviada: ${selling ? "vender" : "comprar"} ${whole(units)}× ${name}.`; // resposta perdida e repetida: não se sabe quanto fechou
  const { traded, gold: paid, left } = result;
  const waits = left ? `Oferta criada: ${selling ? "vender" : "comprar"} ${whole(left)}× ${name}.` : "";
  return traded ? `${selling ? "Vendeu" : "Comprou"} ${whole(traded)}× ${name} por ${full(paid)} de ouro. ${waits}`.trim() : waits;
}
/** Cria a oferta. Devolve se ela saiu. */
export async function place(store: Store, deal: Deal): Promise<boolean> {
  if (whyNotPlace(deal)) return false;
  const { good } = deal, selling = side === "sell", each = priceNow(), units = countNow(), fee = feeOf(each, units), name = goodName(good);
  const body = { good: goodId(good), side, price: each, count: units, anonymous, ...consent(good, selling) };
  const question = `${selling ? "Vender" : "Comprar"} ${whole(units)}× ${name} por ${full(each * units)} de ouro, com taxa de ${full(fee)}?`;
  if (!(await agreed(deal, { selling, each, units, spend: (selling ? 0 : each * units) + fee }, question))) return false;
  const answer = await send(store, "/offer", body);
  if (!answer) return false;
  clearDeal();
  say(placedText(answer.result, selling, units, name), "good");
  return true;
}

/** Aceita a oferta escolhida. Devolve se o negócio saiu. */
export async function take(store: Store, deal: Deal): Promise<boolean> {
  const taken = takenOf(deal);
  if (!taken || whyNotTake(deal, taken)) return false;
  const { good } = deal, { offer: { id, price: each }, from } = taken, selling = from === "buy", units = countNow(), name = goodName(good);
  const question = `${verbFor(from)} ${whole(units)}× ${name} por ${full(each * units)} de ouro?`;
  if (!(await agreed(deal, { selling, each, units, spend: selling ? 0 : each * units }, question))) return false;
  const answer = await send(store, "/accept", { id, count: units, ...consent(good, selling) });
  if (!answer) return false;
  clearDeal();
  const done: AcceptResult = answer.result ?? { count: units, gold: each * units };
  say(`${selling ? "Vendeu" : "Comprou"} ${whole(done.count)}× ${name} por ${full(done.gold)} de ouro.`, "good");
  return true;
}
