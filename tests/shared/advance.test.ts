import assert from "node:assert/strict";
import { test } from "node:test";
import { advance, CHEST_AFTER_MS, mergeReports, rollItem } from "../../shared/advance.js";
import { earlyXp, maxFloor, mob, skillCost, xpToNext } from "../../shared/balance.js";
import { BOW, huntById, type ClassId } from "../../shared/catalog.js";
import { fighters, newGame, setHunt, setTeam, unlockHero, type GameState, type Hero } from "../../shared/state.js";

const MINUTE = 60_000, HOUR = 60 * MINUTE;

function squad(classes: ClassId[], level: number, floor = 1, seed = 7): GameState {
  const s = newGame(classes[0], 0, seed);
  s.heroes[0].level = 35;
  for (const cls of classes.slice(1)) unlockHero(s, cls);
  for (const h of s.heroes) Object.assign(h, { level, skill: 60 });
  setTeam(s, classes, 0);
  s.record = Math.max(80, floor);
  s.hunt.floor = floor;
  return s;
}
const totalXp = (h: Hero) => h.xp + Array.from({ length: h.level - 1 }, (_, i) => xpToNext(i + 1)).reduce((a, b) => a + b, 0);
const totalSkill = (h: Hero) => h.skillPoints + Array.from({ length: h.skill - 10 }, (_, i) => skillCost(10 + i)).reduce((a, b) => a + b, 0);
const items = (grid: number[][]) => grid.flat().reduce((a, b) => a + b, 0);
const near = (a: number, b: number, tolerance = 1e-6) => assert.ok(Math.abs(a - b) <= tolerance * Math.max(1, Math.abs(b)), `${a} != ${b}`);

test("an hour away yields exactly the same as an hour watching", () => {
  const away = newGame("mage", 0, 99), watching = newGame("mage", 0, 99);
  advance(away, HOUR);
  for (let t = 15_000; t <= HOUR; t += 15_000) advance(watching, t);
  assert.ok(away.kills > 100);
  assert.equal(watching.chest, null);
  assert.ok(away.chest);
  assert.deepEqual({ ...watching, chest: null }, { ...away, chest: null });
});

test("five wins climb one floor and raise the record", () => {
  const s = squad(["warrior"], 100, 10);
  s.record = 10;
  while (s.kills < 12) advance(s, s.seenAt + 1000);
  assert.equal(s.hunt.floor, 10);
  while (s.kills < 15) advance(s, s.seenAt + 1000);
  assert.equal(s.hunt.floor, 11);
  assert.equal(s.record, 10);
  while (s.kills < 18) advance(s, s.seenAt + 1000);
  assert.equal(s.record, 11);
});

test("a loss drops one floor, asks for ten wins and costs only time", () => {
  const s = squad(["mage"], 50);
  s.hunt.floor = maxFloor(fighters(s)) + 10;
  s.record = s.hunt.floor;
  s.gold = 500;
  const floor = s.hunt.floor;
  while (s.hunt.floor === floor) advance(s, s.seenAt + 1000);
  assert.equal(s.hunt.floor, floor - 1);
  assert.equal(s.hunt.need, 10);
  assert.equal(s.gold, 500);
  assert.equal(s.heroes[0].level, 50);
  assert.equal(s.heroes[0].xp, 0);
});

test("on floor 1 a loss just tries again", () => {
  const s = newGame("mage", 0, 1);
  s.heroes[0].skill = 1; // fraco demais até para o andar 1
  assert.equal(advance(s, MINUTE).losses > 0, true);
  assert.equal(s.hunt.floor, 1);
  assert.equal(s.kills, 0);
});

test("a locked group stays on its floor", () => {
  const s = squad(["warrior"], 100, 10);
  setHunt(s, "rats", 10, true, 0);
  advance(s, HOUR);
  assert.equal(s.hunt.floor, 10);
});

test("a locked group that loses goes back to its floor after ten wins and stays there", () => {
  const s = squad(["warrior"], 100, 10);
  setHunt(s, "rats", 10, true, 0);
  s.hunt.floor = 9; // acabou de recuar
  s.hunt.need = 10;
  advance(s, HOUR);
  assert.equal(s.hunt.floor, 10);
});

test("a locked group that keeps losing keeps coming back, never above its floor", () => {
  const s = squad(["warrior"], 60, 1);
  const best = maxFloor(fighters(s));
  s.record = best + 1;
  setHunt(s, "rats", best + 1, true, 0);
  const floors = new Set<number>();
  for (let minute = 1; minute <= 240; minute++) {
    advance(s, minute * MINUTE);
    floors.add(s.hunt.floor);
  }
  assert.ok(floors.has(best + 1), [...floors].join());
  assert.equal(Math.max(...floors), best + 1);
});

test("each hero of a trio gets 1.4 / 3 of the experience and the bench gets none", () => {
  const s = squad(["warrior", "paladin", "mage"], 50, 20);
  unlockHero(s, "druid");
  setHunt(s, "rats", 20, true, 0);
  const before = s.heroes.map(totalXp);
  advance(s, 10 * MINUTE);
  const expected = mob(20).xp * s.kills * (1.4 / 3);
  for (const i of [0, 1, 2]) near(totalXp(s.heroes[i]) - before[i], expected);
  assert.equal(s.heroes[3].xp, 0);
});

