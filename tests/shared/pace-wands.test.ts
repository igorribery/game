import { test } from "node:test";
import { checkPace } from "./pace.js";

// A varinha compensa: sem ela, o trio chega ao nível 100 perto do dia 24,7, e no dia 25 está no andar 86.
test("a trio that buys wands climbs faster than one that does not", async () => {
  await checkPace(25.2, undefined, { level50: [5, 7.8], level100: [17, 22.4], floor25: [91, 98] }, true);
});
