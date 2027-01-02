// A tela do Mercado.
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { marketTab, receiveMail, resetMarket, setMarketReader } from "../../client/src/novo/market.js";
import type { MarketReader } from "../../client/src/novo/market-data.js";
import { createStore, type Store } from "../../client/src/novo/store.js";
import { forgetNews, say, sayNews } from "../../client/src/novo/ui.js";
import { PIECES } from "../../shared/catalog.js";
import { goodId, MARKET_LEVEL, MAX_OFFERS, shopPrice, type BookResponse, type Good, type LogRow, type Mail, type MyOffer, type OfferRow } from "../../shared/market.js";
import { MATERIAL_IDS, MATERIALS } from "../../shared/materials.js";
import { newKingdom, type GameState } from "../../shared/state.js";
import { toView } from "../../shared/view.js";
import { FakeElement, newRoot, page } from "./fake-dom.js";

const STEEL: Good = { type: "material", material: "metal3" };
const steel = goodId(STEEL);
const settle = () => new Promise((resolve) => setImmediate(resolve));

/** Um reino que já pode negociar, com ouro e aço. */
function richKingdom(change: (state: GameState) => void = () => {}): GameState {
  const state = newKingdom(0, 1, { look: "queen", name: "Ana" });
  state.heroes[0].level = MARKET_LEVEL;
  state.gold = 100_000;
  state.materials.metal3 = 320;
  change(state);
  return state;
}
interface Sent { path: string; body: any }
function newStore(state = richKingdom(), result: unknown = undefined): { store: Store; sent: Sent[] } {
  const sent: Sent[] = [];
  const act = async (path: string, body: object) => { sent.push({ path, body }); return result; };
  return { store: { view: toView(state), now: () => 1000 * 24 * 3_600_000, act } as unknown as Store, sent };
}
const row = (id: number, price: number, left: number, more: Partial<OfferRow> = {}): OfferRow => ({ id, name: `R${id}`, price, left, mine: false, ...more });
const book = (more: Partial<BookResponse> = {}): BookResponse => ({ ok: true, sells: [], buys: [], average: null, last: null, ...more });
const reader = (more: Partial<MarketReader> = {}): MarketReader => ({
  index: async () => ({ ok: true, goods: {} }), book: async () => book(), mine: async () => ({ ok: true, offers: [], log: [] }), ...more,
});

/** A janela de confirmação: guarda as perguntas e responde com `answer`. */
const dialog = { asked: [] as string[], answer: "yes" };
/** Os elementos que a tela muda por `id`, sem redesenhar. */
let byId: Record<string, any> = {};
beforeEach(() => {
  resetMarket();
  setMarketReader(reader());
  Object.assign(dialog, { asked: [], answer: "yes" });
  byId = {};
  Object.assign(page, { getElementById: (id: string) => (byId[id] ??= id === "confirm" ? confirmBox() : Object.assign(new FakeElement(), { textContent: "" })) });
});
function confirmBox(): object {
  const closing: (() => void)[] = [];
  return {
    returnValue: "", dataset: {}, querySelector: () => null,
    addEventListener: (_: string, fn: () => void) => closing.push(fn),
    showModal() {
      dialog.asked.push(`${byId["confirm-title"].textContent}: ${byId["confirm-text"].textContent}`);
      setImmediate(() => { this.returnValue = dialog.answer; closing.splice(0).forEach((fn) => fn()); });
    },
  };
}

/** Abre a tela já no item, com as respostas chegadas. */
async function openOn(good: Good, store: Store, root: HTMLElement): Promise<void> {
  marketTab.render(root, store);
  await settle();
  await marketTab.handle("good", { good: goodId(good) }, store);
  marketTab.render(root, store);
  await settle();
}
async function act(action: string, data: Record<string, string>, store: Store, root: HTMLElement): Promise<void> {
  await marketTab.handle(action, data, store);
  marketTab.render(root, store);
  await settle();
}
function type(key: string, value: string, store: Store, root: HTMLElement): void {
  marketTab.input!(key, value, store);
  marketTab.render(root, store);
}
const mainOf = (shown: string): string => /<button[^>]*data-key="deal-go"[^>]*>[^<]*/.exec(shown)![0];
const rows = (shown: string): number => shown.match(/data-do="good"/g)?.length ?? 0;

