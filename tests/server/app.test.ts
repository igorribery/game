import assert from "node:assert/strict";
import { test } from "node:test";
import { registerUser, startTestServer } from "./helpers.js";

test("health answers and both pages load", async (t) => {
  const s = await startTestServer();
  t.after(() => s.close());
  const health = await fetch(`${s.url}/api/health`);
  assert.equal(health.status, 200);
  assert.equal((await health.json()).db, "up");
  assert.match(await (await fetch(`${s.url}/`)).text(), /<html/i);
  const page = await fetch(`${s.url}/novo`);
  assert.match(page.headers.get("content-type")!, /html/);
  assert.match(await page.text(), /dist\/novo\.js/);
});

test("a registered user gets a working token", async (t) => {
  const s = await startTestServer();
  t.after(() => s.close());
  const { token, userId } = await registerUser(s.url);
  const me = await fetch(`${s.url}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
  assert.equal((await me.json()).user.id, userId);
});
