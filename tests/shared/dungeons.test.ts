import assert from "node:assert/strict";
import { test } from "node:test";
import { ELEMENT_RULES, ELEMENTS, type Element } from "../../shared/catalog.js";
import { extractOf, MATERIAL_IDS } from "../../shared/materials.js";
import { defensesOf, weaknessOf } from "../../shared/defenses.js";
import { foeOf, HUNTS, goldenName, monsterIn, MONSTERS, NATIVES, powerOn, rankIn, wingAt, wingsOf, type MonsterId } from "../../shared/dungeons.js";
import { BOSS_IDS } from "../../shared/bosses.js";

const elementsIn = (level: number): Set<Element> => new Set(HUNTS.filter((hunt) => hunt.level === level).flatMap((hunt) => hunt.wings.map(([, element]) => element)));

test("a dungeon has one element, and nobody from outside joins its waves", () => {
  for (const hunt of HUNTS) {
    const own = hunt.wings.map(([monster]) => monster);
    assert.equal(new Set(own).size, 3, hunt.name);
    assert.equal(new Set(hunt.wings.map(([, element]) => element)).size, 1, hunt.name);
    for (const foe of wingsOf(hunt)) {
      if (NATIVES[foe.monster]) assert.equal(NATIVES[foe.monster], foe.element, foe.name);
      assert.equal(foe.name, MONSTERS[foe.monster]);
      for (const role of ["common", "small", "brute", "shooter", "caster", "captain", "boss"] as const) assert.ok(own.includes(monsterIn(foe, role)), `${foe.name}: ${role}`);
    }
  }
});

test("a species of its own takes the same damage in every wing, and its waves mix the three species", () => {
  for (const hunt of HUNTS) {
    const [first, ...others] = wingsOf(hunt).map(({ takes }) => takes);
    for (const takes of others) assert.deepEqual(takes, first, hunt.name);
    for (const foe of wingsOf(hunt)) assert.equal(new Set((["common", "small", "shooter"] as const).map((role) => monsterIn(foe, role))).size >= 2, true, foe.name);
    const last = wingsOf(hunt)[2];
    assert.equal(new Set((["common", "small", "shooter"] as const).map((role) => monsterIn(last, role))).size, 3, last.name);
  }
});

test("every species lives in a single dungeon", () => {
  const bosses: readonly string[] = BOSS_IDS; // os da aba Chefes não moram em masmorra
  for (const monster of (Object.keys(MONSTERS) as MonsterId[]).filter((id) => !bosses.includes(id))) assert.equal(HUNTS.filter((hunt) => hunt.wings.some(([one]) => one === monster)).length, 1, monster);
});

test("golden names follow the gender of the species", () => {
  assert.deepEqual((["bat", "cobra", "livingStatue", "electricEel", "yeti", "thunderHarpy"] as const).map(goldenName), ["Morcego dourado", "Cobra dourada", "Estátua Viva dourada", "Enguia Elétrica dourada", "Yeti dourado", "Harpia do Trovão dourada"]);
});

test("each level band has a gold, an XP and two item dungeons, with every element there or in the next band down (up, for the first)", () => {
  const levels = [...new Set(HUNTS.map((hunt) => hunt.level))];
  assert.deepEqual(levels, [1, 8, 20, 35, 50, 65, 80, 120, 200]);
  for (const level of levels) {
    const band = HUNTS.filter((hunt) => hunt.level === level);
    assert.deepEqual(band.map((hunt) => hunt.type).sort(), ["gold", "items", "items", "xp"]);
    const below = levels[levels.indexOf(level) - 1] ?? levels[1];
    assert.equal(new Set([...elementsIn(level), ...elementsIn(below)]).size, Object.keys(ELEMENTS).length, `nível ${level}`);
  }
});

test("dungeons are unique, have their own names and use all materials", () => {
  assert.equal(new Set(HUNTS.map((hunt) => hunt.id)).size, 36);
  assert.equal(new Set(HUNTS.map((hunt) => hunt.name)).size, 36);
  // Os extratos vêm do elemento da ala.
  assert.deepEqual(new Set(HUNTS.flatMap((hunt) => [...hunt.materials, ...hunt.wings.map(([, element]) => extractOf(element))])), new Set(MATERIAL_IDS.filter((id) => id !== "heart"))); // o Coração Elemental vem dos chefes
});