// ---------- lista ----------
test("the list starts with the first hero's vocation and sums the offers of every rarity and refine", async () => {
  const { store } = newStore(), { fake, root } = newRoot(), [first] = store.view!.team;
  const kind = PIECES.findIndex(({ cls }) => cls === first);
  setMarketReader(reader({ index: async () => ({ ok: true, goods: { [`piece:${kind}:0:0`]: 2, [`piece:${kind}:3:5`]: 1 } }) }));
  marketTab.render(root, store);
  await settle();
  assert.equal(rows(fake.shown), PIECES.filter(({ cls }) => cls === first).length);
  assert.match(fake.shown, new RegExp(`${PIECES[kind].name}</b>.*?3 ofertas`));
});

test("the search ignores accents, case and the vocation, and never draws more than 100 rows", async () => {
  const { store } = newStore(), { fake, root } = newRoot();
  marketTab.render(root, store);
  type("find", "AGULHA INEXISTENTE", store, root);
  assert.match(fake.shown, /Nada com esse nome/);
  const other = PIECES.find(({ cls, name }) => cls !== store.view!.team[0] && /[áéíóúãõç]/i.test(name))!;
  type("find", other.name.normalize("NFD").replace(/\p{M}/gu, "").toUpperCase(), store, root);
  assert.ok(fake.shown.includes(`<b>${other.name}</b>`));
  type("find", "a", store, root);
  assert.equal(rows(fake.shown), 100);
  assert.match(fake.shown, /Mostrando 100 de \d+/);
});

test("'Com ofertas' and 'Tenho' show only what they say, in every vocation", async () => {
  const last = PIECES.length - 1;
  const { store } = newStore(richKingdom((state) => { state.bag[last][2] = 1; })), { fake, root } = newRoot();
  setMarketReader(reader({ index: async () => ({ ok: true, goods: { [`piece:0:0:0`]: 1, [steel]: 4 } }) }));
  marketTab.render(root, store);
  await settle();
  await act("shown", { id: "offers" }, store, root);
  assert.equal(rows(fake.shown), 1);
  await act("shown", { id: "owned" }, store, root);
  assert.ok(fake.shown.includes(`<b>${PIECES[last].name}</b>`));
  await act("shelf", { id: "materials" }, store, root);
  assert.ok(fake.shown.includes(MATERIALS.metal3.name));
  await act("shown", { id: "all" }, store, root);
  assert.equal(rows(fake.shown), MATERIAL_IDS.length);
});

test("opening a piece picks the lowest rarity with offers, or else the highest the player owns", async () => {
  const { store } = newStore(richKingdom((state) => { state.bag[0][1] = 1; state.bag[0][4] = 1; state.bag[1][4] = 1; })), { root } = newRoot(), asked: string[] = [];
  setMarketReader(reader({
    index: async () => ({ ok: true, goods: { "piece:0:3:2": 1, "piece:0:5:0": 1 } }),
    book: async (good) => { asked.push(good); return book(); },
  }));
  await openOn({ type: "piece", kind: 0, tier: 0, plus: 0 }, store, root);
  await openOn({ type: "piece", kind: 1, tier: 0, plus: 0 }, store, root);
  await act("tier", { tier: "2" }, store, root);
  marketTab.input!("market-plus", "3", store);
  marketTab.render(root, store);
  assert.deepEqual(asked, ["piece:0:3:2", "piece:1:4:0", "piece:1:2:0", "piece:1:2:3"]);
});

// ---------- livro ----------
test("a late answer stays in its own book", async () => {
  const { store } = newStore(), { fake, root } = newRoot(), asked: string[] = [];
  let late!: (data: BookResponse) => void;
  setMarketReader(reader({ book: (good) => { asked.push(good); return good === steel ? new Promise((resolve) => { late = resolve; }) : Promise.resolve(book({ sells: [row(2, 5, 1, { name: "Lia" })] })); } }));
  await openOn(STEEL, store, root);
  assert.match(fake.shown, /Carregando/);
  assert.match(fake.shown, /Criar oferta/);
  await act("good", { good: "material:slime" }, store, root);
  late(book({ sells: [row(1, 12, 500, { name: "Morgana" })] }));
  await settle();
  assert.match(fake.shown, /Lia/);
  assert.doesNotMatch(fake.shown, /Morgana/);
  await act("good", { good: steel }, store, root);
  assert.match(fake.shown, /Morgana/);
  assert.deepEqual(asked, [steel, "material:slime"]);
});

