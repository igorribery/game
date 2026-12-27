import assert from "node:assert/strict";
import { test } from "node:test";
import { registerUser, startTestServer } from "./helpers.js";

test("health answers and both pages load", async (t) => {
  const s = await startTestServer();
  t.after(() => s.close());
  const health = await fetch(`${s.url}/api/health`);
  assert.equal(health.status, 200);
  assert.equal((await health.json()).db, "up");
  const page = await fetch(`${s.url}/`);
  assert.match(page.headers.get("content-type")!, /html/);
  assert.match(await page.text(), /dist\/novo\.js/);
  assert.match(await (await fetch(`${s.url}/antigo`)).text(), /dist\/main\.js/);
});

test("the old /novo address leads to the home page", async (t) => {
  const s = await startTestServer();
  t.after(() => s.close());
  const answer = await fetch(`${s.url}/novo`, { redirect: "manual" });
  assert.equal(answer.status, 302);
  assert.equal(answer.headers.get("location"), "/");
});

test("a registered user gets a working token", async (t) => {
  const s = await startTestServer();
  t.after(() => s.close());
  const { token, userId } = await registerUser(s.url);
  const me = await fetch(`${s.url}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
  assert.equal((await me.json()).user.id, userId);
});
