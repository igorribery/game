import { test } from "node:test";
import { checkPace } from "./pace.js";

// A varinha compensa: sem ela, o trio chega ao nível 100 perto do dia 27. O elixir mais barato deixa mais ouro para varinhas, e o nível 50 veio do dia 5 para o 4,9.
test("a trio that buys wands climbs faster than one that does not", async () => {
  await checkPace(33, undefined, { level50: [4.5, 8.1], level100: [19, 30.5], floor25: [80, 98] }, true);
});
