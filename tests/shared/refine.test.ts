import assert from "node:assert/strict";
import { test } from "node:test";
import { kindOf, slotsOf } from "../../shared/catalog.js";
import { equip, equipBest, fuse, melt, ownedOf, sell, unequip } from "../../shared/items.js";
import { MAX_PLUS, plusAfterFail, refine, refineChance, refineCost, refineStored, SAFE_PLUS } from "../../shared/refine.js";
import { RuleError, toFighter, type GameState } from "../../shared/state.js";
import { withOldWork } from "./old-saves.js";
import { newGame } from "./plain.js";
import { upgrade } from "../../shared/upgrade.js";

const [SWORD_SLOT] = slotsOf("warrior");
const SWORD = kindOf(SWORD_SLOT, 0);
const rich = (plus = 0): GameState => {
  const s = newGame("warrior", 0, 42);
  s.gold = 1e12;
  s.essence = 1e12;
  if (plus) s.heroes[0].gear[SWORD_SLOT] = { kind: SWORD, tier: 2, plus };
  else s.heroes[0].gear[SWORD_SLOT] = { kind: SWORD, tier: 2 };
  return s;
};
const refusesUnchanged = (s: GameState, fn: () => void) => {
  const before = structuredClone(s);
  assert.throws(fn, RuleError);
  assert.deepEqual(s, before);
};

test("each refine costs double the last, and essence only after the safe level", () => {
  const costs = Array.from({ length: MAX_PLUS }, (_, plus) => refineCost({ kind: SWORD, tier: 2, plus }));
  assert.deepEqual(costs.map(({ gold }) => gold), [150, 300, 600, 1200, 2400, 4800, 9600]);
  assert.deepEqual(costs.map(({ essence }) => essence), [0, 0, 0, 0, 40, 80, 120]);
  assert.equal(refineCost({ kind: kindOf(SWORD_SLOT, 3), tier: 2 }).gold, 600, "o nível do item também encarece");
});

test("a refine takes the price and adds one percent of attack, life and stats per level", () => {
  const s = rich();
  const before = toFighter(s.heroes[0]);
  assert.deepEqual(refine(s, "warrior", SWORD_SLOT), { success: true, plus: 1 });
  assert.equal(s.gold, 1e12 - 150);
  const only = rich();
  only.heroes[0].gear = { [SWORD_SLOT]: { kind: SWORD, tier: 2 } };
  const plain = toFighter(only.heroes[0]).attack;
  only.heroes[0].gear = { [SWORD_SLOT]: { kind: SWORD, tier: 2, plus: MAX_PLUS } };
  assert.ok(Math.abs(toFighter(only.heroes[0]).attack / plain - 1.07) < 1e-9);
  assert.ok(toFighter(s.heroes[0]).attack > before.attack && toFighter(s.heroes[0]).stats!.pierce! > before.stats!.pierce!);
});

test("a failure never loses the piece and never goes below the safe level", () => {
  assert.deepEqual([0, 3, 4, 5, 6].map(plusAfterFail), [0, 3, 4, 4, 5]);
  for (let plus = 0; plus < MAX_PLUS; plus++) {
    let wins = 0;
    const s = rich();
    for (let i = 0; i < 4000; i++) {
      s.heroes[0].gear[SWORD_SLOT] = { kind: SWORD, tier: 2, plus };
      const { success, plus: after } = refine(s, "warrior", SWORD_SLOT);
      assert.equal(after, success ? plus + 1 : plusAfterFail(plus));
      assert.ok(plus < SAFE_PLUS || after >= SAFE_PLUS);
      if (success) wins++;
    }
    assert.ok(Math.abs(wins / 40 - refineChance({ kind: SWORD, tier: 2, plus })) < 3, `+${plus}: ${wins / 40}%`);
  }
});

test("refining refuses an empty place, the maximum and a missing price, changing nothing", () => {
  const full = rich(MAX_PLUS);
  refusesUnchanged(full, () => refine(full, "warrior", SWORD_SLOT));
  const poor = rich(4);
  poor.gold = 2399;
  refusesUnchanged(poor, () => refine(poor, "warrior", SWORD_SLOT));
  const dry = rich(4);
  dry.essence = 39;
  refusesUnchanged(dry, () => refine(dry, "warrior", SWORD_SLOT));
  const bare = rich();
  bare.heroes[0].gear = {};
  for (const slot of [SWORD_SLOT, slotsOf("mage")[0], -1, "gear" as never]) refusesUnchanged(bare, () => refine(bare, "warrior", slot));
});

