import { test } from "node:test";
import { checkPace } from "./pace.js";

// A varinha compensa: sem ela, o trio chega ao nível 100 perto do dia 31.
test("a trio that buys wands climbs faster than one that does not", async () => {
  await checkPace(33, undefined, { level50: [5, 8.1], level100: [19, 30.5], floor25: [80, 98] }, true);
});