test("a failure offers another try, and the lines already there stay", async () => {
  const { store } = newStore(), { fake, root } = newRoot();
  const fails = async () => { throw new Error("fora"); };
  setMarketReader(reader({ book: fails }));
  await openOn(STEEL, store, root);
  assert.match(fake.shown, /O mercado não respondeu[\s\S]*Tentar de novo/);
  setMarketReader(reader({ book: async () => book({ sells: [row(1, 12, 500)] }) }));
  await act("again", {}, store, root);
  assert.match(fake.shown, /R1/);
  assert.doesNotMatch(fake.shown, /não respondeu/);
  setMarketReader(reader({ book: fails }));
  await act("again", {}, store, root);
  assert.match(fake.shown, /R1/);
  assert.match(fake.shown, /não respondeu/);
});

test("the own offer has its tag and no button, and a price far from the average is marked", async () => {
  const { store } = newStore(), { fake, root } = newRoot();
  setMarketReader(reader({ book: async () => book({ average: 10, last: 11, sells: [row(1, 12, 500, { name: "Morgana" }), row(2, 14, 200, { name: "Ana", mine: true })], buys: [row(3, 6, 9, { name: null })] }) }));
  await openOn(STEEL, store, root);
  assert.match(fake.shown, /class="mine"><td>Você<\/td>.*?▲ 40%.*?Sua/);
  assert.doesNotMatch(fake.shown, /offer-2/);
  assert.match(fake.shown, /aria-label="Comprar de Morgana, 500 a 12 de ouro cada"/);
  assert.match(fake.shown, /Anônimo<\/td>.*?▼ 40%/);
  assert.doesNotMatch(fake.shown, /20%/);
});

// ---------- criar ----------
test("the create form shows the total, the fee, what closes now and why it is off", async () => {
  const { store } = newStore(), { fake, root } = newRoot();
  setMarketReader(reader({ book: async () => book({ buys: [row(1, 13, 30), row(2, 12, 40), row(3, 11, 90), row(4, 8, 500, { mine: true })] }) }));
  await openOn(STEEL, store, root);
  assert.match(mainOf(fake.shown), /disabled>Diga o preço/);
  type("price", "12", store, root);
  type("count", "100", store, root);
  assert.match(fake.shown, /Total<\/small> <b>1\.200<\/b>.*?Taxa<\/small> <b>12<\/b>.*?Fecha na hora com 70/);
  assert.match(mainOf(fake.shown), /(?<!disabled)>Criar oferta/);
  type("price", "8", store, root);
  assert.match(mainOf(fake.shown), /disabled>Fecharia com outra sua/);
  assert.doesNotMatch(fake.shown, /Fecha na hora/);
  type("price", "12", store, root);
  for (const [key, value, why] of [["count", "321", "Você não tem tudo isso"], ["count", "", "Diga a quantidade"], ["price", "1.5", "Preço inválido"], ["price", "2000000000", "Preço até 1 bilhão"]]) {
    type(key, value, store, root);
    assert.match(mainOf(fake.shown), new RegExp(`disabled>${why}`));
  }
  type("price", "1000", store, root);
  await act("side", { side: "buy" }, store, root);
  type("count", "100", store, root);
  assert.match(mainOf(fake.shown), /disabled>Falta ouro/); // 100.000 cabem no ouro, mas não com a taxa
  await act("all", {}, store, root);
  assert.match(fake.shown, /data-key="count"[^>]*value="99"/);
});

test("typing changes only the sums and the button, without drawing the field again", async () => {
  const { store } = newStore(), { root } = newRoot();
  await openOn(STEEL, store, root);
  assert.equal(marketTab.input!("price", "12", store), false);
  assert.match(byId["deal-sums"].innerHTML, /<b>12<\/b>.*?<b>1<\/b>/);
  assert.equal(byId["deal-go"].textContent, "Criar oferta");
  assert.equal(byId["deal-go"].disabled, false);
});

