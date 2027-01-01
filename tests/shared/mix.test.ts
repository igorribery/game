import assert from "node:assert/strict";
import { test } from "node:test";
import { CLASS_IDS, ITEM_LEVELS, PIECES, rankOf, TIERS, type Tier } from "../../shared/catalog.js";
import { fuseChance, fuseCost, piecesToFuse, PITY_POINTS } from "../../shared/items.js";
import { countPicks, fillPicks, kindsAt, MAX_MIX_TIER, mix, MIX_PIECES, mixChance, mixCost, mixRank, mixStock, type Pick } from "../../shared/mix.js";
import { piecePrice } from "../../shared/prices.js";
import { RuleError, type GameState } from "../../shared/state.js";
import { newGame } from "./plain.js";

const RANK = 3;
const KINDS = kindsAt(RANK);
/** Dez peças diferentes de várias vocações. */
const TEN: Pick[] = KINDS.filter((_, i) => i % 5 === 0).slice(0, MIX_PIECES).map((kind) => ({ kind, count: 1 }));
const ready = (tier: Tier = 0, seed = 42): GameState => {
  const s = newGame("warrior", 0, seed);
  s.gold = 1e6;
  for (const kind of KINDS) s.bag[kind][tier] = 100;
  return s;
};
const refusesUnchanged = (s: GameState, fn: () => void) => {
  const before = structuredClone(s);
  assert.throws(fn, RuleError);
  assert.deepEqual(s, before);
};
const total = (s: GameState, tier: Tier): number => s.bag.reduce((sum, row) => sum + row[tier], 0);

test("ten pieces of any vocation become one random piece of the same level, one rarity up", () => {
  const s = ready();
  s.pity[RANK][0] = TIERS[0].guarantee * PITY_POINTS;
  const { kind, spent } = mix(s, 0, TEN);
  assert.ok(new Set(TEN.map((one) => PIECES[one.kind].cls)).size > 1);
  assert.equal(rankOf(kind!), RANK);
  assert.deepEqual([total(s, 0), total(s, 1), s.bag[kind!][1]], [KINDS.length * 100 - 10, 1, 1]);
  assert.deepEqual([spent, s.gold, s.pity[RANK][0]], [160, 1e6 - 160, 0]);
});

test("a failure takes the pieces and the gold, and counts for the guarantee that both fusions share", () => {
  const s = ready(2);
  let errors = 0;
  while (mix(s, 2, TEN).kind === null) {
    errors++;
    assert.equal(s.pity[RANK][2], errors * PITY_POINTS);
    assert.equal(fuseChance(s, KINDS[0], 2, 0), mixChance(s, RANK, 2));
  }
  assert.ok(errors <= TIERS[2].guarantee);
  assert.equal(total(s, 2), KINDS.length * 100 - 10 * (errors + 1));
  assert.equal(s.gold, 1e6 - 2600 * (errors + 1));
});

test("every piece of the level can come, for every vocation, and about as often", () => {
  const s = ready();
  s.gold = 1e9;
  const came = new Map<number, number>();
  for (let i = 0; i < 20_000; i++) {
    for (const { kind } of TEN) s.bag[kind][0] = 1;
    const { kind } = mix(s, 0, TEN);
    if (kind !== null) came.set(kind, (came.get(kind) ?? 0) + 1);
  }
  assert.equal(came.size, KINDS.length);
  assert.equal(new Set([...came.keys()].map((kind) => PIECES[kind].cls)).size, CLASS_IDS.length);
  const even = [...came.values()].reduce((a, b) => a + b, 0) / KINDS.length;
  for (const count of came.values()) assert.ok(Math.abs(count / even - 1) < 0.3, `${count} de ${even}`);
});

test("it stops at Legendary and refuses levels too far apart, wrong amounts, repeats and lack of gold", () => {
  const s = ready();
  for (const row of s.bag) row[3] = row[4] = row[5] = row[6] = 10;
  for (const tier of [3, 4, 5, 6, -1, 0.5, NaN] as Tier[]) refusesUnchanged(s, () => mix(s, tier, TEN));
  const below = kindsAt(RANK - 1)[0], far = kindsAt(RANK + 2)[0];
  s.bag[below][0] = s.bag[far][0] = 50;
  refusesUnchanged(s, () => mix(s, 0, [{ kind: below, count: 5 }, { kind: far, count: 5 }]));
  refusesUnchanged(s, () => mix(s, 0, TEN.slice(1)));
  refusesUnchanged(s, () => mix(s, 0, [{ kind: KINDS[0], count: 11 }]));
  refusesUnchanged(s, () => mix(s, 0, [{ kind: KINDS[0], count: 5 }, { kind: KINDS[0], count: 5 }]));
  refusesUnchanged(s, () => mix(s, 1, TEN)); // não há Incomuns
  for (const count of [-5, 0, 0.5, NaN, "1"] as number[]) refusesUnchanged(s, () => mix(s, 0, [{ kind: KINDS[0], count }, { kind: KINDS[1], count: 9 }]));
  for (const picks of [null, undefined, "x", [null], {}] as any[]) refusesUnchanged(s, () => mix(s, 0, picks));
  for (const kind of [-1, 9999, 1.5, "length", undefined] as any[]) refusesUnchanged(s, () => mix(s, 0, [{ kind, count: 10 }]));
  s.gold = 159;
  refusesUnchanged(s, () => mix(s, 0, TEN));
});

