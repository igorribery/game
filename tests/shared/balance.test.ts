import assert from "node:assert/strict";
import { test } from "node:test";
import { damage, earlyXp, life, maxFloor, mob, skillCost, wave, xpShare, xpToNext, type Fighter } from "../../shared/balance.js";
import { CLASS_IDS, HUNTS, KINDS, TIERS, type ClassId } from "../../shared/catalog.js";

const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-6 * Math.max(1, expected), `${actual} != ${expected}`);
const fighter = (cls: ClassId, level = 50, skill = 60, gear = 2): Fighter => ({ cls, level, skill, weapon: gear, armor: gear });

test("hero and monster formulas match the design", () => {
  near(damage(fighter("warrior")), 571.2);
  near(life(fighter("mage")), 1692);
  near(mob(1).hp, 143);
  near(mob(1).atk, 4.8);
  near(mob(1).xp, 1.05);
  near(mob(2).hp, 151.58);
  near(mob(2).gold, 1.04);
});

test("experience and skill curves match the design", () => {
  assert.equal(xpToNext(1), 100);
  assert.equal(xpToNext(10), 3700);
  near(skillCost(10), 50);
  near(skillCost(12), 60.5);
  assert.equal(earlyXp(1), 5);
  assert.equal(earlyXp(10), 1);
  assert.equal(earlyXp(80), 1);
});

test("experience is shared with a 20% bonus per extra hero", () => {
  near(xpShare(1), 1);
  near(xpShare(2), 0.6);
  near(xpShare(3), 1.4 / 3);
});

test("catalog has the approved tiers, items and hunts", () => {
  assert.deepEqual(TIERS.map((t) => t.name), ["Comum", "Incomum", "Raro", "Lendário", "Mítico", "Divino", "Celestial"]);
  near(TIERS.reduce((sum, t) => sum + t.drop, 0), 100);
  assert.equal(TIERS[6].drop, 0);
  assert.equal(KINDS.length, 6);
  assert.deepEqual(HUNTS.map((h) => h.record), [1, 10, 20, 35, 50, 65, 80]);
});

test("every class wins floor 1 at level 1", () => {
  for (const cls of CLASS_IDS) assert.ok(maxFloor([fighter(cls, 1, 10, 1)]) >= 1, cls);
});

test("losing takes the time until the front hero falls plus the rest", () => {
  const team = [fighter("mage")];
  const lost = wave(team, maxFloor(team) + 20);
  assert.equal(lost.win, false);
  assert.ok(lost.seconds > 3 && Number.isFinite(lost.seconds));
});

test("luck changes how fast the group kills", () => {
  const team = [fighter("warrior")];
  assert.ok(wave(team, 20, 1.05).seconds < wave(team, 20, 0.95).seconds);
});

// Regras aprovadas na prévia: 1 herói é viável, 3 é melhor, e nenhuma formação domina.
const phases = { early: [10, 15, 1], middle: [50, 60, 2], strong: [120, 90, 4.5], late: [300, 120, 11] };
const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

function bestXp(team: Fighter[]): number {
  let best = 0;
  for (let floor = 1; floor <= maxFloor(team); floor++) {
    best = Math.max(best, (mob(floor).xp * 3 * xpShare(team.length)) / wave(team, floor).seconds);
  }
  return best;
}

for (const [phase, [level, skill, gear]] of Object.entries(phases)) {
  test(`solo, duo and trio stay balanced (${phase})`, () => {
    const squads = [...Array(16).keys()].map((mask) => CLASS_IDS.filter((_, i) => (mask >> i) & 1)).filter((s) => s.length >= 1 && s.length <= 3);
    const rows = squads.map((s) => s.map((cls) => fighter(cls, level, skill, gear))).map((team) => ({ size: team.length, xp: bestXp(team), max: maxFloor(team) }));
    const xp = (size: number) => rows.filter((r) => r.size === size).map((r) => r.xp);
    const floors = (size: number) => rows.filter((r) => r.size === size).map((r) => r.max);
    const trio = average(xp(3));
    const solo = average(xp(1)) / trio;
    const duo = average(xp(2)) / trio;
    assert.ok(solo >= 0.68 && solo <= 0.82, `solo ${solo}`);
    assert.ok(Math.min(...xp(1)) / trio >= 0.6, "weakest solo");
    assert.ok(duo > solo && duo < 1, `duo ${duo}`);
    assert.ok(Math.max(...floors(1)) < Math.min(...floors(3)), "every trio climbs higher than every solo");
    assert.ok(Math.max(...xp(3)) / Math.min(...xp(3)) < 1.3, "no trio dominates");
  });
}
