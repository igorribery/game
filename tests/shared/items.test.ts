import assert from "node:assert/strict";
import { test } from "node:test";
import { ITEM_LEVELS, kindOf, PIECES, rankOf, slotOf, slotsOf, TIERS, type Rank, type Tier } from "../../shared/catalog.js";
import { equip, equipBest, fuse, fuseChance, PITY_POINTS, melt, sell, unequip } from "../../shared/items.js";
import { RuleError, addHero, toFighter, type GameState } from "../../shared/state.js";
import { PIECE_RECIPES } from "../../shared/work.js";
import { newGame } from "./plain.js";

/** Peças do primeiro nível de item. */
const [SWORD, , HELMET, ARMOR] = slotsOf("warrior").map((slot) => kindOf(slot, 0));
const [STAFF, HOOD, ROBE] = slotsOf("mage").map((slot) => kindOf(slot, 0));
const [SWORD_SLOT, , HELMET_SLOT, ARMOR_SLOT] = slotsOf("warrior");
const [STAFF_SLOT, HOOD_SLOT, ROBE_SLOT] = slotsOf("mage");

const start = () => newGame("warrior", 0, 42);
const refusesUnchanged = (s: GameState, fn: () => void) => {
  const before = structuredClone(s);
  assert.throws(fn, RuleError);
  assert.deepEqual(s, before);
};

test("selling and melting pay the design values", () => {
  const s = start();
  s.bag[SWORD][2] = 3;
  assert.equal(sell(s, SWORD, 2, 1), 12);
  assert.equal(melt(s, SWORD, 2, 2), 2);
  assert.equal(s.gold, 12);
  assert.equal(s.essence, 2);
  assert.deepEqual([s.materials.metal0, s.materials.leather0, s.materials.bone0], [0, 0, 0], "desmontar não devolve material");
  assert.equal(s.bag[SWORD][2], 0);
});

test("common and uncommon pieces do not melt, and forging to melt pays little", () => {
  const s = start();
  Object.assign(s.bag[SWORD], [2, 2]);
  for (const tier of [0, 1] as const) refusesUnchanged(s, () => melt(s, SWORD, tier, 1));
  // Uma boa hora de masmorra dá uns 300 materiais. O boss mais fraco paga 20 e pede chave.
  PIECE_RECIPES.forEach(({ amounts }, tier) => {
    const perHour = (300 / amounts.reduce((a, b) => a + b, 0)) * TIERS[tier].melt;
    assert.ok(perHour <= 10, `${TIERS[tier].name}: ${perHour}`);
  });
});

test("selling and melting refuse impossible amounts", () => {
  const s = start();
  s.bag[SWORD][2] = 2;
  for (const action of [sell, melt]) {
    for (const count of [0, -1, 1.5, NaN, Infinity, 3, "1" as never]) refusesUnchanged(s, () => action(s, SWORD, 2, count));
    refusesUnchanged(s, () => action(s, PIECES.length, 0, 1));
    refusesUnchanged(s, () => action(s, SWORD, 7 as never, 1));
  }
});

test("equipping swaps with the bag and respects the class", () => {
  const s = start();
  s.bag[SWORD][3] = 1;
  s.bag[STAFF][3] = 1;
  equip(s, "warrior", SWORD, 3);
  assert.deepEqual(s.heroes[0].gear[SWORD_SLOT], { kind: SWORD, tier: 3 });
  assert.equal(s.bag[SWORD][3], 0);
  assert.equal(s.bag[SWORD][0], 1);
  refusesUnchanged(s, () => equip(s, "warrior", STAFF, 3));
  refusesUnchanged(s, () => equip(s, "warrior", SWORD, 5));
  refusesUnchanged(s, () => equip(s, "mage", STAFF, 3));
});

test("equipping the best never downgrades and gives each class its own pieces", () => {
  const s = start();
  s.heroes[0].level = 8;
  addHero(s, "mage");
  s.heroes[0].gear[ARMOR_SLOT] = { kind: ARMOR, tier: 4 };
  s.bag[HOOD][2] = 1;
  s.bag[ROBE][3] = 2;
  s.bag[ARMOR][3] = 1;
  equipBest(s);
  assert.deepEqual([s.heroes[1].gear[HOOD_SLOT]!.tier, s.heroes[1].gear[ROBE_SLOT]!.tier], [2, 3]);
  assert.deepEqual([s.heroes[0].gear[HELMET_SLOT]!.tier, s.heroes[0].gear[ARMOR_SLOT]!.tier], [0, 4]);
  assert.deepEqual([s.bag[ROBE][3], s.bag[ARMOR][3]], [1, 1]);
});

