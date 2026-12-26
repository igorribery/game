import assert from "node:assert/strict";
import { test } from "node:test";
import { registerUser, startTestServer } from "./helpers.js";

test("health answers and old page still loads", async () => {
  const s = await startTestServer();
  const health = await fetch(`${s.url}/api/health`);
  assert.equal(health.status, 200);
  assert.equal((await health.json()).db, "up");
  assert.match(await (await fetch(`${s.url}/`)).text(), /<html/i);
  await s.close();
});

test("a registered user gets a working token", async () => {
  const s = await startTestServer();
  const { token, userId } = await registerUser(s.url);
  const me = await fetch(`${s.url}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
  assert.equal((await me.json()).user.id, userId);
  await s.close();
});
