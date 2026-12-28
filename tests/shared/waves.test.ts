import assert from "node:assert/strict";
import { test } from "node:test";
import { floorWaves, HUNTS, lineupOf, monsterIn, foeOf, stagesOn } from "../../shared/dungeons.js";
import { BOSS_STAGE, CALM_FLOORS, CAPTAIN_STAGE, ROLES, wavesOf, worthOf } from "../../shared/waves.js";

const FLOORS = Array.from({ length: 150 }, (_, i) => i + 1);

test("every floor has 4 to 6 different waves of 3 to 7 monsters", () => {
  const counts = new Set<number>();
  for (const hunt of HUNTS) for (const floor of FLOORS) {
    const waves = floorWaves(hunt, floor);
    counts.add(waves.length);
    assert.equal(new Set(waves).size, waves.length, "nenhuma onda se repete no andar");
    for (const wave of waves) assert.ok(wave.length >= 3 && wave.length <= 7);
  }
  assert.deepEqual([...counts].sort(), [4, 5, 6]);
});

test("every floor has a shooter, and a caster wherever there are area attacks", () => {
  for (const hunt of HUNTS) for (const floor of FLOORS) {
    const roles = floorWaves(hunt, floor).flat();
    assert.ok(roles.includes("shooter"));
    assert.equal(roles.includes("caster"), foeOf(hunt, floor).area > 0);
  }
});

test("floors are always the same, change from dungeon to dungeon, and pay about the same", () => {
  assert.deepEqual(wavesOf(33, 4), wavesOf(33, 4));
  const looks = HUNTS.map((hunt) => FLOORS.slice(0, 5).map((floor) => floorWaves(hunt, floor).map((w) => w.join()).join("|")).join("/"));
  assert.equal(new Set(looks).size, HUNTS.length);
  for (const floor of FLOORS) {
    const pay = wavesOf(floor).reduce((sum, wave) => sum + worthOf(wave), 0);
    assert.ok(pay >= 14 && pay <= 16, String(pay));
  }
});

test("the captain comes alone after the last wave, and the boss has its own fight", () => {
  const [hunt] = HUNTS;
  assert.deepEqual(lineupOf(hunt, 7, stagesOn(hunt, 7)), ["captain"]);
  assert.deepEqual(lineupOf(hunt, 7, CAPTAIN_STAGE), ["captain"]);
  assert.deepEqual(lineupOf(hunt, 10, BOSS_STAGE), ["boss"]);
  assert.deepEqual([ROLES.captain.worth, ROLES.boss.worth, ROLES.boss.hp, ROLES.boss.atk], [6, 0, 18, 5.5]);
});

test("companions bring other monsters of the same dungeon to the waves", () => {
  for (const hunt of HUNTS) for (const floor of [1, 6, 11]) {
    const foe = foeOf(hunt, floor);
    const kinds = new Set(floorWaves(hunt, floor).flat().map((role) => monsterIn(foe, role)));
    assert.ok(kinds.size >= 2, `${hunt.name} ${floor}`);
  }
});

test("the first floors are calm: no brutes, one shooter at most", () => {
  for (let pattern = 0; pattern < HUNTS.length; pattern++) for (let floor = 1; floor <= CALM_FLOORS; floor++) for (const casters of [true, false]) {
    for (const wave of wavesOf(floor, pattern, casters)) {
      assert.ok(!wave.includes("brute") && wave.filter((role) => role === "shooter").length < 2 && worthOf(wave) <= 3.5);
    }
  }
});