test("a piece asks for its level, and the best one is chosen among levels and rarities", () => {
  const s = start();
  const [level10, level25] = [1, 2].map((rank) => kindOf(SWORD_SLOT, rank));
  s.heroes[0].level = 24;
  s.bag[SWORD][1] = s.bag[level10][1] = s.bag[level25][6] = 1;
  refusesUnchanged(s, () => equip(s, "warrior", level25, 6));
  equipBest(s);
  assert.deepEqual(s.heroes[0].gear[SWORD_SLOT], { kind: level10, tier: 1 });
  s.heroes[0].level = 25;
  equipBest(s);
  assert.deepEqual(s.heroes[0].gear[SWORD_SLOT], { kind: level25, tier: 6 });
  assert.equal(s.bag[level10][1], 1);
});

test("fusing dearer levels costs more and keeps the level", () => {
  const s = start();
  const last = kindOf(SWORD_SLOT, 6);
  s.bag[last][0] = 5;
  s.gold = 479;
  refusesUnchanged(s, () => fuse(s, last, 0, 0, false));
  s.gold = 480;
  fuse(s, last, 0, 0, false);
  assert.deepEqual([s.bag[last][1], s.gold], [1, 0]);
});

test("a hero takes a piece off, fights weaker without it and puts it back", () => {
  const s = start();
  unequip(s, "warrior", SWORD_SLOT);
  assert.equal(s.heroes[0].gear[SWORD_SLOT], undefined);
  assert.equal(s.bag[SWORD][0], 1);
  const { attack } = toFighter(s.heroes[0]);
  assert.ok(Math.abs(attack - 0.25 * 6) < 1e-9, "a espada vale três quartos do ataque, e o anel o resto");
  refusesUnchanged(s, () => unequip(s, "warrior", SWORD_SLOT));
  refusesUnchanged(s, () => unequip(s, "warrior", STAFF_SLOT));
  refusesUnchanged(s, () => unequip(s, "mage", STAFF_SLOT));
  equip(s, "warrior", SWORD, 0);
  assert.deepEqual([s.heroes[0].gear[SWORD_SLOT], s.bag[SWORD][0]], [{ kind: SWORD, tier: 0 }, 0]);
});

test("levels 1 and 10 fuse with three pieces, and the others still ask for five", () => {
  ITEM_LEVELS.forEach((level, rank) => {
    const kind = kindOf(SWORD_SLOT, rank), pieces = level <= 10 ? 3 : 5;
    const s = start();
    s.gold = 1e6;
    s.bag[kind][0] = pieces - 1;
    refusesUnchanged(s, () => fuse(s, kind, 0, 0, false));
    s.bag[kind][0] = pieces;
    fuse(s, kind, 0, 0, false);
    assert.equal(s.bag[kind][0], 0, `nível ${level}`);
  });
});

test("three commons of level 1 become one uncommon for 40 gold", () => {
  const s = start();
  s.bag[SWORD][0] = 3;
  s.gold = 40;
  s.pity[rankOf(SWORD)][0] = 100; // garante o acerto
  assert.deepEqual(fuse(s, SWORD, 0, 0, false), { made: 1, failed: 0, spent: 40 });
  assert.deepEqual([s.bag[SWORD][0], s.bag[SWORD][1], s.gold], [0, 1, 0]);
});

test("a failed fusion costs all the pieces and raises the next chance; success resets it", () => {
  const s = start();
  s.bag[SWORD][5] = 200;
  s.gold = 1e9;
  s.materials.scale = 1e6;
  let failures = 0;
  while (fuse(s, SWORD, 5, 0, false).failed) {
    failures++;
    assert.equal(s.pity[rankOf(SWORD)][5], failures * PITY_POINTS);
    assert.equal(s.bag[SWORD][5], 200 - failures * 3);
    assert.equal(s.gold, 1e9 - failures * 220_000);
  }
  assert.ok(failures > 0 && failures <= 25);
  assert.equal(s.pity[rankOf(SWORD)][5], 0);
  assert.equal(s.bag[SWORD][6], 1);
});

test("an experienced smith fuses better, up to a fifth of the chance", () => {
  const s = start();
  const chanceAt = (level: number) => { s.work.skills.forge.level = level; return fuseChance(s, SWORD, 5, 0); };
  assert.deepEqual([30, 31, 50, 90].map(chanceAt), [2, 2.02, 2.4, 2.4]);
});

