// Regras do mercado que não dependem do banco.
import assert from "node:assert/strict";
import { test } from "node:test";
import { PIECES, TIERS } from "../../shared/catalog.js";
import { canTrade, feeOf, giveGood, goodId, isValuable, MARKET_LEVEL, ownedGood, readGood, shopPrice, takeGood, type Good } from "../../shared/market.js";
import { newKingdom, RuleError } from "../../shared/state.js";

const GOODS: Good[] = [
  { type: "piece", kind: 3, tier: 2, plus: 0 }, { type: "piece", kind: 3, tier: 2, plus: 5 }, { type: "material", material: "metal1" },
  { type: "elixir", grade: 2 }, { type: "potion", potion: "attack_fogo_1" },
];

test("the fee is 1% of the offer, rounded up, and never free", () => {
  assert.deepEqual([feeOf(12, 100), feeOf(1, 1), feeOf(101, 1), feeOf(1_000_000_000, 100_000)], [12, 1, 2, 1_000_000_000_000]);
});

test("a good survives the trip to its id, and only the exact id is read", () => {
  for (const good of GOODS) assert.deepEqual(readGood(goodId(good)), good);
  const bad = ["", "gold", "essence", "wand:attack", "key:rats", "piece:01:0:0", "piece:1:0", "piece:1:0:0:0", `piece:${PIECES.length}:0:0`, `piece:0:${TIERS.length}:0`, "piece:0:0:8", "piece:-1:0:0", "piece:1.5:0:0",
    "material:toString", "material:metal9", "elixir:0", "elixir:999", "elixir:", "potion:toString", "potion:", "constructor:1", null, 5, {}, ["material:metal1"]];
  for (const id of bad) assert.equal(readGood(id), null, String(id));
});

test("each good leaves and enters the right stock", () => {
  const state = newKingdom(0, 1);
  for (const good of GOODS) {
    giveGood(state, good, 5);
    takeGood(state, good, 2);
    assert.equal(ownedGood(state, good), 3, goodId(good));
    assert.throws(() => takeGood(state, good, 4), RuleError);
    assert.equal(ownedGood(state, good), 3);
  }
  assert.equal(state.refined.length, 3);
});

test("legendary, refined and the boss heart are valuable, and the shop price is only for what it buys", () => {
  assert.deepEqual(GOODS.map(isValuable), [false, true, false, false, false]);
  assert.ok(isValuable({ type: "piece", kind: 0, tier: 3, plus: 0 }) && isValuable({ type: "material", material: "heart" }));
  assert.deepEqual(GOODS.map((good) => shopPrice(good) !== null), [true, true, true, false, false]);
});

test("the market opens with one hero at the level", () => {
  const state = newKingdom(0, 1);
  assert.equal(canTrade(state), false);
  state.heroes[6].level = MARKET_LEVEL;
  assert.equal(canTrade(state), true);
});
