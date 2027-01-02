// O mercado de ponta a ponta: duas ou mais contas, o banco de verdade e um relógio de mentira.
import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { giveGood, ownedGood, readGood, type BookResponse, type MineResponse } from "../../shared/market.js";
import { startTraining, type GameState } from "../../shared/state.js";
import { registerUser, startTestServer, type TestServer } from "./helpers.js";

const DAY = 24 * 3_600_000, METAL = "material:metal1", PIECE = "piece:3:3:0";
let server: TestServer;
let time = 1_000_000;
before(async () => {
  server = await startTestServer();
  (await import("../../server/src/services/gameService.js")).setClock(() => time);
});
after(() => server.close());
beforeEach(async () => {
  const { getDb } = await import("../../server/src/db/database.js");
  for (const table of ["market_offers", "market_mail", "market_log", "games"]) getDb().exec(`DELETE FROM ${table}`);
});

let requests = 0;
/** Uma conta com um herói no nível 20, treinando: o ouro e os itens só mudam pelo mercado. */
async function player(name: string, gold = 10_000, goods: Record<string, number> = {}, level = 20) {
  const { getDb } = await import("../../server/src/db/database.js");
  const { token, userId } = await registerUser(server.url);
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const call = async (path: string, body?: object) => {
    const res = await fetch(`${server.url}/api${path}`, { headers, ...(body && { method: "POST", body: JSON.stringify({ requestId: `request-${++requests}`, ...body }) }) });
    return { status: res.status, ...(await res.json()) } as any;
  };
  await call("/game/start", { look: "king", name });
  const state = JSON.parse((getDb().prepare("SELECT state_json FROM games WHERE user_id = ?").get(userId) as any).state_json) as GameState;
  state.gold = gold;
  state.heroes[0].level = level;
  startTraining(state, time);
  for (const [id, count] of Object.entries(goods)) giveGood(state, readGood(id)!, count);
  getDb().prepare("UPDATE games SET state_json = ? WHERE user_id = ?").run(JSON.stringify(state), userId);
  return {
    call,
    offer: (side: "sell" | "buy", price: number, count: number, more: object = {}) => call("/game/offer", { good: METAL, side, price, count, ...more }),
    accept: (id: number, count: number, more: object = {}) => call("/game/accept", { id, count, ...more }),
    book: (good = METAL): Promise<BookResponse> => call(`/market/book?good=${encodeURIComponent(good)}`),
    mine: (): Promise<MineResponse> => call("/market/mine"),
    /** Ouro e unidades do item, depois de receber o correio. */
    async has(good = METAL) { const { game } = await call("/game"); return [game.gold, ownedGood(game, readGood(good)!)]; },
  };
}

test("a sale keeps the goods, charges 1%, and is bought in parts for no fee", async () => {
  const ana = await player("Ana", 100, { [METAL]: 150 }), bia = await player("Bia", 1000);
  const placed = await ana.offer("sell", 12, 100);
  assert.deepEqual(placed.result, { traded: 0, gold: 0, left: 100, fee: 12 });
  assert.deepEqual(await ana.has(), [88, 50]);
  const [row] = (await bia.book()).sells;
  assert.deepEqual({ ...row, id: 0 }, { id: 0, name: "Ana", price: 12, left: 100, mine: false });
  assert.equal((await ana.book()).sells[0].mine, true);
  assert.deepEqual((await bia.accept(row.id, 40)).result, { count: 40, gold: 480 });
  assert.deepEqual(await bia.has(), [520, 40]);
  const mail = await ana.call("/game");
  assert.deepEqual(mail.mail, [{ what: "sold", good: METAL, count: 40, gold: 480 }]);
  assert.equal(mail.game.gold, 568);
  assert.equal("mail" in (await ana.call("/game")), false, "it is delivered once");
  const book = await bia.book();
  assert.deepEqual([book.sells[0].left, book.average, book.last], [60, 12, 12]);
  assert.deepEqual((await ana.mine()).log.map(({ side, what, count }) => [side, what, count]), [["sell", "traded", 40]]);
  assert.deepEqual((await bia.mine()).log.map(({ side, what, count }) => [side, what, count]), [["buy", "traded", 40]]);
});

