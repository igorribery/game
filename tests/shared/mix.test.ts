import assert from "node:assert/strict";
import { test } from "node:test";
import { CLASS_IDS, ITEM_LEVELS, PIECES, rankOf, TIERS, type Tier } from "../../shared/catalog.js";
import { boostCost, fuse, fuseChance, fuseCost, maxBoost, piecesToFuse, PITY_POINTS } from "../../shared/items.js";
import { countPicks, fillPicks, kindsAt, mix, mixStock, sampleOf, type Pick } from "../../shared/mix.js";
import { piecePrice } from "../../shared/prices.js";
import { RuleError, type GameState } from "../../shared/state.js";
import { newGame } from "./plain.js";

const RANK = 3;
const KINDS = kindsAt(RANK);
const FUSIBLE = [0, 1, 2, 3, 4, 5] as Tier[];
/** Cinco peças diferentes de várias vocações. */
const FIVE: Pick[] = KINDS.filter((_, i) => i % 10 === 0).slice(0, 5).map((kind) => ({ kind, count: 1 }));
const ready = (tier: Tier = 0, seed = 42): GameState => {
  const s = newGame("warrior", 0, seed);
  s.gold = s.essence = s.materials.scale = 1e9;
  for (const kind of KINDS) s.bag[kind][tier] = 100;
  return s;
};
const refusesUnchanged = (s: GameState, fn: () => void) => {
  const before = structuredClone(s);
  assert.throws(fn, RuleError);
  assert.deepEqual(s, before);
};
const total = (s: GameState, tier: Tier): number => s.bag.reduce((sum, row) => sum + row[tier], 0);

test("pieces of any vocation become one random piece of the same level, one rarity up", () => {
  const s = ready();
  s.pity[RANK][0] = TIERS[0].guarantee * PITY_POINTS;
  const { made, failed, spent } = mix(s, 0, FIVE, 0, false);
  assert.ok(new Set(FIVE.map((one) => PIECES[one.kind].cls)).size > 1);
  assert.deepEqual([made.length, failed, rankOf(made[0])], [1, 0, RANK]);
  assert.deepEqual([total(s, 0), total(s, 1), s.bag[made[0]][1]], [KINDS.length * 100 - 5, 1, 1]);
  assert.deepEqual([spent, s.gold, s.pity[RANK][0]], [160, 1e9 - 160, 0]);
});

test("every level, rarity and essence step asks and pays exactly what the fusion of equal pieces does", () => {
  for (let rank = 0; rank < ITEM_LEVELS.length; rank++) for (const tier of FUSIBLE) for (let boost = 0; boost <= maxBoost(tier); boost++) {
    const kind = sampleOf(rank), needed = piecesToFuse(kind);
    const [same, random] = [0, 1].map(() => {
      const s = newGame("warrior", 0, 1000 * rank + 10 * tier + boost);
      s.gold = s.essence = s.materials.scale = 1e9;
      s.bag[kind][tier] = needed;
      return s;
    });
    const a = fuse(same, kind, tier, boost, false), b = mix(random, tier, [{ kind, count: needed }], boost, false);
    assert.deepEqual([b.made.length, b.failed, b.spent], [a.made, a.failed, a.spent]);
    assert.deepEqual([random.gold, random.essence, random.materials, random.pity, total(random, tier)], [same.gold, same.essence, same.materials, same.pity, 0]);
  }
});

test("a failure takes everything, and counts for the guarantee that both fusions share", () => {
  const s = ready(4);
  let errors = 0;
  while (!mix(s, 4, FIVE, 1, false).made.length) {
    errors++;
    assert.equal(s.pity[RANK][4], errors * PITY_POINTS);
  }
  assert.ok(errors <= TIERS[4].guarantee);
  assert.equal(total(s, 4), KINDS.length * 100 - 5 * (errors + 1));
  assert.equal(s.gold, 1e9 - fuseCost(KINDS[0], 4) * (errors + 1));
  assert.equal(s.materials.scale, 1e9 - TIERS[4].fuseScales * (errors + 1));
  assert.equal(s.essence, 1e9 - boostCost(4, 1) * (errors + 1));
});

test("every piece of the level can come, for every vocation, and about as often", () => {
  const s = ready();
  const came = new Map<number, number>();
  for (let i = 0; i < 20_000; i++) {
    for (const { kind } of FIVE) s.bag[kind][0] = 1;
    for (const kind of mix(s, 0, FIVE, 0, false).made) came.set(kind, (came.get(kind) ?? 0) + 1);
  }
  assert.equal(came.size, KINDS.length);
  assert.equal(new Set([...came.keys()].map((kind) => PIECES[kind].cls)).size, CLASS_IDS.length);
  const even = [...came.values()].reduce((a, b) => a + b, 0) / KINDS.length;
  for (const count of came.values()) assert.ok(Math.abs(count / even - 1) < 0.3, `${count} de ${even}`);
});

