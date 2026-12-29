import assert from "node:assert/strict";
import { test } from "node:test";
import { battleSize } from "../../client/src/novo/painter.js";
import { DOLL, placeIn, placesOf, stacksOf } from "../../client/src/novo/pieces.js";
import { itemArt } from "../../client/src/novo/slots.js";
import { CLASS_IDS, ITEM_LEVELS, kindOf, PIECES, PLACE_IDS, slotAt, slotsOf, type ClassId, type Place } from "../../shared/catalog.js";

const piece = (cls: ClassId, place: Place, rank = 0): number => kindOf(slotAt(cls, place)!, rank);
const bagWith = (...stacks: [kind: number, tier: number, count: number][]): number[][] => {
  const bag = PIECES.map(() => Array(7).fill(0));
  for (const [kind, tier, count] of stacks) bag[kind][tier] = count;
  return bag;
};
const ANY = { cls: null, place: null };

test("stored pieces go from the rarest and highest level down, then by vocation and place", () => {
  const order = [
    [piece("mage", "ring"), 4], [piece("warrior", "boots", 2), 1], [piece("warrior", "weapon"), 1], [piece("warrior", "boots"), 1], [piece("mage", "weapon"), 1], [piece("druid", "charm", 6), 0],
  ];
  const mixed = [3, 5, 0, 4, 2, 1].map((i): [number, number, number] => [order[i][0], order[i][1], i + 1]);
  const vocations = CLASS_IDS.indexOf("warrior") < CLASS_IDS.indexOf("mage");
  assert.ok(vocations);
  assert.deepEqual(stacksOf(bagWith(...mixed), ANY).map(({ kind, tier }) => [kind, tier]), order);
});

test("the two filters add up", () => {
  const bag = bagWith([piece("mage", "ring"), 0, 1], [piece("mage", "off"), 0, 2], [piece("priest", "ring"), 0, 3]);
  assert.equal(stacksOf(bag, ANY).length, 3);
  assert.deepEqual(stacksOf(bag, { cls: "mage", place: null }).map(({ owned }) => owned).sort(), [1, 2]);
  assert.deepEqual(stacksOf(bag, { cls: null, place: "ring" }).map(({ owned }) => owned).sort(), [1, 3]);
  assert.deepEqual(stacksOf(bag, { cls: "mage", place: "ring" }).map(({ owned }) => owned), [1]);
});

test("the doll shows the eight places once, and two-handed heroes have seven to choose", () => {
  assert.deepEqual([...DOLL.left, ...DOLL.right].sort(), [...PLACE_IDS].sort());
  assert.equal(placesOf("warrior").length, 8);
  for (const cls of ["archer", "arbalist"] as const) assert.ok(placesOf(cls).length === 7 && !placesOf(cls).includes("off"));
});

test("every piece has its own row on the sheet of its class", () => {
  for (const cls of CLASS_IDS) {
    const kinds = PIECES.flatMap((one, kind) => (one.cls === cls ? [kind] : []));
    const rows = kinds.map((kind) => itemArt(kind).row);
    assert.equal(itemArt(kinds[0]).rows, slotsOf(cls).length * ITEM_LEVELS.length);
    assert.deepEqual([...rows].sort((a, b) => a - b), kinds.map((_, i) => i));
  }
  assert.equal(placeIn(piece("mage", "legs", 3)), "legs");
});

test("the fight fills the area: its width follows the proportion, within limits and in whole pixels", () => {
  const width = (space: number, room: number) => battleSize(space, room)[0];
  assert.equal(width(1920, 758), 1216);
  assert.equal(width(300, 600), 520);
  assert.equal(width(5000, 500), 1704);
  assert.equal(width(640, 0), 520);
  for (let space = 1100; space < 2600; space += 37) {
    const wide = width(space, 640);
    assert.ok(Math.abs(wide - Math.min(1704, (480 * space) / 640)) <= 4 && Number.isInteger(wide * 1.125));
  }
});
