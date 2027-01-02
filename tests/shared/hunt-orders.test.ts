// Ordens do jogador no meio da caçada: nenhuma cura o time, apronta uma magia antes da hora ou refaz a luta em curso.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { AbilityId } from "../../shared/abilities.js";
import { advance } from "../../shared/advance.js";
import { MARCH_PART } from "../../shared/balance.js";
import type { ClassId } from "../../shared/catalog.js";
import { FLOORS, HUNTS, stagesOn, huntById } from "../../shared/dungeons.js";
import { equip, equipBest, fuse, unequip } from "../../shared/items.js";
import { mix } from "../../shared/mix.js";
import { refine, refineStored } from "../../shared/refine.js";
import { addHero, challengeBoss, drinkPotion, fightNow, heroOf, orderWait, RuleError, setAutoElixir, setAutoPotions, setHunt, setOrder, setTeam, startTraining, type GameState } from "../../shared/state.js";
import { toView } from "../../shared/view.js";
import { newGame } from "./plain.js";

const TRIO: ClassId[] = ["warrior", "priest", "mage"];

/** Trio que apanha no andar 10 das Trolls, no meio dele e no meio de uma luta. */
function hurt(seconds = 8): GameState {
  const s = newGame("warrior", 0, 7);
  for (const cls of ["priest", "mage", "druid", "archer"] as ClassId[]) addHero(s, cls);
  for (const hero of s.heroes) {
    hero.level = 40;
    for (const skill of Object.values(hero.skills)) skill.level = 50;
  }
  s.team = [...TRIO];
  s.cleared = Object.fromEntries(HUNTS.map(({ id }) => [id, FLOORS]));
  setHunt(s, "trolls", FLOORS, true, 0);
  let now = 0;
  while (s.hunt.wave < 2) advance(s, (now += 500));
  advance(s, s.clock + seconds * 1000);
  return s;
}
/** Como cada herói está neste instante da luta, contado pela regra e sem passar pela ordem. */
function rightNow(s: GameState) {
  const march = fightNow(s, -1).rest * MARCH_PART;
  return fightNow(s, (s.seenAt - s.clock) / 1000 - march).vitals;
}
const near = (actual: number, expected: number, what = "") => assert.ok(Math.abs(actual - expected) < 1e-6, `${what} ${actual} != ${expected}`);
/** Joga só até a luta em curso acabar. */
function finishFight(s: GameState): void {
  const { clock } = s;
  for (let now = s.seenAt; s.clock === clock; ) advance(s, (now += 100));
}

test("swapping a hero keeps the wave, and who stays keeps the life and the recharges of that moment", () => {
  const s = hurt();
  const { wave, floor } = s.hunt, [warrior, priest] = rightNow(s);
  assert.ok(warrior.life < 1, `${warrior.life}`);
  setTeam(s, ["warrior", "priest", "druid"], s.seenAt);
  assert.deepEqual([s.hunt.wave, s.hunt.floor, s.clock], [wave, floor, s.seenAt]);
  const at = (cls: ClassId) => s.hunt.vitals[s.team.indexOf(cls)];
  for (const [cls, before] of [["warrior", warrior], ["priest", priest]] as const) {
    near(at(cls).life, before.life, cls);
    for (const [id, left] of Object.entries(before.ready)) near(at(cls).ready[id as AbilityId]!, left, id);
  }
  assert.equal(at("druid").life, 1);
  const ready = Object.values(at("druid").ready);
  assert.ok(ready.length === 2 && ready.every((left) => left > 3), "quem entra espera a recarga inteira");
});

test("who leaves and comes back on the same floor is no better than when they left", () => {
  const s = hurt();
  const { life } = rightNow(s)[0];
  setTeam(s, ["archer", "priest", "mage"], s.seenAt);
  const { orderedAt } = s;
  delete s.orderedAt;
  setTeam(s, TRIO, s.seenAt + 1000);
  assert.ok(orderedAt !== undefined);
  near(s.hunt.vitals[s.team.indexOf("warrior")].life, life);
  assert.equal(s.hunt.bench?.warrior, undefined);
  assert.equal(s.hunt.bench?.archer, 1);
});

