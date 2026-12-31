import { test } from "node:test";
import { around, checkPace } from "./pace.js";

// O desenho mira 25 dias no nível 100. A defesa elemental mais fraca deixou a subida mais lenta, e o Igor aceitou; as receitas novas devolveram quase todo o tempo.
// A maestria na masmorra (70% do treino) adiantou o nível 20 para 17,5 h: o Igor aceitou baixar o mínimo.
// Com o elixir a um terço do preço, quem nunca compra varinha guarda até um dia e pouco de ouro (28 h no dia 3, 25 h no 25; com a forja e a alquimia 3x mais demoradas de upar, 37 h no dia 7). Quem compra guarda 2 h e 19 h.
test("a trio progresses at the pace of the design", async () => {
  await checkPace(33, undefined, { level8: [0.5 / 24, 1.25 / 24], level20: [0.7, 1.25], level50: around(7), level100: [18.75, 32.5], firstRare: [0.5 / 24, 1.5], firstLegendary: [0.25, 5], hoard3: [0, 32], hoard7: [0, 24], hoard25: [0, 30] });
});
