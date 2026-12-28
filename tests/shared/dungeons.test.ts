import assert from "node:assert/strict";
import { test } from "node:test";
import { ELEMENTS } from "../../shared/catalog.js";
import { MATERIAL_IDS } from "../../shared/materials.js";
import { foeOf, HUNTS, rankIn, wingAt } from "../../shared/dungeons.js";

test("each level band has a gold, an XP and two item dungeons, with every element", () => {
  const levels = [...new Set(HUNTS.map((hunt) => hunt.level))];
  assert.deepEqual(levels, [1, 8, 20, 35, 50, 65, 80]);
  for (const level of levels) {
    const band = HUNTS.filter((hunt) => hunt.level === level);
    assert.deepEqual(band.map((hunt) => hunt.type).sort(), ["gold", "items", "items", "xp"]);
    assert.equal(new Set(band.flatMap((hunt) => hunt.wings.map(([, element]) => element))).size, Object.keys(ELEMENTS).length, `nível ${level}`);
  }
});

test("dungeons are unique, change element along the wings and use all materials", () => {
  assert.equal(new Set(HUNTS.map((hunt) => hunt.id)).size, 28);
  assert.equal(new Set(HUNTS.map((hunt) => hunt.name)).size, 28);
  for (const hunt of HUNTS) assert.ok(new Set(hunt.wings.map(([, element]) => element)).size >= 2, hunt.name);
  assert.deepEqual(new Set(HUNTS.flatMap((hunt) => hunt.materials)), new Set(MATERIAL_IDS));
});

test("each level band drops its own item level, and foes defend more as levels rise", () => {
  const first = HUNTS.filter((hunt, i) => HUNTS.findIndex(({ level }) => level === hunt.level) === i);
  assert.deepEqual(first.map(rankIn), [0, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual(first.map((hunt) => hunt.defense), [0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4]);
});

test("small physical monsters spare the back row, and dragons hit it hardest", () => {
  const areaIn = (id: string, floor: number) => foeOf(HUNTS.find((hunt) => hunt.id === id)!, floor).area;
  assert.deepEqual([areaIn("rats", 1), areaIn("rats", 6), areaIn("ossuary", 1), areaIn("dragons", 1)], [0, 0.2, 0.35, 0.5]);
});

test("a wing lasts five floors and the three repeat", () => {
  assert.deepEqual([1, 5, 6, 10, 11, 15, 16].map(wingAt), [0, 0, 1, 1, 2, 2, 0]);
  const hunt = HUNTS.find(({ id }) => id === "rats")!;
  assert.deepEqual([1, 6, 11].map((floor) => foeOf(hunt, floor).name), ["Rato", "Rato das Trevas", "Besouro de Gelo"]);
});
