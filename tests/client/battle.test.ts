import assert from "node:assert/strict";
import { test } from "node:test";
import { createBattle, type BattleScene } from "../../client/src/novo/battle.js";
import { maxFloor, wave } from "../../shared/balance.js";
import type { ClassId } from "../../shared/catalog.js";
import { emptyItems, fighters, newGame, type Report } from "../../shared/state.js";
import { toView, type GameView } from "../../shared/view.js";

const TICK = 0.05;

function deepFreeze<T extends object>(value: T): T {
  Object.values(value).forEach((v) => v && typeof v === "object" && deepFreeze(v));
  return Object.freeze(value);
}

function viewOf(team: ClassId[], level: number, floor: number, id = "rats" as const as GameView["hunt"]["id"]): GameView {
  const state = newGame(team[0], 0, 1);
  state.heroes = team.map((cls) => ({ ...newGame(cls, 0, 1).heroes[0], level, skill: 40 }));
  state.team = team;
  Object.assign(state.hunt, { floor, id });
  return deepFreeze(toView(state));
}

function reportWith(change: (r: Report) => void): Report {
  const report: Report = { seconds: 15, kills: 3, gold: 3, losses: 0, golden: 0, floorFrom: 1, floorTo: 1, levels: {}, items: emptyItems(), capped: false };
  change(report);
  return report;
}

function setup() {
  const calls: { name: string; args: any[]; at: number }[] = [];
  let time = 0;
  const scene = new Proxy({}, { get: (_t, name: string) => (...args: any[]) => { calls.push({ name, args, at: time }); } }) as BattleScene;
  const battle = createBattle(scene, () => 0.5);
  return {
    battle, calls,
    of: (name: string) => calls.filter((c) => c.name === name),
    run(seconds: number) {
      for (const end = time + seconds; time < end - 1e-9; ) { time += TICK; battle.tick(TICK); }
    },
  };
}

for (const [name, team, level, floor] of [
  ["a beginner", ["mage"], 1, 1],
  ["a trio", ["warrior", "druid", "mage"], 50, 40],
  ["a group far too strong", ["warrior", "paladin", "mage"], 200, 1],
] as [string, ClassId[], number, number][]) {
  test(`a won wave lasts what the rules say (${name})`, () => {
    const t = setup();
    const view = viewOf(team, level, floor);
    const { win, seconds } = wave(fighters(view), floor);
    assert.ok(win);
    t.battle.setView(view, null);
    t.run(seconds * 2 + 1);
    const [first, second, third] = t.of("wave").map((c) => c.at);
    assert.ok(Math.abs(second - first - seconds) <= 0.5, `${second - first} != ${seconds}`);
    assert.ok(Math.abs(third - second - seconds) <= 0.5);
    assert.equal(t.of("kill").filter((c) => c.at <= second).length, 3);
  });
}

test("a lost wave empties the life bar and tells the group fell back", () => {
  const t = setup();
  const base = viewOf(["mage"], 20, 1);
  const floor = maxFloor(fighters(base)) + 10;
  t.battle.setView(viewOf(["mage"], 20, floor), null);
  t.run(wave(fighters(base), floor).seconds + 0.1);
  assert.ok(t.of("draw").some((c) => c.args[2].life === 0));
  assert.ok(t.of("banner").some((c) => /Recuo/.test(c.args[0])));
  assert.ok(t.of("kill").length < 3);
});

test("a new team or hunt starts a new wave at once; a new floor waits", () => {
  const t = setup();
  t.battle.setView(viewOf(["mage"], 30, 10), null);
  t.run(3);
  t.battle.setView(viewOf(["mage"], 30, 11), null);
  assert.equal(t.of("wave").length, 1);
  t.battle.setView(viewOf(["mage"], 30, 11, "bugs"), null);
  assert.equal(t.of("wave").length, 2);
  assert.equal(t.of("wave")[1].args[0], "bugs");
  t.battle.setView(viewOf(["mage", "druid"], 30, 11, "bugs"), null);
  assert.equal(t.of("wave").length, 3);
  assert.match(t.of("banner").at(-1)!.args[0], /11/);
});

test("signing in again starts a new wave without turning the scene's clock back", () => {
  const t = setup();
  t.battle.setView(viewOf(["mage"], 30, 10), null);
  t.run(20);
  const last = t.of("draw").at(-1)!.args[0];
  const waves = t.of("wave").length;
  t.battle.reset();
  t.run(1);
  assert.equal(t.of("draw").at(-1)!.args[0], last, "nothing is drawn while signed out");
  t.battle.setView(viewOf(["mage"], 30, 10), null);
  t.run(0.1);
  assert.equal(t.of("wave").length, waves + 1);
  assert.equal(t.of("wave").at(-1)!.args[2], true);
  assert.ok(t.of("draw").at(-1)!.args[0] > last);
});

test("coming back to a sleeping tab does not pile up blows", () => {
  const t = setup();
  t.battle.setView(viewOf(["mage"], 30, 10), null);
  t.run(2.5);
  const before = t.calls.length;
  t.battle.tick(3600);
  assert.ok(t.calls.length - before < 8);
  assert.equal(t.of("draw").at(-1)!.args[1], TICK);
});

test("items and golden monsters show up only when the server reports them", () => {
  const t = setup();
  const view = viewOf(["mage"], 60, 5);
  t.battle.setView(view, null);
  t.run(60);
  assert.ok(t.of("kill").every((c) => !c.args[1]));
  assert.ok(t.of("wave").every((c) => c.args[1].every((m: any) => !m.golden)));
  t.battle.setView(view, reportWith((r) => { r.items[2][3] = 1; r.golden = 1; }));
  t.run(60);
  assert.deepEqual(t.of("kill").map((c) => c.args[1]).filter(Boolean), [{ kind: 2, tier: 3 }]);
  assert.equal(t.of("wave").flatMap((c) => c.args[1]).filter((m: any) => m.golden).length, 1);
});

test("a level gained on the server is celebrated", () => {
  const t = setup();
  t.battle.setView(viewOf(["mage"], 30, 5), null);
  assert.equal(t.of("levelUp").length, 0);
  t.battle.setView(viewOf(["mage"], 31, 5), null);
  assert.deepEqual(t.of("levelUp")[0].args, ["mage", 31]);
});