test("a refined piece is stored apart, keeps its level and is not spent by the fusion", () => {
  const s = rich(5);
  s.bag[SWORD][2] = 3;
  unequip(s, "warrior", SWORD_SLOT);
  assert.deepEqual([s.bag[SWORD][2], s.refined], [3, [{ kind: SWORD, tier: 2, plus: 5 }]]);
  fuse(s, SWORD, 2, 0, true);
  assert.deepEqual([s.bag[SWORD][2], s.refined.length], [0, 1]);
  for (const plus of [4, -1, "5" as never]) refusesUnchanged(s, () => equip(s, "warrior", SWORD, 2, plus));
  s.bag[SWORD][3] = 0;
  equip(s, "warrior", SWORD, 2, 5);
  assert.deepEqual([s.heroes[0].gear[SWORD_SLOT], s.refined], [{ kind: SWORD, tier: 2, plus: 5 }, []]);
});

test("equipping the best prefers the refined one among equals, and it can be sold or melted", () => {
  const s = rich();
  s.refined = [{ kind: SWORD, tier: 2, plus: 1 }, { kind: SWORD, tier: 2, plus: 3 }, { kind: SWORD, tier: 2, plus: 1 }];
  equipBest(s);
  assert.equal(s.heroes[0].gear[SWORD_SLOT]!.plus, 3);
  assert.equal(ownedOf(s, { kind: SWORD, tier: 2, plus: 1 }), 2);
  sell(s, SWORD, 2, 1, 1);
  assert.equal(melt(s, SWORD, 2, 1, 1), 1);
  assert.deepEqual([s.refined, s.bag[SWORD][2]], [[], 1]);
});

test("pieces above the hero's level go back to the inventory, keeping the refine", () => {
  const s = rich();
  const high = kindOf(SWORD_SLOT, 3);
  s.heroes[0].gear[SWORD_SLOT] = { kind: high, tier: 2, plus: 4 };
  const next = upgrade({ ...withOldWork(s), version: 16 });
  assert.deepEqual([next.heroes[0].gear[SWORD_SLOT], next.refined], [undefined, [{ kind: high, tier: 2, plus: 4 }]]);
  s.heroes[0].gear[SWORD_SLOT] = { kind: high, tier: 2 };
  assert.equal(upgrade({ ...withOldWork(s), version: 16 }).bag[high][2], s.bag[high][2] + 1);
  s.heroes[0].level = 40;
  assert.deepEqual(upgrade({ ...withOldWork(s), version: 16 }).heroes[0].gear[SWORD_SLOT], { kind: high, tier: 2 });
});

test("a game saved before the refine starts with none", () => {
  const { refined: _none, ...saved } = newGame("warrior", 0, 1);
  assert.deepEqual(upgrade({ ...withOldWork(saved as GameState), version: 15 }).refined, []);
});

test("a stored piece is refined one at a time, even above the hero's level, and leaves the pile", () => {
  const s = rich();
  const high = kindOf(SWORD_SLOT, 5), worn = structuredClone(s.heroes[0].gear);
  s.bag[high][2] = 3;
  assert.deepEqual(refineStored(s, { kind: high, tier: 2 }), { success: true, plus: 1 });
  assert.deepEqual([s.bag[high][2], s.refined, s.heroes[0].gear], [2, [{ kind: high, tier: 2, plus: 1 }], worn]);
  assert.equal(s.gold, 1e12 - refineCost({ kind: high, tier: 2 }).gold);
  s.refined = [{ kind: high, tier: 2, plus: 6 }, { kind: high, tier: 2, plus: 6 }];
  const { plus } = refineStored(s, { kind: high, tier: 2, plus: 6 });
  assert.ok(plus === 7 || plus === 5);
  assert.deepEqual(s.refined.map((one) => one.plus).sort(), [6, plus].sort());
});

test("refining a stored piece refuses what is not there, the maximum and a missing price, changing nothing", () => {
  const s = rich();
  s.bag[SWORD][2] = 1;
  s.refined = [{ kind: SWORD, tier: 2, plus: MAX_PLUS }];
  const missing = [{ tier: 3 }, { plus: 2 }, { plus: MAX_PLUS }, { plus: -1 }, { plus: "1" as never }, { kind: 9999 }, { kind: undefined as never }, { tier: 1.5 as never }];
  for (const change of missing) refusesUnchanged(s, () => refineStored(s, { kind: SWORD, tier: 2, ...change }));
  s.gold = 149;
  refusesUnchanged(s, () => refineStored(s, { kind: SWORD, tier: 2 }));
});