test("the minus button puts back the value already drawn over what was typed", async () => {
  const { store } = newStore(), { fake, root } = newRoot();
  await openOn(STEEL, store, root);
  const before = fake.querySelector('[data-key="count"]');
  marketTab.input!("count", "2", store);
  await act("less", {}, store, root);
  assert.notEqual(fake.querySelector('[data-key="count"]'), before);
  assert.equal(fake.querySelector('[data-key="count"]')!.value, "1");
});

test("a safe offer goes without a question, and everything is asked again after it", async () => {
  const { store, sent } = newStore(richKingdom(), { traded: 30, gold: 390, left: 70, fee: 12 }), { root } = newRoot(), asked: string[] = [];
  setMarketReader({
    index: async () => { asked.push("index"); return { ok: true, goods: {} }; },
    book: async () => { asked.push("book"); return book(); },
    mine: async () => { asked.push("mine"); return { ok: true, offers: [], log: [] }; },
  });
  await openOn(STEEL, store, root);
  asked.length = 0;
  type("price", "12", store, root);
  type("count", "100", store, root);
  await act("anonymous", {}, store, root);
  assert.deepEqual(asked, []);
  await act("place", {}, store, root);
  assert.deepEqual(dialog.asked, []);
  assert.deepEqual(sent, [{ path: "/offer", body: { good: steel, side: "sell", price: 12, count: 100, anonymous: true } }]);
  assert.equal(byId.message.textContent, "Vendeu 30× Aço Orc por 390 de ouro. Oferta criada: vender 70× Aço Orc.");
  assert.deepEqual(asked.sort(), ["book", "index", "mine"]);
});

test("the offer that may cost dear asks first, and a valuable one tells the server it was confirmed", async () => {
  const sword: Good = { type: "piece", kind: 0, tier: 3, plus: 0 };
  const { store, sent } = newStore(richKingdom((state) => { state.bag[0][3] = 1; })), { root } = newRoot();
  await openOn(sword, store, root);
  type("price", String(shopPrice(sword)! - 1), store, root);
  dialog.answer = "no";
  await act("place", {}, store, root);
  assert.match(dialog.asked[0], /Confirmar venda: .*Item valioso\. A Loja paga 50 cada\./);
  assert.deepEqual(sent, []);
  dialog.answer = "yes";
  await act("place", {}, store, root);
  assert.equal(sent[0].body.confirm, true);
});

test("buying far above the average or with more than half the gold asks first", async () => {
  const { store, sent } = newStore(), { root } = newRoot();
  setMarketReader(reader({ book: async () => book({ average: 100, sells: [row(1, 150, 400)] }) }));
  await openOn(STEEL, store, root);
  await act("offer", { id: "1" }, store, root);
  await act("take", {}, store, root);
  assert.match(dialog.asked[0], /Confirmar compra: Comprar 400× Aço Orc por 60\.000 de ouro\? Gasta mais da metade do seu ouro\. Preço 50% acima da média\./);
  assert.deepEqual(sent, [{ path: "/accept", body: { id: 1, count: 400 } }]);
});

test("the account with 100 open offers cannot create another", async () => {
  const { store } = newStore(), { fake, root } = newRoot();
  const offers = Array.from({ length: MAX_OFFERS }, (_, id): MyOffer => ({ id, good: steel, side: "sell", price: 1, left: 1, count: 1, endsAt: 0 }));
  setMarketReader(reader({ mine: async () => ({ ok: true, offers, log: [] }) }));
  await openOn(STEEL, store, root);
  type("price", "12", store, root);
  assert.match(mainOf(fake.shown), /disabled>Limite de 100 ofertas/);
  assert.match(fake.shown, /Minhas ofertas 100/);
});

