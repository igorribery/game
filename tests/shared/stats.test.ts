import assert from "node:assert/strict";
import { test } from "node:test";
import { attackOf, CLASS_IDS, damageShare, ELEMENTS, isTwoHanded, ITEM_LEVELS, kindOf, lifeShare, PIECES, PLACE_IDS, placeOf, rankOf, slotAt, slotOf, slotsOf } from "../../shared/catalog.js";
import { effectsOf, guardedBy, isElemental, STAT_IDS, STAT_LIMITS, statsOf, type StatId } from "../../shared/stats.js";

const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);
const named = (name: string) => PIECES.findIndex((piece) => piece.name === name);
const fullSet = (cls: (typeof CLASS_IDS)[number]) => effectsOf(slotsOf(cls).map((slot) => statsOf(kindOf(slot, 6), 6)));

test("there are 486 items, each with its own name", () => {
  assert.equal(PIECES.length, 486);
  assert.equal(new Set(PIECES.map(({ name }) => name)).size, 486);
  assert.deepEqual([...ITEM_LEVELS], [1, 10, 25, 40, 55, 70, 100, 150, 250]);
});

test("a new item level never moves the number of an old item", () => {
  const { slot, level } = PIECES[3 * 7 + 6];
  assert.deepEqual([slot, level], [3, 100]);
  PIECES.forEach((piece, kind) => assert.deepEqual([kindOf(piece.slot, rankOf(kind)), slotOf(kind), ITEM_LEVELS[rankOf(kind)]], [kind, piece.slot, piece.level]));
  assert.ok(PIECES.slice(0, 378).every((piece) => piece.level <= 100) && PIECES.slice(378).every((piece) => piece.level > 100));
});

test("each class fills the eight places once, and only the bows need both hands", () => {
  for (const cls of CLASS_IDS) {
    const places = slotsOf(cls).map(placeOf);
    assert.equal(new Set(places).size, places.length, cls);
    assert.equal(places.length, isTwoHanded(cls) ? PLACE_IDS.length - 1 : PLACE_IDS.length, cls);
  }
  assert.deepEqual(CLASS_IDS.filter(isTwoHanded), ["archer", "arbalist"]);
});

test("the pieces of a class split the whole damage and the whole life, and a two-handed weapon counts for both hands", () => {
  for (const cls of CLASS_IDS) for (const share of [damageShare, lifeShare]) near(slotsOf(cls).reduce((sum, slot) => sum + share(slot), 0), 1);
  const hands = (cls: "mage" | "archer") => damageShare(slotAt(cls, "weapon")!) + (slotAt(cls, "off") === null ? 0 : damageShare(slotAt(cls, "off")!));
  near(hands("mage"), hands("archer"));
});

test("a rare Arco do Falcão has the numbers of the design", () => {
  const bow = named("Arco do Falcão");
  assert.equal(PIECES[bow].level, 40);
  near(attackOf(bow, 2), 0.75 * 6 * Math.sqrt(40) * 1.45);
  near(statsOf(bow, 2).attackSpeed!, 36 * 0.42);
  near(statsOf(bow, 2).crit!, 17 * 0.42);
});

test("rarity improves every percentage, and the level of the item only changes which element it guards", () => {
  for (const cls of CLASS_IDS) for (const slot of slotsOf(cls)) for (const tier of [0, 1, 2, 3, 4, 5] as const) {
    const weak = statsOf(kindOf(slot, 2), tier), strong = statsOf(kindOf(slot, 2), (tier + 1) as 1);
    for (const id of Object.keys(weak) as StatId[]) assert.ok(strong[id]! > weak[id]!, id);
    const amounts = (rank: 0 | 2 | 3 | 6) => Object.entries(statsOf(kindOf(slot, rank), tier)).map(([id, value]) => [id in ELEMENTS ? "element" : id, value]);
    for (const rank of [0, 3, 6] as const) assert.deepEqual(amounts(rank), amounts(2));
  }
});

test("a perfect set leaves room for potions, buildings and skills", () => {
  const most: Partial<Record<StatId, number>> = { attackSpeed: 0.77, cooldown: 0.25, cast: 0.3, crit: 0.15, critDamage: 0.25, pierce: 0.31, armor: 0.4, all: 0.125, speed: 0.34 };
  for (const cls of CLASS_IDS) for (const [id, limit] of Object.entries(most) as [StatId, number][]) assert.ok((fullSet(cls)[id] ?? 0) <= limit + 1e-9, `${cls} ${id}`);
});