test("refined pieces are never counted or used", () => {
  const s = newGame("warrior", 0, 1);
  s.gold = 1e6;
  s.refined = Array.from({ length: 20 }, () => ({ kind: KINDS[0], tier: 0 as Tier, plus: 1 }));
  assert.equal(mixStock(s.bag, RANK, 0), 0);
  refusesUnchanged(s, () => mix(s, 0, [{ kind: KINDS[0], count: 10 }]));
});

test("filling takes the repeated pieces first, keeps what was chosen and never more than there is", () => {
  const s = newGame("warrior", 0, 1);
  const [a, b, c, d] = KINDS;
  s.bag[a][0] = 1; s.bag[b][0] = 7; s.bag[c][0] = 5; s.bag[d][0] = 1;
  const counts = (picks: Pick[]) => Object.fromEntries(picks.map(({ kind, count }) => [kind, count]));
  assert.deepEqual(counts(fillPicks(s.bag, RANK, 0)), { [b]: 6, [c]: 4 });
  const kept = fillPicks(s.bag, RANK, 0, [{ kind: a, count: 1 }]);
  assert.deepEqual([counts(kept)[a], countPicks(kept)], [1, MIX_PIECES]);
  s.bag[b][0] = 2;
  assert.equal(countPicks(fillPicks(s.bag, RANK, 0)), 9);
});

/** Uma peça por nível: `[faixa, quantidade]`. */
const from = (...levels: [number, number][]): Pick[] => levels.map(([rank, count]) => ({ kind: kindsAt(rank)[0], count }));

test("neighbour levels give the average level, always rounded down", () => {
  assert.equal(mixRank(from([1, 3], [2, 4], [3, 3])), 2);
  assert.equal(mixRank(from([1, 5], [3, 5])), 2);
  assert.equal(mixRank(from([2, 5], [3, 5])), 2);
  assert.equal(mixRank(from([2, 1], [3, 9])), 2);
  assert.equal(mixRank(from([1, 9], [3, 1])), 1);
  const s = newGame("warrior", 0, 7);
  s.gold = 1e6;
  const picks = from([1, 5], [3, 5]);
  for (const { kind, count } of picks) s.bag[kind][0] = count;
  s.pity[2][0] = TIERS[0].guarantee * PITY_POINTS;
  const { kind, spent } = mix(s, 0, picks);
  assert.deepEqual([rankOf(kind!), spent, s.pity[2][0], total(s, 0)], [2, mixCost(2, 0), 0, 0]);
});

test("filling uses the chosen level first, and its neighbours in pairs so the result stays there", () => {
  const s = newGame("warrior", 0, 1);
  const [below, own, above] = [1, 2, 3].map((rank) => kindsAt(rank)[0]);
  const fill = (...stock: number[]) => {
    [below, own, above].forEach((kind, i) => { s.bag[kind][0] = stock[i]; });
    const picks = fillPicks(s.bag, 2, 0);
    return [...[below, own, above].map((kind) => picks.find((one) => one.kind === kind)?.count ?? 0), mixRank(picks)];
  };
  assert.deepEqual(fill(50, 50, 50), [0, 10, 0, 2]);
  assert.deepEqual(fill(50, 6, 50), [2, 6, 2, 2]);
  assert.deepEqual(fill(50, 7, 50), [1, 7, 2, 2]);
  assert.deepEqual(fill(50, 6, 0), [4, 6, 0, 1], "sem a de cima, cai um nível, e a tela avisa");
  assert.deepEqual(fill(0, 6, 50), [0, 6, 4, 2]);
  assert.deepEqual(fillPicks(s.bag, 0, 0), [], "fora dos vizinhos não conta");
});

test("it costs twice the pieces of the normal fusion and never pays back at the shop", () => {
  for (let rank = 0; rank < ITEM_LEVELS.length; rank++) for (let tier = 0 as Tier; tier <= MAX_MIX_TIER; tier++) {
    const kind = kindsAt(rank)[0];
    assert.equal(kindsAt(rank).length, 54);
    assert.ok(MIX_PIECES >= 2 * piecesToFuse(kind));
    assert.equal(mixCost(rank, tier), fuseCost(kind, tier));
    assert.ok(piecePrice(kind, (tier + 1) as Tier) < MIX_PIECES * piecePrice(kind, tier) + mixCost(rank, tier));
  }
});
