import assert from "node:assert/strict";
import { test } from "node:test";
import { alchemyGrade, resetGrade } from "../../client/src/novo/alchemy.js";
import { forgeFor, fusionFor, useSupply } from "../../client/src/novo/supply-use.js";
import { stockList } from "../../client/src/novo/bag-stock.js";
import { setNavigator, type Screen } from "../../client/src/novo/nav.js";
import { FIRST_CRAFT_RANK, ITEM_LEVELS, kindOf, PIECES, rankOf, slotAt, TIERS } from "../../shared/catalog.js";
import { FAMILIES, materialOf } from "../../shared/materials.js";
import { newGame } from "../../shared/state.js";
import { toView } from "../../shared/view.js";
import { canCraft, pieceRecipe } from "../../shared/work.js";

const view = () => toView(newGame("warrior", 0, 1));
const opened = (action: string, data: Record<string, string>): Screen[] => {
  const screens: Screen[] = [];
  setNavigator((screen) => screens.push(screen));
  useSupply(view(), action, data);
  return screens;
};

test("every forge material leads to a piece whose recipe takes it", () => {
  for (const family of FAMILIES) {
    ITEM_LEVELS.forEach((_, rank) => {
      const id = materialOf(family, rank);
      const { kind, tier } = forgeFor(view(), id);
      assert.equal(rankOf(kind), Math.max(FIRST_CRAFT_RANK, rank), id);
      assert.ok(canCraft(kind, tier), id);
      assert.ok(id in pieceRecipe(kind, tier).materials, id);
    });
  }
});

test("a material the team's hero uses leads to that hero's piece", () => {
  const { kind, tier } = forgeFor(view(), materialOf("metal", 2));
  assert.equal(PIECES[kind].cls, "warrior");
  assert.equal(tier, 0);
});

test("scales lead to the biggest stack that already asks for them", () => {
  const state = newGame("warrior", 0, 1);
  const tier = TIERS.findIndex((t) => t.fuseScales > 0);
  const [small, big] = [kindOf(slotAt("warrior", "ring")!, 0), kindOf(slotAt("warrior", "armor")!, 0)];
  state.bag[small][tier] = 1;
  state.bag[big][tier] = 3;
  assert.deepEqual(fusionFor(toView(state)), { kind: big, tier });
});

test("clicking a material opens the forge, slime and elixirs open the alchemy", () => {
  assert.deepEqual(opened("use-material", { id: "metal2" }), ["forge"]);
  assert.deepEqual(opened("use-material", { id: "scale" }), ["forge"]);
  assert.deepEqual(opened("use-material", { id: "slime" }), ["alchemy"]);
  assert.deepEqual(opened("use-material", { id: "horn" }), ["alchemy"]);
  assert.deepEqual(opened("use-elixir", { grade: "1" }), ["alchemy"]);
});

test("materials are slots like equipment, only what there is, highest level first", () => {
  const state = newGame("warrior", 0, 1);
  state.materials.cloth0 = 51;
  state.materials.metal2 = 18;
  state.materials.slime = 4;

  const html = stockList(toView(state), "materials", "x");

  assert.deepEqual([...html.matchAll(/data-id="(\w+)"/g)].map(([, id]) => id), ["metal2", "cloth0", "slime"]);
  assert.equal(html.match(/<button class="slot"/g)!.length, 3);
  assert.match(html, new RegExp(`<b class="l">${ITEM_LEVELS[2]}</b><b class="n">18</b>`));
});

test("with no material at all the tab only says where they come from", () => {
  const html = stockList(view(), "materials", "x");
  assert.match(html, /Nenhum material ainda/);
  assert.doesNotMatch(html, /data-do=/);
});

test("the grade asked for survives the reset made when the screen changes", () => {
  setNavigator(() => resetGrade());

  useSupply(view(), "use-elixir", { grade: "3" });

  assert.equal(alchemyGrade(), 3);
  resetGrade();
  assert.equal(alchemyGrade(), null);
});