test("armor, legs and the warrior's shield guard one element each, and only the charm guards all six", () => {
  for (const cls of CLASS_IDS) {
    const giving = (test: (id: string) => boolean) => slotsOf(cls).filter((slot) => Object.keys(statsOf(kindOf(slot, 6), 6)).some(test)).map(placeOf).sort();
    assert.deepEqual(giving((id) => id in ELEMENTS), cls === "warrior" ? ["armor", "legs", "off"] : ["armor", "legs"], cls);
    assert.deepEqual(giving((id) => id === "all"), ["charm"], cls);
    const { armor, all } = fullSet(cls);
    assert.ok(all! >= 0.08 && armor! >= 0.18 && all! < armor!, cls);
  }
});

test("the element of a piece turns with its level: six levels in a row guard the six elements", () => {
  const armor = slotAt("warrior", "armor")!;
  assert.deepEqual([1, 2, 3].map((rank) => guardedBy(kindOf(armor, rank as 1))), ["gelo", "terra", "fogo"]);
  for (const cls of CLASS_IDS) for (const slot of slotsOf(cls).filter((slot) => guardedBy(kindOf(slot, 0)))) {
    assert.equal(new Set(([0, 1, 2, 3, 4, 5] as const).map((rank) => guardedBy(kindOf(slot, rank)))).size, 6, cls);
  }
  // No mesmo nível, cada peça guarda um elemento diferente.
  ITEM_LEVELS.forEach((_, rank) => {
    const elements = slotsOf("warrior").map((slot) => guardedBy(kindOf(slot, rank as 0))).filter((element) => element !== null);
    assert.equal(new Set(elements).size, 3, `nível ${ITEM_LEVELS[rank]}`);
  });
});

test("dressing for one element guards much more against it than the newest set does", () => {
  const armorFor = (cls: "warrior" | "mage", place: "armor" | "legs", rank: 1 | 4) => statsOf(kindOf(slotAt(cls, place)!, rank), 3);
  for (const cls of ["warrior", "mage"] as const) {
    const { gelo } = effectsOf([armorFor(cls, "armor", 1), armorFor(cls, "legs", 4)]);
    assert.ok(gelo! >= 0.15, `${cls} ${gelo}`);
  }
});

test("no attribute can reach 100% but attack speed, and elemental defense stops at 70%", () => {
  for (const id of STAT_IDS) assert.ok(STAT_LIMITS[id] <= (id === "attackSpeed" ? 1.8 : 0.7), id);
  for (const id of STAT_IDS.filter(isElemental)) assert.equal(STAT_LIMITS[id], 0.7, id);
});

test("attack speed is the mark of the archer", () => {
  for (const cls of CLASS_IDS) if (cls !== "archer") assert.ok(fullSet("archer").attackSpeed! >= 3 * (fullSet(cls).attackSpeed ?? 0), cls);
  assert.ok(slotsOf("archer").filter((slot) => statsOf(kindOf(slot, 6), 6).attackSpeed).length >= 5);
});

test("more points always give more, and never reach the limit", () => {
  for (const id of STAT_IDS) {
    let before = 0;
    for (const points of [1, 10, 40, 80, 160, 640, 1e5]) {
      const now = effectsOf([{ [id]: points / 2 }, { [id]: points / 2 }])[id]!;
      assert.ok(now > before && now < STAT_LIMITS[id], `${id} com ${points}`);
      before = now;
    }
  }
  near(effectsOf([{ cooldown: 40 }]).cooldown!, 0.2);
});

test("pieces twice as good as today's best still improve every attribute", () => {
  for (const cls of CLASS_IDS) {
    const pieces = slotsOf(cls).map((slot) => statsOf(kindOf(slot, 6), 6));
    const better = effectsOf([...pieces, ...pieces]);
    for (const [id, value] of Object.entries(fullSet(cls)) as [StatId, number][]) assert.ok(better[id]! >= 1.2 * value, `${cls} ${id}`);
  }
});

test("points against every element also count against each one", () => {
  const { fogo, all, gelo } = effectsOf([{ all: 8 }, { fogo: 13 }]);
  assert.equal(fogo, effectsOf([{ fogo: 21 }]).fogo);
  assert.deepEqual([all, gelo], [effectsOf([{ all: 8 }]).all, undefined]);
});

test("the boots of warrior, priest, mage and warlock give speed", () => {
  for (const cls of ["warrior", "priest", "mage", "warlock"] as const) {
    const boots = slotAt(cls, "boots")!;
    assert.equal(Math.round(statsOf(kindOf(boots, 6), 6).speed!), 40, cls);
  }
});
