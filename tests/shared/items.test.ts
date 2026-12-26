import assert from "node:assert/strict";
import { test } from "node:test";
import { ARMOR, HELMET, STAFF, SWORD } from "../../shared/catalog.js";
import { equip, equipBest, fuse, fuseChance, melt, sell } from "../../shared/items.js";
import { newGame, RuleError, unlockHero, type GameState } from "../../shared/state.js";

const start = () => newGame("warrior", 0, 42);
const refusesUnchanged = (s: GameState, fn: () => void) => {
  const before = structuredClone(s);
  assert.throws(fn, RuleError);
  assert.deepEqual(s, before);
};

test("selling and melting pay the design values", () => {
  const s = start();
  s.bag[SWORD][2] = 3;
  assert.equal(sell(s, SWORD, 2, 1), 1500);
  assert.equal(melt(s, SWORD, 2, 2), 36);
  assert.equal(s.gold, 1500);
  assert.equal(s.essence, 36);
  assert.equal(s.bag[SWORD][2], 0);
});

test("selling and melting refuse impossible amounts", () => {
  const s = start();
  s.bag[SWORD][0] = 2;
  for (const action of [sell, melt]) {
    for (const count of [0, -1, 1.5, NaN, Infinity, 3, "1" as never]) refusesUnchanged(s, () => action(s, SWORD, 0, count));
    refusesUnchanged(s, () => action(s, 9 as never, 0, 1));
    refusesUnchanged(s, () => action(s, SWORD, 7 as never, 1));
  }
});

test("equipping swaps with the bag and respects the class", () => {
  const s = start();
  s.bag[SWORD][3] = 1;
  s.bag[STAFF][3] = 1;
  equip(s, "warrior", SWORD, 3);
  assert.equal(s.heroes[0].gear[SWORD], 3);
  assert.equal(s.bag[SWORD][3], 0);
  assert.equal(s.bag[SWORD][0], 1);
  refusesUnchanged(s, () => equip(s, "warrior", STAFF, 3));
  refusesUnchanged(s, () => equip(s, "warrior", SWORD, 5));
  refusesUnchanged(s, () => equip(s, "mage", STAFF, 3));
});

test("equipping the best never downgrades and serves the team in front order", () => {
  const s = start();
  s.heroes[0].level = 8;
  unlockHero(s, "mage");
  s.team = ["mage"];
  s.heroes[0].gear[ARMOR] = 4;
  s.bag[HELMET][2] = 1;
  s.bag[ARMOR][3] = 2;
  equipBest(s);
  assert.equal(s.heroes[1].gear[HELMET], 2);
  assert.equal(s.heroes[1].gear[ARMOR], 3);
  assert.equal(s.heroes[0].gear[HELMET], 0);
  assert.equal(s.heroes[0].gear[ARMOR], 4);
  assert.equal(s.bag[ARMOR][3], 1);
});

test("three commons always become one uncommon for 100 gold", () => {
  const s = start();
  s.bag[SWORD][0] = 3;
  s.gold = 100;
  assert.deepEqual(fuse(s, SWORD, 0, 0, false), { made: 1, failed: 0, spent: 100 });
  assert.deepEqual([s.bag[SWORD][0], s.bag[SWORD][1], s.gold], [0, 1, 0]);
});

test("a failed fusion costs one piece and raises the next chance; success resets it", () => {
  const s = start();
  s.bag[SWORD][5] = 200;
  s.gold = 1e9;
  let failures = 0;
  while (fuse(s, SWORD, 5, 0, false).failed) {
    failures++;
    assert.equal(s.pity[5], failures * 10);
    assert.equal(s.bag[SWORD][5], 200 - failures);
    assert.equal(s.gold, 1e9 - failures * 550_000);
  }
  assert.ok(failures > 0 && failures <= 8);
  assert.equal(s.pity[5], 0);
  assert.equal(s.bag[SWORD][6], 1);
});

test("essence raises the chance by 5 points per level, up to 100%", () => {
  const s = start();
  assert.equal(fuseChance(s, 2, 0), 75);
  assert.equal(fuseChance(s, 2, 2), 85);
  s.pity[2] = 20;
  assert.equal(fuseChance(s, 2, 4), 100);
  s.bag[SWORD][2] = 3;
  s.gold = 1625;
  s.essence = 18;
  fuse(s, SWORD, 2, 2, false);
  assert.equal(s.essence, 0);
});

test("fusion refuses what it cannot do and changes nothing", () => {
  const s = start();
  s.bag[SWORD] = [3, 2, 3, 0, 0, 0, 9];
  s.gold = 99;
  refusesUnchanged(s, () => fuse(s, SWORD, 0, 0, false));
  s.gold = 1e9;
  refusesUnchanged(s, () => fuse(s, SWORD, 1, 0, false));
  refusesUnchanged(s, () => fuse(s, SWORD, 6, 0, false));
  refusesUnchanged(s, () => fuse(s, SWORD, 2, 1, false));
  for (const boost of [-1, 5, 0.5, NaN]) refusesUnchanged(s, () => fuse(s, SWORD, 0, boost, false));
  s.essence = 1000;
  refusesUnchanged(s, () => fuse(s, SWORD, 0, 1, true));
});

test("fusing everything stops when pieces or gold run out", () => {
  const s = start();
  s.bag[SWORD][0] = 11;
  s.gold = 1000;
  assert.deepEqual(fuse(s, SWORD, 0, 0, true), { made: 3, failed: 0, spent: 300 });
  assert.equal(s.bag[SWORD][0], 2);
  s.bag[SWORD][0] = 30;
  s.gold = 250;
  assert.equal(fuse(s, SWORD, 0, 0, true).made, 2);
  assert.equal(s.gold, 50);
});

test("uncommon fusion succeeds about 90% of the time", () => {
  const s = start();
  s.gold = 1e12;
  let made = 0;
  for (let i = 0; i < 20_000; i++) {
    s.bag[SWORD][1] = 3;
    s.pity[1] = 0;
    made += fuse(s, SWORD, 1, 0, false).made;
  }
  assert.ok(made > 17_800 && made < 18_200, String(made));
});
