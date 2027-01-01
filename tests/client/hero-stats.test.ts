import assert from "node:assert/strict";
import { test } from "node:test";
import { statSheet } from "../../client/src/novo/hero-stats.js";
import { damage, life } from "../../shared/balance.js";
import { newGame, toFighter } from "../../shared/state.js";
import { whole } from "../../client/src/novo/format.js";

const hero = (cls: "warrior" | "priest" = "warrior") => newGame(cls, 0, 1).heroes[0];
const rowOf = (html: string, name: string): string => html.match(new RegExp(`<span>${name}</span><b>(.*?)</b>`))?.[1] ?? "";

test("the sheet shows the hero's totals, not only the bonus of the pieces", () => {
  const who = hero();

  const html = statSheet(who);

  assert.equal(rowOf(html, "Vida"), whole(life(toFighter(who))));
  assert.equal(rowOf(html, "Dano por segundo"), whole(damage(toFighter(who))));
  for (const name of ["Dano por golpe", "Golpes por segundo", "Dano base das peças", "Parte dos golpes", "Parte das habilidades", "Velocidade", "Proteção física"]) assert.ok(rowOf(html, name), name);
});

test("the critical rows count what every hero has without pieces", () => {
  const html = statSheet({ ...hero(), gear: {} });

  assert.match(rowOf(html, "Chance de crítico"), /^5%/);
  assert.match(rowOf(html, "Dano do crítico"), /^150%/);
});

test("the defence against each of the six elements is listed, even at zero", () => {
  const html = statSheet(hero());

  for (const name of ["fogo", "gelo", "raio", "terra", "luz", "trevas"]) assert.ok(rowOf(html, `Proteção contra ${name}`), name);
  assert.doesNotMatch(html, /−/);
});

test("the healing bonus appears only for who heals, and nobody heals without an ability", () => {
  assert.equal(rowOf(statSheet(hero()), "Cura"), "");
  assert.ok(rowOf(statSheet(hero("priest")), "Cura"));
  assert.equal(rowOf(statSheet(hero("priest")), "Cura por segundo"), "");
});
