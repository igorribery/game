import assert from "node:assert/strict";
import { test } from "node:test";
import { fighters, newGame, nextRandom, nextUnlock, RuleError, setHunt, setTeam, unlockHero } from "../../shared/state.js";

const NOW = 1_000_000;
const start = () => newGame("warrior", NOW, 42);
const refuses = (fn: () => void) => assert.throws(fn, RuleError);

test("a new game starts with one common-geared hero on floor 1", () => {
  const s = start();
  assert.equal(s.heroes.length, 1);
  assert.deepEqual(s.heroes[0], { cls: "warrior", level: 1, xp: 0, skill: 10, skillPoints: 0, gear: { 0: 0, 3: 0, 4: 0, 5: 0 } });
  assert.deepEqual(s.team, ["warrior"]);
  assert.deepEqual(s.hunt, { id: "rats", floor: 1, home: 1, locked: false, wins: 0, need: 5 });
  assert.equal(s.record, 1);
  assert.equal(s.bag.flat().reduce((a, b) => a + b, 0), 0);
  assert.deepEqual(fighters(s), [{ cls: "warrior", level: 1, skill: 10, weapon: 1, armor: 1 }]);
});

test("the next hero arrives at level 8 with the lowest skill of the group", () => {
  const s = start();
  s.heroes[0].level = 7;
  s.heroes[0].skill = 31;
  refuses(() => unlockHero(s, "mage"));
  s.heroes[0].level = 8;
  assert.equal(nextUnlock(s), 8);
  unlockHero(s, "mage");
  assert.equal(s.heroes[1].level, 8);
  assert.equal(s.heroes[1].skill, 31);
  assert.deepEqual(s.heroes[1].gear, { 2: 0, 4: 0, 5: 0 });
  assert.deepEqual(s.team, ["warrior"]);
  assert.equal(nextUnlock(s), 20);
  refuses(() => unlockHero(s, "mage"));
  refuses(() => unlockHero(s, "druid"));
});

test("after the fourth hero there is nothing left to unlock", () => {
  const s = start();
  s.heroes[0].level = 35;
  for (const cls of ["mage", "druid", "paladin"] as const) unlockHero(s, cls);
  assert.deepEqual(s.heroes.map((h) => h.level), [35, 8, 20, 35]);
  assert.equal(nextUnlock(s), null);
});

test("the team has one to three different unlocked heroes", () => {
  const s = start();
  s.heroes[0].level = 35;
  for (const cls of ["mage", "druid", "paladin"] as const) unlockHero(s, cls);
  refuses(() => setTeam(s, [], NOW));
  refuses(() => setTeam(s, ["mage", "mage"], NOW));
  refuses(() => setTeam(s, ["warrior", "mage", "druid", "paladin"], NOW));
  refuses(() => setTeam(start(), ["mage"], NOW));
  setTeam(s, ["mage", "warrior", "druid"], NOW + 5);
  assert.deepEqual(s.team, ["warrior", "druid", "mage"]);
});

test("a hunt needs its record and an existing floor", () => {
  const s = start();
  s.record = 12;
  for (const floor of [0, -1, 1.5, 13, NaN]) refuses(() => setHunt(s, "rats", floor, false, NOW));
  refuses(() => setHunt(s, "rotworms", 1, false, NOW));
  refuses(() => setHunt(s, "nowhere" as never, 1, false, NOW));
  setHunt(s, "bugs", 12, true, NOW);
  assert.deepEqual(s.hunt, { id: "bugs", floor: 12, home: 12, locked: true, wins: 0, need: 5 });
});

test("changing the team or hunt restarts the wave", () => {
  for (const change of [
    (s: ReturnType<typeof start>) => setTeam(s, ["warrior"], NOW + 7000),
    (s: ReturnType<typeof start>) => setHunt(s, "rats", 1, false, NOW + 7000),
  ]) {
    const s = start();
    s.hunt.wins = 3;
    s.hunt.need = 10;
    change(s);
    assert.equal(s.clock, NOW + 7000);
    assert.equal(s.hunt.wins, 0);
    assert.equal(s.hunt.need, 5);
  }
});

test("random numbers repeat for the same seed and spread evenly", () => {
  const a = start(), b = start();
  const values = Array.from({ length: 10_000 }, () => nextRandom(a));
  assert.deepEqual(values.slice(0, 5), Array.from({ length: 5 }, () => nextRandom(b)));
  assert.ok(values.every((v) => v >= 0 && v < 1));
  const mean = values.reduce((x, y) => x + y, 0) / values.length;
  assert.ok(mean > 0.49 && mean < 0.51);
});