test("the end of the floor forgets who was hurt outside", () => {
  const s = hurt();
  setTeam(s, ["archer", "priest", "mage"], s.seenAt);
  assert.ok(s.hunt.bench?.warrior! < 1);
  while (s.hunt.wave > 0) finishFight(s);
  assert.equal(s.hunt.bench, undefined);
});

test("the team changes once a minute in the dungeon, order and heroes together, and freely in the village", () => {
  const s = hurt();
  const now = s.seenAt;
  setTeam(s, ["warrior", "priest", "druid"], now);
  const saved = structuredClone(s);
  for (const again of [() => setTeam(s, TRIO, now + 59_000), () => setOrder(s, [...s.team].reverse(), now + 59_000)]) assert.throws(again, RuleError);
  assert.deepEqual(s, saved);
  assert.equal(orderWait(s, now + 20_000), 40_000);
  setTeam(s, [...s.team], now + 1000); // o mesmo time não é troca
  assert.equal(s.orderedAt, now);
  startTraining(s, now + 2000);
  assert.equal(orderWait(s, now + 2000), 0);
  setTeam(s, TRIO, now + 2000);
  setTeam(s, ["warrior"], now + 2000);
  setHunt(s, "trolls", FLOORS, true, now + 3000);
  assert.ok(orderWait(s, now + 3000) > 0, "ir à vila não zera a espera");
});

test("swapping the order keeps the life of that moment, not of the start of the wave", () => {
  const s = hurt();
  while (rightNow(s)[0].life === s.hunt.vitals[0]?.life) advance(s, s.seenAt + 200); // até o da frente apanhar nesta onda
  const before = rightNow(s);
  setOrder(s, ["mage", "priest", "warrior"], s.seenAt);
  assert.deepEqual(s.hunt.vitals.map(({ life }) => life), [before[2].life, before[1].life, before[0].life]);
});

test("swapping the order during the boss does not heal the team", () => {
  const s = hurt();
  s.keys.trolls = 1;
  challengeBoss(s, "trolls", s.seenAt);
  advance(s, s.seenAt + 12_000);
  const before = rightNow(s);
  assert.ok(s.hunt.challenge && before[0].life < 1);
  setOrder(s, ["priest", "warrior", "mage"], s.seenAt);
  near(s.hunt.vitals[1].life, before[0].life);
  assert.equal(s.hunt.challenge, true);
});

test("locking the floor the team is on does not touch the fight", () => {
  const s = hurt(), plain = structuredClone(s);
  setHunt(s, "trolls", FLOORS, false, s.seenAt);
  assert.deepEqual(s, { ...plain, hunt: { ...plain.hunt, locked: false } });
});

test("starting a floor over brings the team full, as it does for the player who leaves and returns", () => {
  const s = hurt();
  startTraining(s, s.seenAt);
  setHunt(s, "trolls", FLOORS, true, s.seenAt + 1000);
  assert.deepEqual([s.hunt.wave, s.hunt.vitals, s.hunt.bench], [0, [], undefined]);
});