test("a purchase keeps the gold, and who sells into it is paid at once", async () => {
  const ana = await player("Ana", 1000), bia = await player("Bia", 0, { [METAL]: 30 });
  await ana.offer("buy", 10, 50);
  assert.deepEqual(await ana.has(), [495, 0]);
  const [row] = (await bia.book()).buys;
  await bia.accept(row.id, 30);
  assert.deepEqual(await bia.has(), [300, 0]);
  assert.deepEqual(await ana.has(), [495, 30]);
  assert.match((await bia.accept(row.id, 1)).error, /não tem/);
});

test("a new offer closes with the best ones, oldest first, at their price", async () => {
  const sellers = [await player("Cara", 100, { [METAL]: 20 }), await player("Velha", 100, { [METAL]: 20 }), await player("Nova", 100, { [METAL]: 20 }), await player("Fora", 100, { [METAL]: 20 })];
  for (const [i, price] of [14, 12, 12, 16].entries()) await sellers[i].offer("sell", price, 20);
  const bia = await player("Bia", 10_000);
  const { result } = await bia.offer("buy", 15, 70);
  assert.deepEqual(result, { traded: 60, gold: 20 * 12 * 2 + 20 * 14, left: 10, fee: 11 });
  assert.deepEqual(await bia.has(), [10_000 - 760 - 11 - 150, 60]);
  const book = await bia.book();
  assert.deepEqual([book.sells.map(({ price }) => price), book.buys.map(({ price, left }) => [price, left])], [[16], [[15, 10]]]);
  const first = await player("Primeira", 10_000), dora = await player("Dora", 100, { [METAL]: 8 });
  await first.offer("buy", 15, 5);
  await dora.offer("sell", 9, 8);
  assert.deepEqual(await dora.has(), [100 - 1 + 8 * 15, 0], "a sale closes at what the buyer offered");
  assert.deepEqual((await first.has())[1], 0, "the older purchase came first");
});

test("taking an offer that is gone, too small or one's own is refused and changes nothing", async () => {
  const ana = await player("Ana", 100, { [METAL]: 10 }), bia = await player("Bia", 1000), caio = await player("Caio", 1000);
  await ana.offer("sell", 10, 10);
  const { id } = (await bia.book()).sells[0];
  assert.match((await ana.accept(id, 1)).error, /é sua/);
  assert.match((await bia.accept(id, 11)).error, /Só restam 10/);
  const answers = await Promise.all([bia.accept(id, 10), caio.accept(id, 10)]);
  assert.deepEqual(answers.map(({ status }) => status).sort(), [200, 400]);
  assert.match(answers.find(({ status }) => status === 400).error, /acabou de sair/);
  assert.deepEqual([(await bia.has())[1] + (await caio.has())[1], (await bia.has())[0] + (await caio.has())[0]], [10, 1900]);
  assert.match((await ana.offer("buy", 5, 1)).error ?? "", /^$/);
  await bia.offer("sell", 20, 3);
  assert.match((await bia.offer("buy", 20, 1)).error, /outra sua/);
  assert.match((await caio.call("/game/withdraw", { id: (await bia.mine()).offers[0].id })).error, /acabou de sair/);
});

test("cancelling and expiring give back what is left, but not the fee", async () => {
  const ana = await player("Ana", 1000, { [METAL]: 10 });
  await ana.offer("sell", 100, 10);
  await ana.offer("buy", 10, 20);
  assert.deepEqual(await ana.has(), [1000 - 10 - 202, 0]);
  const buy = (await ana.mine()).offers.find(({ side }) => side === "buy")!;
  assert.deepEqual((await ana.call("/game/withdraw", { id: buy.id })).result, { left: 20 });
  await ana.offer("buy", 10, 20);
  time += 30 * DAY;
  assert.equal((await ana.book()).sells.length, 0, "an expired offer leaves the book before anyone collects it");
  const { game, mail } = await ana.call("/game");
  assert.deepEqual([game.gold, ownedGood(game, readGood(METAL)!)], [1000 - 10 - 2 - 2, 10]);
  assert.deepEqual(mail.map((one: any) => [one.what, one.count, one.gold]), [["expired", 10, 0], ["expired", 20, 200]]);
  assert.deepEqual((await ana.mine()).log.map(({ what }) => what).sort(), ["expired", "expired"], "the log forgets after 30 days");
});

test("the same request never charges or delivers twice", async () => {
  const ana = await player("Ana", 1000, { [METAL]: 10 }), bia = await player("Bia", 1000);
  for (let i = 0; i < 2; i++) await ana.offer("sell", 10, 5, { requestId: "same-request-1" });
  assert.deepEqual(await ana.has(), [999, 5]);
  const { id } = (await bia.book()).sells[0];
  for (let i = 0; i < 2; i++) await bia.accept(id, 2, { requestId: "same-request-2" });
  assert.deepEqual(await bia.has(), [980, 2]);
});

