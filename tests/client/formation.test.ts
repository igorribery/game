import test from "node:test";
import assert from "node:assert/strict";
import { biteLeap, FRONT_GAP, frontOf, placeQueue, swordStep, type Queued } from "../../client/src/novo/formation.js";

/** Meia largura de um rato comum na cena. */
const RAT = 29.5;
const rats: Queued[] = [{ role: "common", half: RAT }, { role: "common", half: RAT }, { role: "common", half: RAT }];
const SHOOTER_AT = 210;

test("every melee monster bites next to the front hero", () => {
  for (const left of placeQueue(rats, SHOOTER_AT, 600)) assert.ok(left - biteLeap(left) <= 32, `bites from ${left - biteLeap(left)}`);
});

test("the warrior stays put: a blow is one short step, however far the target is", () => {
  assert.ok(swordStep(FRONT_GAP) <= 8);
  assert.ok(swordStep(300) <= 18);
});

test("shooters and casters stay behind the melee pile without overlapping it", () => {
  for (const role of ["shooter", "caster"] as const) {
    const [first, ranged] = placeQueue([rats[0], { role, half: RAT }], 0, 600);
    assert.ok(ranged >= first + RAT * 2, `${role} at ${ranged}`);
  }
});

test("shooters keep their distance from the front", () => {
  const [left] = placeQueue([{ role: "shooter", half: RAT }], SHOOTER_AT, 600);
  assert.equal(left, SHOOTER_AT - RAT);
});

test("a queue that does not fit the screen gets tighter", () => {
  const crowd = [...rats, ...rats];
  assert.ok(placeQueue(crowd, SHOOTER_AT, 140).at(-1)! < placeQueue(crowd, SHOOTER_AT, 600).at(-1)!);
});

test("the warrior walks up only when the first monster alive attacks from range", () => {
  for (const role of ["shooter", "caster"] as const) assert.equal(frontOf(1000, 1000, { role, left: 180 }), 1180 - FRONT_GAP);
  assert.equal(frontOf(1000, 1000, { role: "common", left: 180 }), 1000); // este vem até ele
});

test("the front never walks back: after the kill it stays, and the next wave starts from there", () => {
  const reached = frontOf(1000, 1000, { role: "shooter", left: 180 });
  assert.equal(frontOf(reached, 1000, undefined), reached);
  assert.equal(frontOf(reached, 1000, { role: "common", left: 30 }), reached);
});

test("casters keep their distance like shooters", () => {
  const [left] = placeQueue([{ role: "caster", half: RAT }], SHOOTER_AT, 600);
  assert.equal(left, SHOOTER_AT - RAT);
});