// ---------- aceitar ----------
test("choosing an offer spends nothing, and it goes back to creating when the offer is gone", async () => {
  const { store, sent } = newStore(), { fake, root } = newRoot();
  let lines = [row(1, 12, 500, { name: "Morgana" })];
  setMarketReader(reader({ book: async () => book({ sells: lines }) }));
  await openOn(STEEL, store, root);
  await act("offer", { id: "1" }, store, root);
  assert.match(fake.shown, /<h2>Comprar de Morgana<\/h2>/);
  assert.match(fake.shown, /Total<\/small> <b>6\.000<\/b>/);
  assert.doesNotMatch(fake.shown, /Taxa/);
  lines = [row(1, 12, 30, { name: "Morgana" })];
  await act("again", {}, store, root);
  assert.match(mainOf(fake.shown), /disabled>Só restam 30/);
  lines = [];
  await act("again", {}, store, root);
  assert.match(fake.shown, /<h2>Criar oferta<\/h2>/);
  assert.match(fake.shown, /Ninguém vendendo/);
  assert.deepEqual(sent, []);
});

test("below the level the book is open and the trade is not", async () => {
  const { store } = newStore(richKingdom((state) => { for (const hero of state.heroes) hero.level = 12; })), { fake, root } = newRoot();
  setMarketReader(reader({ book: async () => book({ sells: [row(1, 12, 500)] }) }));
  await openOn(STEEL, store, root);
  assert.match(fake.shown, /R1/);
  assert.match(fake.shown, /Abre no nível 20[\s\S]*12 de 20/);
  assert.doesNotMatch(fake.shown, /data-do="(offer|place)"/);
});

// ---------- minhas ofertas, histórico e avisos ----------
test("my offers count the gold kept, and cancelling asks because the fee is lost", async () => {
  const { store, sent } = newStore(richKingdom(), { left: 60 }), { fake, root } = newRoot(), day = 24 * 3_600_000;
  const offers: MyOffer[] = [{ id: 7, good: steel, side: "buy", price: 100, left: 90, count: 200, endsAt: store.now() + 29.5 * day }];
  const log: LogRow[] = [{ good: steel, side: "sell", what: "traded", price: 12, count: 200, at: store.now() - 2.4 * 3_600_000 }, { good: steel, side: "buy", what: "expired", price: 9, count: 5, at: store.now() - day }];
  setMarketReader(reader({ mine: async () => ({ ok: true, offers, log }) }));
  marketTab.render(root, store);
  await act("tab", { tab: "mine" }, store, root);
  assert.match(fake.shown, /1 de 100.*?guardado em compras: 9\.000/);
  assert.match(fake.shown, /Compra<.*?90 de 200.*?29 dias/);
  await act("withdraw", { id: "7" }, store, root);
  assert.match(dialog.asked[0], /A taxa não volta/);
  assert.deepEqual(sent, [{ path: "/withdraw", body: { id: 7 } }]);
  assert.match(byId.message.textContent, /Voltou: 6\.000 de ouro/);
  await act("tab", { tab: "log" }, store, root);
  assert.match(fake.shown, /Vendeu<.*?2\.400<.*?há 2 h/);
  assert.match(fake.shown, /Compra venceu<.*?há 1 dia/);
});

test("the mail is told once, in full when it is one and in numbers when it is many", () => {
  const one = (what: Mail["what"], count: number, gold = 0): Mail => ({ what, good: steel, count, gold }), sold = [one("sold", 200, 2400)];
  assert.equal(receiveMail(null), null);
  assert.equal(receiveMail(sold), "Mercado: vendeu 200× Aço Orc por 2.400 de ouro.");
  assert.equal(receiveMail(sold), null);
  assert.equal(receiveMail([one("bought", 40)]), "Mercado: comprou 40× Aço Orc.");
  assert.equal(receiveMail([one("expired", 60)]), "Mercado: a venda de 60× Aço Orc venceu e os itens voltaram.");
  assert.equal(receiveMail([one("sold", 1, 1000), one("sold", 2, 500), one("bought", 1), one("expired", 3)]), "Mercado: 2 vendas por 1.500 de ouro, 1 compra e 1 oferta vencida.");
});

test("the store shows the mail of the last answer only", async () => {
  const mail: Mail[] = [{ what: "sold", good: steel, count: 1, gold: 5 }], answers = [{ mail }, {}];
  const read = async (): Promise<any> => ({ ok: true, now: 0, game: {}, ...answers.shift() });
  const store = createStore({ read, act: read }, { setTimeout: () => 0, clearTimeout: () => {} });
  assert.equal(store.mail, null);
  await store.sync();
  assert.equal(store.mail, mail);
  await store.sync();
  assert.equal(store.mail, null);
});