test("who may trade, and what", async () => {
  const novice = await player("Novata", 1000, { [METAL]: 10 }, 19), ana = await player("Ana", 1000, { [METAL]: 10, [PIECE]: 1 });
  await ana.offer("sell", 10, 5);
  const { id } = (await novice.book()).sells[0];
  for (const answer of [await novice.offer("sell", 10, 1), await novice.accept(id, 1)]) assert.match(answer.error, /nível 20/);
  for (const good of ["wand:attack", "essence", "gold", "key:rats", null]) assert.equal((await ana.offer("sell", 1, 1, { good })).status, 400, String(good));
  for (const [price, count] of [[0, 1], [1.5, 1], [-1, 1], [1, 0], [1, 1e6], [2e9, 1], ["5", 1]] as any) assert.equal((await ana.offer("sell", price, count)).status, 400, `${price} ${count}`);
  assert.equal((await ana.offer("gift" as any, 1, 1)).status, 400);
  assert.match((await ana.offer("sell", 10, 6)).error, /não tem/);
  assert.match((await ana.offer("buy", 1000, 1)).error, /ouro/, "the fee counts");
  assert.equal((await ana.offer("sell", 500, 1, { good: PIECE })).status, 409);
  assert.equal((await ana.offer("sell", 500, 1, { good: PIECE, confirm: true })).status, 200);
  assert.equal((await fetch(`${server.url}/api/market`)).status, 401);
  assert.equal((await ana.call("/market/book?good=wand")).status, 400);
});

test("the list counts the offers, an anonymous one hides the name, nothing private leaks, and 100 is the limit", async () => {
  const ana = await player("Ana", 1e6, { [METAL]: 500 }), bia = await player("Bia");
  for (let i = 0; i < 100; i++) assert.equal((await ana.offer("sell", 10 + i, 1, { anonymous: i === 0 })).status, 200);
  assert.match((await ana.offer("sell", 500, 1)).error, /Limite de 100/);
  const answers = [await bia.call("/market"), await bia.book(), await bia.mine()];
  assert.deepEqual(answers[0].goods, { [METAL]: 100 });
  assert.deepEqual(answers[1].sells.slice(0, 2).map(({ name }: any) => name), [null, "Ana"]);
  assert.doesNotMatch(JSON.stringify(answers), /@|user|tester/);
});

test("in any sequence nothing is created: goods stay the same and gold only falls by the fees", async () => {
  const goods = { [METAL]: 200, [PIECE]: 5, "piece:3:1:4": 3, "elixir:2": 50, "potion:attack_fogo_0": 20 }, ids = Object.keys(goods);
  const players = [await player("Ana", 5000, goods), await player("Bia", 5000, goods), await player("Caio", 5000, goods)];
  let seed = 7, fees = 0;
  const pick = (max: number): number => { seed = (seed * 1103515245 + 12345) % 2 ** 31; return Math.floor((seed / 2 ** 31) * max); };
  for (let turn = 0; turn < 250; turn++) {
    const who = players[pick(3)], good = ids[pick(ids.length)], action = pick(5);
    if (action < 3) {
      const { result } = await who.offer(pick(2) ? "sell" : "buy", 1 + pick(40), 1 + pick(12), { good, confirm: true });
      fees += result?.fee ?? 0;
    } else if (action === 3) {
      const { sells, buys } = await who.book(good), rows = [...sells, ...buys];
      if (rows.length) await who.accept(rows[pick(rows.length)].id, 1 + pick(6), { confirm: true });
    } else {
      const { offers } = await who.mine();
      if (offers.length) await who.call("/game/withdraw", { id: offers[pick(offers.length)].id });
    }
    if (turn === 180) time += 31 * DAY;
  }
  for (const who of players) for (const { id } of (await who.mine()).offers) await who.call("/game/withdraw", { id });
  for (const id of ids) {
    let total = 0;
    for (const who of players) total += (await who.has(id))[1];
    assert.equal(total, goods[id as keyof typeof goods] * 3, id);
  }
  let gold = 0;
  for (const who of players) gold += (await who.has())[0];
  assert.ok(fees > 50);
  assert.equal(gold, 15_000 - fees);
});
