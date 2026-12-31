// Acima do nível 100: as faixas 8 e 9 com masmorras, peças e heróis de verdade.
import assert from "node:assert/strict";
import { test } from "node:test";
import { forceOf, mendingAt, mob, xpShare, type Fighter } from "../../shared/balance.js";
import { attackOf, CLASS_IDS, CLASSES, healthOf, ITEM_LEVELS, kindOf, masteryOf, PIECES, slotsOf, type ClassId } from "../../shared/catalog.js";
import { clearFloor } from "../../shared/combat.js";
import { floorWaves, FLOORS, foeOf, goldenName, HUNT_TYPES, HUNTS, powerOn, reachOf, type Hunt } from "../../shared/dungeons.js";
import { canCraft, elixirRecipe, pieceRecipe } from "../../shared/work.js";
import { worthOf } from "../../shared/waves.js";

const FRONT: readonly ClassId[] = ["warrior", "druid", "arbalist", "archer", "warlock", "mage", "priest"];
const TRIOS = CLASS_IDS.flatMap((a, i) => CLASS_IDS.slice(i + 1).flatMap((b, j) => CLASS_IDS.slice(i + j + 2).map((c) => [a, b, c].sort((x, y) => FRONT.indexOf(x) - FRONT.indexOf(y)))));

/** Herói com o conjunto da faixa dele, todo na mesma raridade. */
function equipped(cls: ClassId, level: number, mastery: number, tier: number): Fighter {
  const kinds = slotsOf(cls).map((slot) => kindOf(slot, ITEM_LEVELS.findLastIndex((need) => need <= level)));
  const sum = (of: (kind: number, tier: number) => number) => kinds.reduce((total, kind) => total + of(kind, tier), 0);
  return { cls, level, attack: sum(attackOf), health: sum(healthOf), skills: Object.fromEntries(CLASSES[cls].skills.map((id, i) => [id, mastery + (i ? 0 : sum(masteryOf))])) };
}

/** XP por segundo no melhor dos últimos andares que o time vence. */
function pace(team: Fighter[], hunt: Hunt): number {
  const last = reachOf(team, hunt);
  let best = 0;
  for (let floor = Math.max(1, last - 3); floor <= last; floor++) {
    const worth = floorWaves(hunt, floor).reduce((sum, wave) => sum + worthOf(wave), 0) + 6;
    best = Math.max(best, (mob(powerOn(hunt, floor)).xp * HUNT_TYPES[hunt.type].xp * worth * xpShare(3)) / clearFloor(forceOf(team, foeOf(hunt, floor)), floor).seconds);
  }
  return best;
}

for (const { level, mastery, tier } of [{ level: 150, mastery: 100, tier: 3 }, { level: 220, mastery: 108, tier: 3 }]) {
  test(`at level ${level} every trio has a dungeon to grow in, and the best earns at most 1.75 times the worst`, () => {
    const open = HUNTS.filter((hunt) => hunt.level >= 80 && hunt.level <= level);
    const paces = TRIOS.map((trio) => Math.max(...open.map((hunt) => pace(trio.map((cls) => equipped(cls, level, mastery, tier)), hunt))));
    assert.equal(paces.length, 35);
    assert.ok(Math.min(...paces) > 0);
    assert.ok(Math.max(...paces) / Math.min(...paces) <= 1.75, `${Math.max(...paces) / Math.min(...paces)}`);
  });
}

test("the dungeons of level 200 are still closed at the last floor for a trio that has just arrived", () => {
  const team = (["warrior", "mage", "priest"] as const).map((cls) => equipped(cls, 200, 105, 2));
  for (const hunt of HUNTS.filter((one) => one.level === 200)) assert.ok(reachOf(team, hunt) < FLOORS, hunt.name);
});

test("every dungeon drops at least one material that some piece or potion asks for", () => {
  const potions = Array.from({ length: 12 }, (_, i) => Object.keys(elixirRecipe(i + 1).materials)).flat();
  const pieces = PIECES.flatMap((_, kind) => [0, 1, 2, 3, 4, 5].filter((tier) => canCraft(kind, tier as 0)).flatMap((tier) => Object.keys(pieceRecipe(kind, tier as 0).materials)));
  const asked = new Set([...potions, ...pieces]);
  for (const hunt of HUNTS) assert.ok(hunt.materials.some((id) => asked.has(id)), hunt.name);
});

test("the healing shown on the hero screen is the one used in the fight, above level 100 too", () => {
  for (const level of [40, 100, 180, 300]) {
    const priest: Fighter = { cls: "priest", level, attack: 0, health: 0, skills: { healing: 90, blessing: 60 } };
    const foe = foeOf(HUNTS[0], 1);
    const used = forceOf([priest], foe).strikers[0].mending;
    assert.ok(Math.abs(mendingAt(level, 90) - used) < 1e-9 * used, `${level}: ${mendingAt(level, 90)} != ${used}`);
  }
});

test("the golden creature is named in the gender of its monster", () => {
  assert.equal(goldenName("hydra"), "Hidra dourada");
  assert.equal(goldenName("titan"), "Titã dourado");
  assert.equal(goldenName("rat"), "Rato dourado");
});
