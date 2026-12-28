import assert from "node:assert/strict";
import { test } from "node:test";
import type { Screen } from "../../client/src/novo/nav.js";
import { PLACES } from "../../client/src/novo/places.js";
import { pathOf, screenAt } from "../../client/src/novo/routes.js";

const SCREENS = ["village", "battle", ...Object.keys(PLACES)] as Screen[];

test("cada tela tem um endereço só dela, que abre a mesma tela", () => {
  assert.equal(new Set(SCREENS.map(pathOf)).size, SCREENS.length);
  for (const screen of SCREENS) assert.equal(screenAt(pathOf(screen)), screen);
});

test("barra no fim não muda a tela, e endereço desconhecido abre a vila", () => {
  assert.equal(screenAt("/masmorras/"), "gate");
  assert.equal(screenAt("/nao-existe"), "village");
  assert.equal(screenAt("/inventario"), "inventory");
});
