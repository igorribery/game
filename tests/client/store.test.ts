import assert from "node:assert/strict";
import { test } from "node:test";
import { createStore, type GameApi } from "../../client/src/novo/store.js";

const settle = () => new Promise((resolve) => setImmediate(resolve));
const failure = (status: number, message = "erro") => Object.assign(new Error(message), { status });

/** API e relógio falsos: cada pedido espera o teste responder. */
function setup() {
  const calls: { path: string; body?: any; reply(value?: object): Promise<void>; fail(status: number, message?: string): Promise<void> }[] = [];
  const request = (path: string, body?: object) =>
    new Promise<any>((resolve, reject) => {
      calls.push({
        path, body,
        reply: async (value = {}) => { resolve({ ok: true, now: 0, game: { gold: calls.length }, ...value }); await settle(); },
        fail: async (status, message) => { reject(failure(status, message)); await settle(); },
      });
    });
  const api: GameApi = { read: () => request("read"), act: request };
  let timer: { fn: () => void; ms: number } | null = null;
  const store = createStore(api, {
    setTimeout: (fn, ms) => (timer = { fn, ms }),
    clearTimeout: (id) => { if (timer === id) timer = null; },
  });
  return {
    store, calls,
    last: () => calls[calls.length - 1],
    wait: () => timer?.ms,
    async ring() { const { fn } = timer!; timer = null; fn(); await settle(); },
  };
}

async function ready() {
  const t = setup();
  void t.store.sync();
  await t.last().reply();
  return t;
}

test("syncs every 15 seconds, one request at a time", async () => {
  const t = setup();
  assert.equal(t.store.status, "loading");
  void t.store.sync();
  void t.store.sync();
  assert.equal(t.calls.length, 1);
  await t.last().reply();
  assert.equal(t.store.status, "ready");
  assert.equal(t.store.view!.gold, 1);
  assert.equal(t.wait(), 15_000);
  await t.ring();
  assert.equal(t.calls.length, 2);
});

test("a lost connection retries in 2, 4, 8, 16 and then 30 seconds", async () => {
  const t = await ready();
  await t.ring();
  for (const seconds of [2, 4, 8, 16, 30, 30]) {
    await t.last().fail(0);
    assert.equal(t.store.status, "offline");
    assert.equal(t.wait(), seconds * 1000);
    await t.ring();
  }
  assert.ok(t.store.view, "keeps showing the last known game");
  await t.last().reply();
  assert.equal(t.store.status, "ready");
  assert.equal(t.wait(), 15_000);
});

test("an action lost on the way is sent again with the same id", async () => {
  const t = await ready();
  const action = t.store.act("/sell", { count: 1 });
  await settle();
  const first = t.last();
  assert.match(first.body.requestId, /^.{8,64}$/);
  await first.fail(0);
  await t.ring();
  assert.equal(t.last().path, "/sell");
  assert.deepEqual(t.last().body, first.body);
  await t.last().reply({ result: 120 });
  assert.equal(await action, 120);
  await t.ring();
  assert.equal(t.last().path, "read");
});

test("a refused action is not repeated", async () => {
  const t = await ready();
  const action = t.store.act("/sell", { count: 9 });
  const refused = assert.rejects(action, /tantas/);
  await settle();
  await t.last().fail(400, "Você não tem tantas peças assim.");
  await refused;
  assert.equal(t.store.status, "ready");
  await t.ring();
  assert.equal(t.last().path, "read");
});

test("two different actions have different ids", async () => {
  const t = await ready();
  for (let i = 0; i < 2; i++) {
    void t.store.act("/sell", {});
    await settle();
    await t.last().reply();
  }
  assert.notEqual(t.calls[1].body.requestId, t.calls[2].body.requestId);
});

test("new actions are refused while offline or while another one runs", async () => {
  const t = await ready();
  const first = t.store.act("/sell", {});
  await assert.rejects(t.store.act("/sell", {}), /Aguarde/);
  await settle();
  await t.last().reply();
  await first;
  await t.ring();
  await t.last().fail(0);
  await assert.rejects(t.store.act("/sell", {}), /Sem conexão/);
  assert.equal(t.calls.filter((c) => c.path === "/sell").length, 1);
});

test("an action waits for the sync in progress", async () => {
  const t = await ready();
  await t.ring();
  const action = t.store.act("/sell", {});
  assert.equal(t.calls.length, 2);
  await t.last().reply();
  assert.equal(t.last().path, "/sell");
  await t.last().reply({ result: 7 });
  assert.equal(await action, 7);
});

test("an expired login asks to sign in and then brings the game back", async () => {
  const t = await ready();
  const action = t.store.act("/sell", {});
  const refused = assert.rejects(action);
  await settle();
  await t.last().fail(401);
  await refused;
  assert.equal(t.store.status, "signedOut");
  assert.equal(t.store.view, null);
  assert.equal(t.wait(), undefined);
  void t.store.sync();
  assert.equal(t.last().path, "read");
  await t.last().reply();
  assert.equal(t.store.status, "ready");
});

test("an answer that arrives after signing out is ignored", async () => {
  const t = await ready();
  await t.ring();
  const old = t.last();
  t.store.signOut();
  await old.reply();
  assert.equal(t.store.status, "signedOut");
  assert.equal(t.store.view, null);
});

test("what happened since the last answer is told once", async () => {
  const t = await ready();
  await t.ring();
  await t.last().reply({ report: { kills: 3 } });
  assert.deepEqual(t.store.report, { kills: 3 });
  await t.ring();
  await t.last().fail(0);
  assert.equal(t.store.report, null);
});

test("subscribers hear every change until they leave", async () => {
  const t = setup();
  let heard = 0;
  const leave = t.store.subscribe(() => heard++);
  void t.store.sync();
  await t.last().reply();
  assert.equal(heard, 1);
  leave();
  await t.ring();
  await t.last().reply();
  assert.equal(heard, 1);
});