/** Muda algo no meio da luta. A luta tem de acabar igual a uma em que nada mudou, e a seguinte já usa a mudança. */
const CHANGES: [string, (s: GameState) => void, (s: GameState) => void][] = [
  ["taking a piece off", () => {}, (s) => { for (const slot of Object.keys(s.heroes[0].gear)) unequip(s, "warrior", Number(slot) as never); }],
  ["wearing a piece", (s) => { s.bag[s.heroes[0].gear[0]!.kind][5] = 1; }, (s) => equip(s, "warrior", s.heroes[0].gear[0]!.kind, 5)],
  ["wearing the best", (s) => { s.bag[s.heroes[0].gear[0]!.kind][5] = 1; }, (s) => equipBest(s)],
  ["refining a stored piece", (s) => { s.gold = 1e6; s.bag[0][0] = 1; }, (s) => { refineStored(s, { kind: 0, tier: 0 }); }],
  ["refining", (s) => { s.gold = 1e6; }, (s) => { for (let i = 0; i < 4; i++) refine(s, "warrior", 0); }],
  ["fusing", (s) => { s.gold = 1e6; s.bag[0][0] = 50; }, (s) => { fuse(s, 0, 0, 0, true); }],
  ["fusing random pieces", (s) => { s.gold = 1e6; s.bag[0][0] = 50; }, (s) => { mix(s, 0, [{ kind: 0, count: 3 }], 0, true); }],
  ["drinking a potion", (s) => { s.potions.attack_fisico_2 = 1; }, (s) => drinkPotion(s, "warrior", "attack_fisico_2")],
  ["turning automatic potions on", (s) => { s.potions.attack_fisico_2 = 1; }, (s) => setAutoPotions(s, "warrior", true)],
];
for (const [name, prepare, change] of CHANGES) {
  test(`${name} in the middle of a fight does not redo it`, () => {
    const plain = hurt();
    prepare(plain);
    const changed = structuredClone(plain);
    change(changed);
    assert.ok(changed.held);
    finishFight(plain);
    finishFight(changed);
    assert.equal(changed.clock, plain.clock);
    assert.deepEqual(changed.hunt, plain.hunt);
    assert.equal(changed.held, undefined);
    assert.ok(Object.values(heroOf(changed, "warrior").buffs).every(({ waits }) => !waits));
    if (!name.startsWith("fusing")) assert.notDeepEqual(fightNow(changed).damage, fightNow(plain).damage, "na próxima já vale");
  });
}

test("an elixir turned on in the middle of a fight counts from the next one, and the last fight of the floor waits", () => {
  const s = hurt();
  setHunt(s, "swamp", 1, true, s.seenAt);
  s.elixirs = { 9: 3 };
  s.hunt.shielded = false;
  const damage = fightNow(s).seconds;
  setAutoElixir(s, true);
  assert.deepEqual([s.hunt.shielded, s.elixirs[9], fightNow(s).seconds], [true, 2, damage]);
  const last = hurt();
  setHunt(last, "swamp", 1, true, last.seenAt);
  Object.assign(last, { elixirs: { 9: 3 } });
  Object.assign(last.hunt, { shielded: false, wave: stagesOn(huntById("swamp"), 1) });
  setAutoElixir(last, true);
  assert.deepEqual([last.hunt.shielded, last.elixirs[9]], [false, 3]);
});

test("however the player orders around, life never goes up and no recharge runs faster than the clock", () => {
  const s = hurt(3);
  const orders: ClassId[][] = [["priest", "warrior", "mage"], ["warrior", "priest", "druid"], ["archer", "priest", "druid"], TRIO];
  for (let turn = 0; turn < 60; turn++) {
    const before = new Map(rightNow(s).map((vital, i) => [s.team[i], vital]));
    const bench = { ...s.hunt.bench };
    delete s.orderedAt; // sem a espera, o pior caso
    const next = orders[turn % orders.length];
    if (next.every((cls) => s.team.includes(cls))) setOrder(s, next, s.seenAt);
    else setTeam(s, next, s.seenAt);
    for (const [i, cls] of s.team.entries()) {
      const { life, ready } = s.hunt.vitals[i];
      assert.ok(life <= (before.get(cls)?.life ?? bench[cls] ?? 1) + 1e-9, `${cls} se curou`);
      for (const [id, left] of Object.entries(ready) as [AbilityId, number][]) assert.ok(left >= (before.get(cls)?.ready[id] ?? 0) - 1e-9, `${id} ganhou tempo`);
    }
    advance(s, s.seenAt + 1500);
  }
});

test("the browser gets how the fight began, without the seed of its luck", () => {
  const s = hurt();
  unequip(s, "warrior", 0);
  const { held } = toView(s);
  assert.equal(held!.fighters.length, 3);
  assert.equal("seed" in held!, false);
});