test("high fusions also spend scales", () => {
  const s = start();
  Object.assign(s, { gold: 1e9 });
  s.bag[SWORD][3] = 30;
  s.materials.scale = 19;
  refusesUnchanged(s, () => fuse(s, SWORD, 3, 0, false));
  s.materials.scale = 48;
  const { made, failed } = fuse(s, SWORD, 3, 0, true);
  assert.deepEqual([made + failed, s.materials.scale], [2, 8]);
});

test("essence raises the chance by a tenth of itself per level, up to 100%", () => {
  const s = start();
  assert.equal(fuseChance(s, SWORD, 2, 0), 35);
  assert.equal(fuseChance(s, SWORD, 2, 2), 42);
  s.pity[rankOf(SWORD)][2] = 55;
  assert.equal(fuseChance(s, SWORD, 2, 4), 95);
  s.bag[SWORD][2] = 5;
  s.gold = 650;
  s.essence = 18;
  fuse(s, SWORD, 2, 2, false);
  assert.equal(s.essence, 0);
});

test("fusion refuses what it cannot do and changes nothing", () => {
  const s = start();
  s.bag[SWORD] = [5, 2, 5, 0, 0, 0, 9];
  s.gold = 39;
  refusesUnchanged(s, () => fuse(s, SWORD, 0, 0, false));
  s.gold = 1e9;
  refusesUnchanged(s, () => fuse(s, SWORD, 1, 0, false));
  refusesUnchanged(s, () => fuse(s, SWORD, 6, 0, false));
  refusesUnchanged(s, () => fuse(s, SWORD, 2, 1, false));
  for (const boost of [-1, 5, 0.5, NaN]) refusesUnchanged(s, () => fuse(s, SWORD, 0, boost, false));
});

test("fusing everything spends essence on each try and stops when it runs out", () => {
  const s = start();
  Object.assign(s, { gold: 1e6, essence: 2 });
  s.bag[SWORD][0] = 20;
  assert.deepEqual(fuse(s, SWORD, 0, 1, true), { made: 2, failed: 0, spent: 80 });
  assert.deepEqual([s.essence, s.bag[SWORD][0]], [0, 14]);
});

test("fusing everything stops when pieces or gold run out", () => {
  const s = start();
  s.bag[SWORD][0] = 11;
  s.gold = 1000;
  const first = fuse(s, SWORD, 0, 0, true);
  assert.deepEqual([first.made + first.failed, first.spent, s.bag[SWORD][0]], [3, 120, 2]);
  s.bag[SWORD][0] = 30;
  s.gold = 100;
  const second = fuse(s, SWORD, 0, 0, true);
  assert.deepEqual([second.made + second.failed, s.gold], [2, 20]);
});

test("uncommon fusion succeeds about 60% of the time", () => {
  const s = start();
  s.gold = 1e12;
  let made = 0;
  for (let i = 0; i < 20_000; i++) {
    s.bag[SWORD][1] = 5;
    s.pity[rankOf(SWORD)][1] = 0;
    made += fuse(s, SWORD, 1, 0, false).made;
  }
  assert.ok(made > 11_700 && made < 12_300, String(made));
});

test("failing with cheap pieces does not help the fusion of another item level", () => {
  const s = start();
  const high = kindOf(slotOf(SWORD), (rankOf(SWORD) + 3) as Rank);
  s.pity[rankOf(SWORD)][3] = 50;
  assert.deepEqual([fuseChance(s, SWORD, 3, 0), fuseChance(s, high, 3, 0)], [65, 15]);
});

test("the guarantee comes exactly after 5, 10, 15, 20, 20 and 25 misses", () => {
  const s = start();
  const misses = [0, 1, 2, 3, 4, 5].map((tier) => {
    let count = 0;
    while (fuseChance(s, SWORD, tier as Tier, 0) < 100) s.pity[rankOf(SWORD)][tier] = ++count * PITY_POINTS;
    return count;
  });
  assert.deepEqual(misses, [5, 10, 15, 20, 20, 25]);
});

test("common fusion offers three essence steps: 8, 13 and 20 points", () => {
  const s = start();
  assert.deepEqual([0, 1, 2, 3].map((boost) => fuseChance(s, SWORD, 0, boost)), [80, 88, 93, 100]);
  Object.assign(s, { gold: 1e6, essence: 100 });
  s.bag[SWORD][0] = 5;
  refusesUnchanged(s, () => fuse(s, SWORD, 0, 4, false));
});
