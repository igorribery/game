import assert from "node:assert/strict";
import { test } from "node:test";
import { PIECES, rankOf, TIERS, type Tier } from "../../shared/catalog.js";
import { fuseCost, piecesToFuse, sell } from "../../shared/items.js";
import { MATERIAL_IDS, type MaterialId } from "../../shared/materials.js";
import { lootValue, materialPrice, piecePrice, sellMaterial } from "../../shared/prices.js";
import { emptyItems, RuleError } from "../../shared/state.js";
import { canCraft, pieceRecipe } from "../../shared/work.js";
import { newGame } from "./plain.js";

const ALL = PIECES.flatMap((_, kind) => TIERS.map((_, tier) => ({ kind, tier: tier as Tier })));

test("everything a dungeon drops has a whole price, higher on rarer and higher-level pieces", () => {
  for (const id of MATERIAL_IDS) assert.ok(Number.isInteger(materialPrice(id)) && materialPrice(id) > 0, id);
  for (const { kind, tier } of ALL) {
    const price = piecePrice(kind, tier);
    assert.ok(Number.isInteger(price) && price > 0);
    if (tier) assert.ok(price > piecePrice(kind, (tier - 1) as Tier));
    if (rankOf(kind)) assert.ok(price >= piecePrice(kind - 1, tier), `${kind}:${tier}`);
  }
});

test("making or fusing a piece only to sell it always loses gold", () => {
  for (const { kind, tier } of ALL) {
    if (canCraft(kind, tier)) assert.ok(piecePrice(kind, tier) < pieceRecipe(kind, tier).gold / 2, `criar ${kind}:${tier}`);
    if (!TIERS[tier].fuse) continue;
    const spent = piecesToFuse(kind) * piecePrice(kind, tier) + fuseCost(kind, tier);
    assert.ok(piecePrice(kind, (tier + 1) as Tier) < spent, `fundir ${kind}:${tier}, mesmo sem falhar`);
  }
});

test("selling pays the exact price and refusing changes nothing", () => {
  const s = newGame("warrior", 0, 1);
  const kind = PIECES.findIndex(({ level }) => level === 100);
  s.bag[kind][2] = 3;
  s.materials.horn = 10;
  const start = s.gold;
  assert.equal(sell(s, kind, 2, 2), 2 * piecePrice(kind, 2));
  assert.equal(sellMaterial(s, "horn", 4), 20);
  assert.deepEqual([s.gold - start, s.bag[kind][2], s.materials.horn], [2 * piecePrice(kind, 2) + 20, 1, 6]);
  const before = structuredClone(s);
  for (const [id, count] of [["horn", 7], ["horn", 0], ["horn", 1.5], ["horn", "2"], ["toString", 1], [undefined, 1]] as [MaterialId, number][]) {
    assert.throws(() => sellMaterial(s, id, count), RuleError);
  }
  assert.deepEqual(s, before);
});

test("the loot of a hunt is worth what the shop would pay for it", () => {
  const items = emptyItems();
  items[0][0] = 3;
  items[5][2] = 1;
  assert.equal(lootValue({ items, materials: { metal0: 10, scale: 2 } }), 3 * piecePrice(0, 0) + piecePrice(5, 2) + 10 + 20);
  assert.equal(lootValue({ items: emptyItems(), materials: {} }), 0);
});
