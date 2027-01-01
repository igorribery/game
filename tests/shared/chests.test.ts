// Baús dos bosses: a peça fica guardada até o jogador abrir.
import assert from "node:assert/strict";
import { test } from "node:test";
import { advance, dropOdds, mergeReports, newReport } from "../../shared/advance.js";
import { oddsOf } from "../../shared/bosses.js";
import { chestOdds, openChests, openWandChest } from "../../shared/chests.js";
import { PIECES } from "../../shared/catalog.js";
import { FLOORS, huntById } from "../../shared/dungeons.js";
import { challengeBoss, emptyItems, newGame, RuleError, setRepeat, STATE_VERSION, summonBoss, type BossChest, type GameState } from "../../shared/state.js";
import { upgrade } from "../../shared/upgrade.js";
import { toView } from "../../shared/view.js";

const strong = (): GameState => {
  const s = newGame("mage", 0, 5);
  s.heroes[0].level = 400;
  for (const skill of Object.values(s.heroes[0].skills)) skill.level = 150;
  s.cleared = { rats: FLOORS };
  s.keys = { rats: 1 };
  s.souls.gelo = 2000;
  return s;
};
const fightOut = (s: GameState) => {
  const chests: string[] = [];
  while (s.hunt.challenge) chests.push(...advance(s, s.seenAt + 1000).chests);
  return chests;
};
const pieces = (s: GameState): number => s.bag.flat().reduce((a, b) => a + b, 0);
const chest = (from: BossChest["from"], kind: number, tier: BossChest["tier"]): BossChest => ({ from, kind, tier });

test("a dungeon boss and an invoked one each leave a closed chest, and nothing goes to the bag", () => {
  const s = strong();
  challengeBoss(s, "rats", 0);
  assert.deepEqual(fightOut(s), ["rats"]);
  summonBoss(s, "skadryn", "easy", s.seenAt);
  assert.deepEqual(fightOut(s), ["skadryn:easy"]);
  assert.deepEqual([s.bossChests.map(({ from }) => from), s.tally!.items], [["rats", "skadryn:easy"], emptyItems()]);
  assert.ok(s.bossChests.every(({ from, tier }) => chestOdds(from)[tier] > 0));
});

test("the player sees who gave the chest and its level, never what is inside", () => {
  const s = newGame("mage", 0, 1);
  s.bossChests = [chest("rats", 3, 4)];
  assert.deepEqual(toView(s).bossChests, [{ from: "rats", level: PIECES[3].level }]);
});

test("opening one takes only that one, and opening all takes the rest, best first", () => {
  const s = newGame("mage", 0, 1);
  s.bossChests = [chest("rats", 0, 2), chest("ignivar:easy", 0, 3), chest("rats", 9, 5)];
  assert.deepEqual(openChests(s, { from: "ignivar:easy", level: PIECES[0].level }), [{ kind: 0, tier: 3 }]);
  assert.deepEqual([s.bossChests.length, pieces(s), s.bag[0][3]], [2, 1, 1]);
  assert.deepEqual(openChests(s, { all: true }), [{ kind: 9, tier: 5 }, { kind: 0, tier: 2 }]);
  assert.deepEqual([s.bossChests, pieces(s)], [[], 3]);
});

test("a chest the player does not have is refused and changes nothing", () => {
  const s = newGame("mage", 0, 1);
  assert.throws(() => openChests(s, { all: true }), RuleError);
  s.bossChests = [chest("rats", 0, 2)];
  const before = structuredClone(s);
  for (const wrong of [{}, { from: "rats" }, { from: "rats", level: 999 }, { from: "bugs", level: 1 }, { all: "yes" }]) assert.throws(() => openChests(s, wrong), RuleError);
  assert.deepEqual(s, before);
});

test("the odds shown are the odds drawn", () => {
  assert.deepEqual(chestOdds("rats"), dropOdds(huntById("rats"), "boss"));
  assert.deepEqual(chestOdds("ashkaryn:inferno"), oddsOf("ashkaryn", "inferno"));
});

test("old saves start with no chest, and absences add up theirs", () => {
  const { bossChests: _none, ...old } = newGame("mage", 0, 1);
  const { chests: _chests, ...report } = newReport(1);
  const s = upgrade({ ...old, version: 23, chest: report });
  assert.deepEqual([s.version, s.bossChests, s.chest!.chests], [STATE_VERSION, [], []]);
  const won = { ...newReport(1), chests: ["rats" as const] };
  assert.deepEqual(mergeReports(mergeReports(s.chest, won), won).chests, ["rats", "rats"]);
});

test("the chest of a floor captain keeps the odds of the hunt, apart from the boss one", () => {
  const s = newGame("mage", 0, 1);
  s.bossChests = [chest("rats:captain", 0, 1), chest("rats", 0, 2)];
  assert.deepEqual(chestOdds("rats:captain"), dropOdds(huntById("rats"), "hunt"));
  assert.deepEqual(openChests(s, { from: "rats:captain", level: PIECES[0].level }), [{ kind: 0, tier: 1 }]);
  assert.deepEqual(s.bossChests.map(({ from }) => from), ["rats"]);
});

test("the wand chest gives exactly the three wands the player picks, repeated or not", () => {
  const s = newGame("mage", 0, 1);
  s.wandChests = [0, 2, 0];
  openWandChest(s, 1, ["fire", "fire", "lightning"]);
  assert.deepEqual([s.wandChests, s.wands.fire, s.wands.lightning], [[0, 1, 0], [0, 2, 0], [0, 1, 0]]);
  const before = structuredClone(s);
  const wrong: [any, any][] = [[0, ["fire", "fire", "lightning"]], [1, ["fire", "lightning"]], [1, ["fire", "fire", "fire", "fire"]], [1, ["fire", "fire", "attack"]], [1, ["fire", "fire", "__proto__"]], [1, null], ["1", ["fire", "fire", "lightning"]], [7, ["fire", "fire", "lightning"]]];
  for (const [size, picks] of wrong) assert.throws(() => openWandChest(s, size, picks), RuleError);
  assert.deepEqual(s, before);
});

test("a boss in sequence spends one key a fight until they run out, then the group stays on floor 10", () => {
  const s = strong();
  s.keys = { rats: 3 };
  challengeBoss(s, "rats", 0, true);
  assert.deepEqual([s.keys.rats, s.hunt.repeat], [2, true]);
  assert.deepEqual(fightOut(s), ["rats", "rats", "rats"]);
  assert.deepEqual([s.keys, s.slain.rats, s.hunt.floor, s.hunt.challenge, s.hunt.repeat], [{}, 3, FLOORS, false, undefined]);
});

test("turning the sequence off keeps the fight and the other keys", () => {
  const s = strong();
  s.keys = { rats: 3 };
  challengeBoss(s, "rats", 0, true);
  const { clock } = s;
  setRepeat(s, false);
  assert.equal(s.clock, clock);
  assert.deepEqual([fightOut(s), s.keys.rats], [["rats"], 2]);
  assert.throws(() => setRepeat(s, true), RuleError);
});

test("the sequence gives the same with the game open or closed", () => {
  const [open, away] = [strong(), strong()];
  for (const s of [open, away]) {
    s.keys = { rats: 4 };
    challengeBoss(s, "rats", 0, true);
  }
  for (let now = 0; now < 1_800_000; now += 1000) advance(open, now + 1000);
  advance(away, 1_800_000);
  assert.deepEqual([open.slain, open.bossChests, open.gold, open.seed], [away.slain, away.bossChests, away.gold, away.seed]);
  assert.equal(away.slain.rats, 4);
});
