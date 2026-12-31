import { test } from "node:test";
import { around, checkPace } from "./pace.js";

// O jogo é para 3 heróis: sozinho não tem meta de ritmo. Sozinho recebe metade desde o começo, e fica bem atrás do trio, que passa do nível 50 no dia 8.
test("a lone mage falls far behind a trio", async () => {
  await checkPace(25.2, "mage", { level8: [1.4 / 24, 2.5 / 24], level50: [12, Infinity], level100: [25, Infinity] });
});