test("opposite elements never share a dungeon", () => {
  for (const { name, wings } of HUNTS) for (const [, element] of wings) {
    assert.ok(wings.every(([, other]) => other !== ELEMENT_RULES[element].opposite), name);
  }
});

const ALL = Object.keys(ELEMENTS) as Element[];
const FOES = (Object.keys(MONSTERS) as MonsterId[]).flatMap((monster) => (NATIVES[monster] ? [NATIVES[monster]] : ALL).map((element) => ({ monster, element, takes: defensesOf(monster, element) })));

test("defenses go in steps of 5%, from 85% to 120%, and only light on darkness reaches 125%", () => {
  for (const { monster, element, takes } of FOES) for (const attack of ALL) {
    const part = Math.round(takes[attack] * 100), where = `${monster} de ${element} contra ${attack}: ${part}`;
    if (attack === element && element !== "fisico") assert.equal(part, 0, where);
    else if (attack === "luz" && element === "trevas") assert.equal(part, 125, where);
    else assert.ok(part % 5 === 0 && part >= 85 && part <= 120, where);
  }
});

test("each monster has one clear weakness, the opposite of its element, and varied defenses", () => {
  for (const { monster, element, takes } of FOES) {
    const weak = weaknessOf(takes), where = `${monster} de ${element}`;
    assert.equal(weak, ELEMENT_RULES[element].opposite ?? "raio", where);
    assert.equal(ALL.filter((attack) => takes[attack] === takes[weak]).length, 1, where);
    assert.ok(ALL.filter((attack) => takes[attack] === 1).length <= 3, where);
    assert.ok(new Set(ALL.map((attack) => takes[attack])).size >= 4, where);
  }
  for (const element of ALL) assert.ok(new Set(FOES.filter((foe) => foe.element === element).map(({ takes }) => JSON.stringify(takes))).size >= 8, element);
});

test("each level band drops its own item level, and foes defend more as levels rise", () => {
  const first = HUNTS.filter((hunt, i) => HUNTS.findIndex(({ level }) => level === hunt.level) === i);
  assert.deepEqual(first.map(rankIn), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(first.map((hunt) => hunt.defense), [0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5]);
});

test("small physical monsters spare the back row, and dragons hit it hardest", () => {
  const areaIn = (id: string, floor: number) => foeOf(HUNTS.find((hunt) => hunt.id === id)!, floor).area;
  assert.deepEqual([areaIn("rats", 1), areaIn("rats", 7), areaIn("ossuary", 1), areaIn("dragons", 1)], [0, 0.2, 0.35, 0.5]);
});

test("the last wing always hits the back row, so no boss is easy", () => {
  for (const hunt of HUNTS) assert.ok(foeOf(hunt, 10).area > 0, hunt.name);
});

test("the ten floors have three wings: 1 to 3, 4 to 6 and 7 to 10", () => {
  assert.deepEqual([1, 3, 4, 6, 7, 10].map(wingAt), [0, 0, 1, 1, 2, 2]);
  const hunt = HUNTS.find(({ id }) => id === "rats")!;
  assert.deepEqual([1, 4, 7].map((floor) => foeOf(hunt, floor).name), ["Rato", "Barata Gigante", "Ladrão"]);
});

test("each level band has its own strength, and the next one starts below the previous floor 10", () => {
  const bands = HUNTS.filter((hunt, i) => HUNTS.findIndex(({ level }) => level === hunt.level) === i);
  const at = (floor: number) => bands.map((hunt) => Math.round(powerOn(hunt, floor) * 10) / 10);
  assert.deepEqual(at(1), [1, 13, 32, 48, 59, 67, 74, 77, 90]);
  assert.deepEqual(at(10), [16.3, 32.8, 51.8, 61.5, 70.7, 78.7, 88.4, 100.4, 118.8]);
  bands.slice(1).forEach((hunt, i) => assert.ok(powerOn(hunt, 1) < powerOn(bands[i], 10), hunt.name));
});
