import { test } from "node:test";
import { around, checkPace } from "./pace.js";

// O jogo é para 3 heróis: sozinho dá para jogar, mas mais devagar que o trio.
test("a lone mage progresses, slower than a trio", async () => {
  await checkPace(46, "mage", { level8: around(1 / 24), level20: [0.8, 1.5], level50: [8.75, 13], level100: [31, 45], firstRare: [2 / 24, 1.5], firstLegendary: [0.5, 6] });
});