test("the first levels get extra experience", () => {
  const s = newGame("warrior", 0, 3);
  while (s.kills === 0) advance(s, s.seenAt + 1000);
  near(s.heroes[0].xp, mob(1).xp * 3 * earlyXp(1));
});

test("hunting trains 24 skill points a minute and the bench trains 30", () => {
  const s = squad(["warrior", "mage"], 50, 20);
  setTeam(s, ["warrior"], 0);
  const before = s.heroes.map(totalSkill);
  advance(s, HOUR);
  const minutes = s.clock / MINUTE;
  assert.ok(minutes > 59);
  near(totalSkill(s.heroes[0]) - before[0], 24 * minutes);
  near(totalSkill(s.heroes[1]) - before[1], 30 * minutes);
});

test("absence stops paying after 12 hours", () => {
  const a = newGame("mage", 0, 5), b = newGame("mage", 0, 5);
  assert.equal(advance(a, 12 * HOUR).capped, false);
  const report = advance(b, 13 * HOUR);
  assert.equal(report.capped, true);
  assert.equal(report.seconds, 12 * 3600);
  assert.deepEqual([b.kills, b.gold, b.heroes, b.bag], [a.kills, a.gold, a.heroes, a.bag]);
  assert.equal(b.clock, 13 * HOUR);
});

test("a clock that goes backwards changes nothing and play resumes", () => {
  const s = newGame("mage", 10 * HOUR, 5);
  advance(s, 11 * HOUR);
  const { kills, gold, heroes, bag } = structuredClone(s);
  advance(s, 2 * HOUR);
  assert.deepEqual([s.kills, s.gold, s.heroes, s.bag], [kills, gold, heroes, bag]);
  advance(s, 2 * HOUR + 10 * MINUTE);
  assert.ok(s.kills > kills && s.kills < kills * 2);
});

test("the tenth kill of the account always drops an item", () => {
  for (let seed = 0; seed < 50; seed++) {
    const s = newGame("warrior", 0, seed);
    while (s.kills < 12) advance(s, s.seenAt + 1000);
    assert.ok(items(s.bag) >= 1);
  }
});

test("celestial never drops and tiers follow the table", () => {
  const s = newGame("mage", 0, 11);
  const tiers = Array(7).fill(0);
  for (let i = 0; i < 2_000_000; i++) tiers[rollItem(s, huntById("rats"), 0).tier]++;
  assert.equal(tiers[6], 0);
  near(tiers[0] / 2_000_000, 0.7, 0.002);
  near(tiers[3] / 2_000_000, 0.013, 0.002);
  assert.ok(tiers[5] > 250 && tiers[5] < 550);
});

test("golden drops are uncommon or better", () => {
  const s = newGame("mage", 0, 11);
  for (let i = 0; i < 5000; i++) assert.ok(rollItem(s, huntById("rats"), 1).tier >= 1);
});

test("a hunt drops its favorite item twice as often", () => {
  const s = newGame("mage", 0, 12);
  let bows = 0;
  for (let i = 0; i < 20_000; i++) if (rollItem(s, huntById("bugs"), 0).kind === BOW) bows++;
  assert.ok(bows / 20_000 > 0.26 && bows / 20_000 < 0.31, String(bows));
});

test("farming far below the record drops almost nothing", () => {
  const perKill = (record: number) => {
    const s = squad(["warrior", "paladin", "mage"], 300, 10);
    setHunt(s, "rats", 10, true, 0);
    s.record = record;
    let golden = 0;
    for (let i = 1; i <= 20; i++) golden += advance(s, i * 12 * HOUR).golden;
    return (items(s.bag) - golden) / s.kills; // o dourado garante item em qualquer andar
  };
  assert.ok(perKill(60) < perKill(10) * 0.07);
});

test("the chest gathers absences and only absences", () => {
  const s = newGame("mage", 0, 5);
  advance(s, CHEST_AFTER_MS);
  assert.equal(s.chest, null);
  advance(s, HOUR);
  const first = structuredClone(s.chest)!;
  advance(s, 3 * HOUR);
  assert.equal(s.chest!.seconds, first.seconds + 2 * 3600);
  assert.equal(s.chest!.floorFrom, first.floorFrom);
  assert.equal(s.chest!.floorTo, s.hunt.floor);
});

test("merging reports adds everything up", () => {
  const a = advance(newGame("mage", 0, 1), HOUR), b = advance(newGame("mage", 0, 2), HOUR);
  const sum = mergeReports(a, b);
  assert.equal(sum.kills, a.kills + b.kills);
  assert.equal(items(sum.items), items(a.items) + items(b.items));
  assert.equal(sum.levels.mage, a.levels.mage! + b.levels.mage!);
});

test("twelve hours of a trio take under 300 ms", () => {
  const s = squad(["warrior", "mage", "druid"], 50, 40);
  const start = performance.now();
  advance(s, 12 * HOUR);
  const took = performance.now() - start;
  assert.ok(took < 300, `${took} ms`);
});
