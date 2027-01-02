import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { around, checkPace } from "./pace.js";

// Os três dividem a mesma fila de contas: enquanto houver conta para jogar, nenhum núcleo fica parado.
describe("pace", { concurrency: true }, () => {
  let withWands: ReturnType<typeof checkPace>, without: ReturnType<typeof checkPace>;

  // `wandShare` é a parte do treino feita com varinha: sem medir isso, um jogador que nunca compra passaria aqui.
  test("a trio that wants wands trains with them most of the time", async () => {
    await (withWands = checkPace(33, undefined, { wandShare: [0.7, 1], level50: [4.5, 8.1], level100: [19, 30.5], floor25: [80, 98] }, true));
  });

  // O desenho mira 25 dias no nível 100. A defesa elemental mais fraca deixou a subida mais lenta, e o Igor aceitou; as receitas novas devolveram quase todo o tempo.
  // A maestria na masmorra (70% do treino) adiantou o nível 20 para 17,5 h: o Igor aceitou baixar o mínimo.
  // Com o elixir a um terço do preço, quem nunca compra varinha guarda até um dia e pouco de ouro (28 h no dia 3, 25 h no 25; com a forja e a alquimia 3x mais demoradas de upar, 37 h no dia 7).
  // No dia 25 a média de 44 contas é 30,7 h, e a mediana das 11 daqui varia mais ou menos 1,5 h: o limite de 30 reprovava por sorteio.
  test("a trio progresses at the pace of the design", async () => {
    await (without = checkPace(33, undefined, { level8: [0.5 / 24, 1.25 / 24], level20: [0.7, 1.25], level50: around(7), level100: [18.75, 32.5], firstRare: [0.5 / 24, 1.5], firstLegendary: [0.25, 5], hoard3: [0, 32], hoard7: [0, 24], hoard25: [0, 34] }));
  });

  // A varinha compensa: o trio chega ao nível 100 perto do dia 25 com ela, e do 27 sem ela.
  test("a trio that buys wands reaches level 100 at least a day before one that does not", async () => {
    const [fast, slow] = await Promise.all([withWands, without]);
    assert.ok(fast.level100 <= slow.level100 - 1, `${fast.level100} com varinha, ${slow.level100} sem`);
  });

  // O jogo é para 3 heróis: sozinho não tem meta de ritmo. Sozinho recebe metade desde o começo, e fica bem atrás do trio, que passa do nível 50 no dia 8.
  test("a lone mage falls far behind a trio", async () => {
    await checkPace(25.2, "mage", { level8: [1.4 / 24, 2.5 / 24], level50: [12, Infinity], level100: [25, Infinity] });
  });
});