test("another account does not see the lines of the one before", async () => {
  const { store } = newStore(), { fake, root } = newRoot();
  setMarketReader(reader({ book: async () => book({ sells: [row(1, 12, 500, { name: "Ana", mine: true })] }) }));
  await openOn(STEEL, store, root);
  resetMarket();
  marketTab.render(root, store);
  assert.match(fake.shown, /Escolha um item/);
  assert.doesNotMatch(fake.shown, /Sua/);
});

// ---------- o que a revisão achou ----------
test("a dot is a thousands mark, and a comma or a loose dot is not a price", async () => {
  const { store, sent } = newStore(), { fake, root } = newRoot();
  await openOn(STEEL, store, root);
  for (const text of ["1,5", "1.5", "1.00", "1000.5", "abc", "-5"]) {
    type("price", text, store, root);
    assert.match(mainOf(fake.shown), /disabled>Preço inválido/, text);
  }
  type("price", "1.000", store, root);
  assert.match(fake.shown, /Total<\/small> <b>1\.000<\/b>.*?Taxa<\/small> <b>10<\/b>/);
  assert.match(fake.shown, /data-key="price"[^>]* type="text"[^>]*value="1\.000"/);
  await act("place", {}, store, root);
  assert.equal(sent[0].body.price, 1000);
});

test("what is typed in a field cannot break out of it", async () => {
  const { store } = newStore(), { fake, root } = newRoot();
  await openOn(STEEL, store, root);
  type("count", '"><img src=x>', store, root);
  assert.doesNotMatch(fake.shown, /<img src=x/);
});

test("an offer that leaves while it is chosen says so, and the count goes back to one", async () => {
  let sells = [row(7, 10, 300)];
  const { store } = newStore(), { fake, root } = newRoot();
  setMarketReader(reader({ book: async () => book({ sells }) }));
  await openOn(STEEL, store, root);
  await act("offer", { id: "7" }, store, root);
  type("count", "250", store, root);
  sells = [];
  await act("again", {}, store, root);
  assert.equal(byId.message.textContent, "Essa oferta acabou de sair.");
  assert.match(fake.shown, /Criar oferta<\/h2>/);
  assert.match(fake.shown, /data-key="count"[^>]*data-live|data-live[^>]*data-key="count"/, "the field shows the value drawn, not the one typed before");
  assert.match(fake.shown, /id="count"[^>]*value="1"|<input[^>]*value="1"[^>]*id="count"/);
});

test("without the offers on screen nothing can be created", async () => {
  const { store } = newStore(), { fake, root } = newRoot();
  setMarketReader(reader({ book: async () => { throw new Error("offline"); } }));
  await openOn(STEEL, store, root);
  type("price", "5", store, root);
  assert.match(mainOf(fake.shown), /disabled>Espere as ofertas/);
});

test("'Tenho' opens the rarity the player owns, even when another has offers", async () => {
  const { store } = newStore(richKingdom((state) => { state.bag[0][3] = 1; })), { fake, root } = newRoot();
  setMarketReader(reader({ index: async () => ({ ok: true, goods: { "piece:0:0:0": 2 } }) }));
  marketTab.render(root, store);
  await settle();
  await act("shown", { id: "owned" }, store, root);
  await act("good", { good: "piece:0:0:0" }, store, root);
  assert.match(fake.shown, /data-key="tier-3"[^>]*aria-pressed="true"/);
});

test("the market's news waits for the message of the player's own action, and outlives a change of screen", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const shown = () => byId.message?.textContent ?? "";
  sayNews("vendeu");
  say("comprou", "good");
  t.mock.timers.tick(1);
  assert.equal(shown(), "comprou");
  t.mock.timers.tick(5000);
  assert.equal(shown(), "vendeu");
  say("");
  assert.equal(shown(), "vendeu");
  t.mock.timers.tick(8000);
  assert.equal(shown(), "");
  sayNews("de outra conta");
  forgetNews();
  t.mock.timers.tick(20_000);
  assert.equal(shown(), "");
});

test("a purchase that expired says the gold came back", () => {
  assert.equal(receiveMail([{ what: "expired", good: steel, count: 60, gold: 1200 }]), "Mercado: a compra de 60× Aço Orc venceu e voltaram 1.200 de ouro.");
});