test("it refuses Celestial, mixed levels, wrong amounts, repeats and lack of gold, scales or essence", () => {
  const s = ready();
  for (const row of s.bag) row[3] = row[6] = 10;
  for (const tier of [6, -1, 0.5, NaN, undefined] as Tier[]) refusesUnchanged(s, () => mix(s, tier, FIVE, 0, false));
  const below = kindsAt(RANK - 1)[0];
  s.bag[below][0] = 50;
  refusesUnchanged(s, () => mix(s, 0, [{ kind: below, count: 2 }, { kind: KINDS[0], count: 3 }], 0, false));
  refusesUnchanged(s, () => mix(s, 0, FIVE.slice(1), 0, false));
  refusesUnchanged(s, () => mix(s, 0, [{ kind: KINDS[0], count: 6 }], 0, false));
  refusesUnchanged(s, () => mix(s, 0, [{ kind: KINDS[0], count: 2 }, { kind: KINDS[0], count: 3 }], 0, false));
  refusesUnchanged(s, () => mix(s, 1, FIVE, 0, false)); // não há Incomuns
  for (const count of [-5, 0, 0.5, NaN, "1"] as number[]) refusesUnchanged(s, () => mix(s, 0, [{ kind: KINDS[0], count }, { kind: KINDS[1], count: 4 }], 0, false));
  for (const picks of [null, undefined, "x", [], [null], {}] as any[]) refusesUnchanged(s, () => mix(s, 0, picks, 0, false));
  for (const kind of [-1, 9999, 1.5, "length", undefined] as any[]) refusesUnchanged(s, () => mix(s, 0, [{ kind, count: 5 }], 0, false));
  for (const boost of [-1, 9, 0.5, undefined] as number[]) refusesUnchanged(s, () => mix(s, 0, FIVE, boost, false));
  s.materials.scale = TIERS[3].fuseScales - 1;
  refusesUnchanged(s, () => mix(s, 3, FIVE, 0, false));
  s.essence = boostCost(0, 1) - 1;
  refusesUnchanged(s, () => mix(s, 0, FIVE, 1, false));
  s.gold = 159;
  refusesUnchanged(s, () => mix(s, 0, FIVE, 0, false));
});

test("fusing all starts with the chosen pieces and goes on while the level has enough, never touching other levels", () => {
  const s = newGame("warrior", 0, 3);
  s.gold = 1e9;
  const [a, b, c] = KINDS, other = kindsAt(RANK + 1)[0];
  s.bag[a][0] = 7; s.bag[b][0] = 4; s.bag[c][0] = 3; s.bag[other][0] = 50;
  const { made, failed, spent } = mix(s, 0, [{ kind: a, count: 5 }], 0, true);
  assert.deepEqual([made.length + failed, spent, mixStock(s.bag, RANK, 0), s.bag[other][0], mixStock(s.bag, RANK, 1)], [2, 320, 4, 50, made.length]);
  const poor = ready();
  poor.gold = 160 * 3 + 1;
  const few = mix(poor, 0, FIVE, 0, true);
  assert.deepEqual([few.made.length + few.failed, poor.gold], [3, 1]);
});

test("refined pieces are never counted or used", () => {
  const s = newGame("warrior", 0, 1);
  s.gold = 1e6;
  s.refined = Array.from({ length: 20 }, () => ({ kind: KINDS[0], tier: 0 as Tier, plus: 1 }));
  assert.equal(mixStock(s.bag, RANK, 0), 0);
  refusesUnchanged(s, () => mix(s, 0, [{ kind: KINDS[0], count: 5 }], 0, false));
});

test("filling takes the repeated pieces first, keeps what was chosen and never more than there is", () => {
  const s = newGame("warrior", 0, 1);
  const [a, b, c, d] = KINDS;
  s.bag[a][0] = 1; s.bag[b][0] = 4; s.bag[c][0] = 3; s.bag[d][0] = 1;
  const counts = (picks: Pick[]) => Object.fromEntries(picks.map(({ kind, count }) => [kind, count]));
  assert.deepEqual(counts(fillPicks(s.bag, RANK, 0)), { [b]: 3, [c]: 2 });
  const kept = fillPicks(s.bag, RANK, 0, [{ kind: a, count: 1 }]);
  assert.deepEqual([counts(kept)[a], countPicks(kept)], [1, 5]);
  s.bag[b][0] = s.bag[c][0] = 1;
  assert.equal(countPicks(fillPicks(s.bag, RANK, 0)), 4);
});

test("on average no fusion pays back at the shop", () => {
  for (let rank = 0; rank < ITEM_LEVELS.length; rank++) for (const tier of FUSIBLE) {
    const kind = sampleOf(rank), chance = fuseChance(newGame("warrior", 0, 1), kind, tier, 0) / 100;
    assert.equal(kindsAt(rank).length, 54);
    assert.ok(chance * piecePrice(kind, (tier + 1) as Tier) < piecesToFuse(kind) * piecePrice(kind, tier) + fuseCost(kind, tier), `${rank} ${tier}`);
  }
});
