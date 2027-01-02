import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { registerUser, startTestServer, type TestServer } from "./helpers.js";

let server: TestServer;
before(async () => { server = await startTestServer(); });
after(() => server.close());

async function player(name: string) {
  const { token, userId } = await registerUser(server.url);
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const started = await fetch(`${server.url}/api/game/start`, { method: "POST", headers, body: JSON.stringify({ requestId: `start-${userId}-request`, look: "queen", name }) });
  assert.equal(started.status, 200);
  return { userId, ranking: async (query: string) => { const res = await fetch(`${server.url}/api/ranking?${query}`, { headers }); return { status: res.status, text: await res.text() }; } };
}

test("the ranking needs a login and a known board", async () => {
  assert.equal((await fetch(`${server.url}/api/ranking?board=level`)).status, 401);
  const { ranking } = await player("Curiosa");
  for (const query of ["", "board=gold", "board=level&cls=king", "board=toString", "board=level&board=fire"]) assert.equal((await ranking(query)).status, 400, query);
});

test("everyone is there, only the asker is marked, nothing private leaks, and a broken save stays out", async () => {
  const { getDb } = await import("../../server/src/db/database.js");
  const { forgetBoards } = await import("../../server/src/services/rankingService.js");
  const ana = await player("Ana"), bia = await player("Bia"), broken = await player("Quebrada");
  getDb().prepare("UPDATE games SET state_json = '{}' WHERE user_id = ?").run(broken.userId);
  forgetBoards();
  const silent = console.error;
  console.error = () => {};
  const { status, text } = await ana.ranking("board=level&cls=mage");
  console.error = silent;
  assert.equal(status, 200);
  const { rows, best } = JSON.parse(text);
  assert.deepEqual(rows.filter((row: any) => row.mine).map((row: any) => row.name), ["Ana"]);
  assert.ok(rows.some((row: any) => row.name === "Bia"));
  assert.equal(rows.some((row: any) => row.name === "Quebrada"), false);
  assert.equal(best.name, "Ana");
  assert.doesNotMatch(text, /@|userId|tester/);
  assert.equal(JSON.parse((await bia.ranking("board=forge")).text).best.name, "Bia");
});
