import { shares, fightStats } from "../../client/src/novo/format.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import { duration, short, whole } from "../../client/src/novo/format.js";

test("big numbers become short", () => {
  const cases: [number, string][] = [[0, "0"], [7.9, "7"], [999, "999"], [1900, "1,9 mil"], [12_345, "12,3 mil"], [999_999, "999 mil"], [2_200_000, "2,2 mi"], [3e9, "3 bi"], [4.56e12, "4,5 tri"], [1e15, "1.000 tri"]];
  for (const [value, text] of cases) assert.equal(short(value), text);
});

test("whole numbers never round up", () => {
  assert.equal(whole(2_345_678.9), "2.345.678");
  assert.equal(whole(12_345_678), "12,3 mi");
});

test("durations are easy to read", () => {
  const cases: [number, string][] = [[43_200, "12 h"], [5400, "1 h 30 min"], [300, "5 min"], [59, "59 s"], [3_659, "1 h"]];
  for (const [value, text] of cases) assert.equal(duration(value), text);
});

test("the corner of the fight counts damage and kills per minute, and warns when the air takes damage", () => {
  assert.deepEqual(fightStats(10, 33.4, false), ["Dano/min 600", "33 abates/min"]);
  assert.deepEqual(fightStats(10, 33.4, true), ["Dano/min 600", "33 abates/min", "−20% sem elixir"]);
  assert.deepEqual(fightStats(10, null, false), ["Dano/min 600"], "contra um boss não há abates por minuto");
});

test("the shares of a team always add up to 100", () => {
  assert.deepEqual(shares([110_705, 108_180, 54_208]), [40, 40, 20]);
  assert.deepEqual([shares([1, 1, 1]), shares([0, 0]), shares([5]), shares([])], [[34, 33, 33], [0, 0], [100], []]);
  for (let a = 0; a < 40; a++) for (let b = 1; b < 40; b++) assert.equal(shares([a, b, 17]).reduce((sum, part) => sum + part, 0), 100);
});
