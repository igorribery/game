import assert from "node:assert/strict";
import { test } from "node:test";
import { CLASS_IDS, slotsOf } from "../../shared/catalog.js";
import { huntById, HUNTS, stagesOn } from "../../shared/dungeons.js";
import { ABILITIES, type AbilityId } from "../../shared/abilities.js";
import { crown, fighters, newGame, newHunt, newRuler, nextHunt, newKingdom, nextRandom, RuleError, setAbility, setFocus, setHunt, setOrder, setTeam, startTraining, addHero, emptyItems, type Hunt } from "../../shared/state.js";
import { advance } from "../../shared/advance.js";

const NOW = 1_000_000;
const start = () => newGame("warrior", NOW, 42);
const refuses = (fn: () => void) => assert.throws(fn, RuleError);

/** Uma peça Comum de nível 1 em cada espaço. */
const commons = (cls: "warrior" | "mage") => Object.fromEntries(slotsOf(cls).map((slot) => [slot, { kind: slot * 7, tier: 0 }]));

test("a new game starts with one common-geared hero on floor 1", () => {
  const s = start();
  assert.equal(s.heroes.length, 1);
  assert.deepEqual(s.heroes[0], { cls: "warrior", level: 1, xp: 0, skills: { attack: { level: 10, points: 0 }, defense: { level: 10, points: 0 }, resistance: { level: 10, points: 0 } }, focus: null, wand: null, charges: {}, gear: commons("warrior"), abilities: ["whirl", "ironAura"], buffs: {}, autoPotions: false });
  assert.deepEqual(s.team, ["warrior"]);
  assert.deepEqual(s.hunt, { id: "rats", floor: 1, home: 1, locked: false, wave: 0, vitals: [], wins: 0, need: 1, falls: 0, shielded: false, challenge: false });
  assert.equal(s.record, 1);
  assert.equal(s.bag.flat().reduce((a, b) => a + b, 0), 0);
  const [{ stats, attack, health, ...fighter }] = fighters(s);
  assert.ok(Math.abs(attack - 6) < 1e-9 && Math.abs(health - 46) < 1e-9);
  assert.deepEqual(fighter, { cls: "warrior", level: 1, skills: { attack: 10, defense: 10, resistance: 10 }, abilities: ["whirl", "ironAura"] });
  assert.ok(Math.abs(stats!.armor! - (0.6 * 16.8) / (16.8 + 60)) < 1e-9);
});

test("a hero who arrives starts at level 1, with the lowest attack skill of the group", () => {
  const s = start();
  s.heroes[0].skills = { attack: { level: 44, points: 3 }, defense: { level: 31, points: 0 }, resistance: { level: 12, points: 0 } };
  addHero(s, "mage");
  assert.equal(s.heroes[1].level, 1);
  assert.deepEqual(s.heroes[1].skills, { fire: { level: 44, points: 0 }, lightning: { level: 44, points: 0 } });
  assert.deepEqual(s.heroes[1].gear, commons("mage"));
  assert.deepEqual(s.team, ["warrior"]);
  refuses(() => addHero(s, "mage"));
});

test("a new kingdom has the seven vocations at once, with the classic trio in the team", () => {
  const s = newKingdom(0, 1);
  assert.deepEqual(s.heroes.map((h) => [h.cls, h.level]), CLASS_IDS.map((cls) => [cls, 1]));
  assert.deepEqual(s.team, ["warrior", "priest", "mage"]);
});

test("a new kingdom stays idle until the player picks what to do", () => {
  const s = newKingdom(0, 1);
  const report = advance(s, 3_600_000);
  assert.equal(s.activity, "idle");
  assert.deepEqual([report.kills, report.trainingSeconds, s.chest], [0, 0, null]);
  assert.deepEqual(s.heroes, newKingdom(0, 1).heroes);
  setHunt(s, "rats", 1, false, 3_600_000);
  assert.equal(s.activity, "dungeon");
});

test("a hero focuses only on skills of the vocation", () => {
  const s = start();
  setFocus(s, "warrior", "defense");
  assert.equal(s.heroes[0].focus, "defense");
  refuses(() => setFocus(s, "warrior", "fire"));
  refuses(() => setFocus(s, "warrior", undefined as never));
  refuses(() => setFocus(s, "mage", "fire"));
  assert.equal(s.heroes[0].focus, "defense");
  setFocus(s, "warrior", null);
  assert.equal(s.heroes[0].focus, null);
});

test("a hero takes two among its four abilities and its passive, never the same one twice", () => {
  const s = start();
  const [hero] = s.heroes;
  startTraining(s, NOW);
  setAbility(s, "warrior", 1, "warAura");
  assert.deepEqual(hero.abilities, ["whirl", "warAura"]);
  setAbility(s, "warrior", 0, "warAura");
  assert.deepEqual(hero.abilities, ["warAura", "whirl"], "as duas trocam de lugar");
  setAbility(s, "warrior", 0, "warAura");
  assert.deepEqual(hero.abilities, ["warAura", "whirl"]);
  setAbility(s, "warrior", 1, "lastStand");
  assert.deepEqual(hero.abilities, ["warAura", "lastStand"], "a passiva ocupa um lugar");
  setAbility(s, "warrior", 1, "whirl");
  refuses(() => setAbility(s, "warrior", 0, "manaShield"));
  refuses(() => setAbility(s, "warrior", 0, "meteor"));
  refuses(() => setAbility(s, "mage", 0, "meteor"));
  refuses(() => setAbility(s, "warrior", 2, "bulwark"));
  refuses(() => setAbility(s, "warrior", -1, "bulwark"));
  for (const wrong of ["toString", "", null, 1, undefined]) refuses(() => setAbility(s, "warrior", 0, wrong as any));
  assert.deepEqual(hero.abilities, ["warAura", "whirl"]);
});

test("in the dungeon the swap is only noted for the next fight", () => {
  const s = start();
  s.heroes[0].level = 35;
  addHero(s, "mage");
  setAbility(s, "warrior", 0, "bulwark");
  assert.deepEqual([s.heroes[0].abilities, s.heroes[0].nextAbilities], [["whirl", "ironAura"], ["bulwark", "ironAura"]]);
  const spare = (Object.keys(ABILITIES) as AbilityId[]).find((id) => ABILITIES[id].cls === "mage" && !s.heroes[1].abilities.includes(id))!;
  setAbility(s, "mage", 0, spare); // quem ficou na vila troca na hora
  assert.equal(s.heroes[1].abilities[0], spare);
  startTraining(s, NOW);
  assert.deepEqual([s.heroes[0].abilities, s.heroes[0].nextAbilities], [["bulwark", "ironAura"], undefined]);
});

test("the team has one to three different unlocked heroes", () => {
  const s = start();
  s.heroes[0].level = 35;
  for (const cls of ["mage", "druid", "archer"] as const) addHero(s, cls);
  refuses(() => setTeam(s, [], NOW));
  refuses(() => setTeam(s, ["mage", "mage"], NOW));
  refuses(() => setTeam(s, ["warrior", "mage", "druid", "archer"], NOW));
  refuses(() => setTeam(start(), ["mage"], NOW));
  setTeam(s, ["mage", "warrior", "druid"], NOW + 5);
  assert.deepEqual(s.team, ["warrior", "druid", "mage"]);
});

test("a hunt needs a minimum level and an existing floor", () => {
  const s = start();
  s.cleared = { rats: 8, ossuary: 8 };
  refuses(() => setHunt(s, "ossuary", 1, false, NOW));
  s.heroes[0].level = 8;
  for (const floor of [0, -1, 1.5, 10, NaN]) refuses(() => setHunt(s, "rats", floor, false, NOW));
  refuses(() => setHunt(s, "trolls", 1, false, NOW));
  refuses(() => setHunt(s, "nowhere" as never, 1, false, NOW));
  setHunt(s, "ossuary", 9, true, NOW);
  assert.deepEqual(s.hunt, newHunt("ossuary", 9, true));
});

test("whoever already hunts somewhere may stay there below the minimum level", () => {
  const s = start();
  s.hunt.id = "dragons";
  setHunt(s, "dragons", 1, true, NOW);
  assert.equal(s.hunt.locked, true);
});

test("entering the dungeon again or leaving it restarts the floor", () => {
  for (const change of [
    (s: ReturnType<typeof start>) => setHunt(s, "rats", 1, false, NOW + 7000),
    (s: ReturnType<typeof start>) => startTraining(s, NOW + 7000),
  ]) {
    const s = start();
    Object.assign(s.hunt, { wave: 3, vitals: [{ life: 0.4, ready: {} }], wins: 2, need: 3, falls: 1 });
    change(s);
    assert.equal(s.clock, NOW + 7000);
    assert.deepEqual(s.hunt, newHunt("rats", 1));
  }
});

test("random numbers repeat for the same seed and spread evenly", () => {
  const a = start(), b = start();
  const values = Array.from({ length: 10_000 }, () => nextRandom(a));
  assert.deepEqual(values.slice(0, 5), Array.from({ length: 5 }, () => nextRandom(b)));
  assert.ok(values.every((v) => v >= 0 && v < 1));
  const mean = values.reduce((x, y) => x + y, 0) / values.length;
  assert.ok(mean > 0.49 && mean < 0.51);
});

test("the group trains or hunts, one at a time", () => {
  const s = start();
  assert.equal(s.activity, "dungeon");
  startTraining(s, NOW);
  assert.equal(s.activity, "training");
  const before = structuredClone(s);
  startTraining(s, NOW + 500);
  assert.deepEqual(s, before, "sair quando a luta já acabou não é erro e não muda nada");
  setHunt(s, "rats", 1, false, NOW);
  assert.equal(s.activity, "dungeon");
});

const HURT = [{ life: 0.5, ready: {} }];
const play = (hunt: Hunt, ...results: boolean[]): Hunt => results.reduce((now, win) => nextHunt(now, win, HURT), hunt);
/** Vence as ondas e o capitão do andar em que o grupo estiver. */
const clear = (hunt: Hunt, times = 1): Hunt => {
  let now = hunt;
  for (let i = 0; i < times; i++) now = play(now, ...Array<boolean>(stagesOn(huntById(now.id), now.floor) + 1).fill(true));
  return now;
};

test("the waves lead to the captain, who opens the next floor", () => {
  const hunt = newHunt("rats", 9);
  assert.deepEqual(play(hunt, true, true), { ...hunt, wave: 2, vitals: HURT });
  const waves = stagesOn(huntById("rats"), 9);
  assert.equal(play(hunt, ...Array<boolean>(waves).fill(true)).wave, waves);
  assert.deepEqual(clear(hunt), { ...hunt, floor: 10 });
  assert.equal(clear(hunt, 3).floor, 10, "o 10 é o último");
  assert.deepEqual(hunt, newHunt("rats", 9), "the hunt received is not changed");
});

test("three falls in a row drop a floor, and three captains bring the group back", () => {
  const hunt = newHunt("rats", 8);
  assert.deepEqual(play(hunt, true, false), { ...hunt, falls: 1 });
  assert.equal(clear(play(hunt, false, false)).floor, 9);
  const below = play(hunt, false, false, false);
  assert.deepEqual([below.floor, below.need, below.falls], [7, 3, 0]);
  assert.equal(clear(below, 2).floor, 7);
  assert.deepEqual([clear(below, 3)].map((h) => [h.floor, h.need]), [[8, 1]]);
  assert.equal(play(newHunt("rats", 1), false, false, false, false).floor, 1);
});

test("a locked group repeats its floor, and climbs back to it after falling", () => {
  assert.equal(clear(newHunt("rats", 10, true), 2).floor, 10);
  assert.equal(clear(play(newHunt("rats", 10, true), false, false, false), 4).floor, 10);
});

test("the ruler has a look and a plain name, chosen once", () => {
  assert.deepEqual(newRuler("queen", "  Maria José 2 "), { look: "queen", name: "Maria José 2" });
  for (const name of ["", "a", "a".repeat(17), "<b>oi</b>", "a  b", "x\ny", "&amp;", null, 7, {}]) refuses(() => newRuler("king", name as string));
  refuses(() => newRuler("wizard" as never, "Igor"));
  const s = start();
  crown(s, "king", "Igor");
  assert.equal(s.ruler!.name, "Igor");
  refuses(() => crown(s, "queen", "Outra"));
});

test("the player picks who goes in front, once a minute, and life follows each hero", () => {
  const s = start();
  addHero(s, "mage");
  setTeam(s, ["mage", "warrior"], NOW);
  delete s.orderedAt;
  assert.deepEqual(s.team, ["warrior", "mage"]);
  s.hunt.vitals = [{ life: 0.9, ready: {} }, { life: 0.4, ready: {} }];
  setOrder(s, ["mage", "warrior"], NOW + 1000);
  assert.deepEqual(s.team, ["mage", "warrior"]);
  assert.deepEqual(s.hunt.vitals.map(({ life }) => life), [0.4, 0.9]);
  assert.deepEqual(fighters(s).map(({ cls }) => cls), ["mage", "warrior"]);
  refuses(() => setOrder(s, ["warrior", "mage"], NOW + 60_000));
  refuses(() => setOrder(s, ["mage"], NOW + 90_000));
  setOrder(s, ["warrior", "mage"], NOW + 61_000);
  assert.deepEqual(s.team, ["warrior", "mage"]);
});

test("the analyzer counts since the group entered the dungeon", () => {
  const s = start();
  advance(s, NOW + 120_000);
  assert.ok(s.tally!.seconds > 0 && s.tally!.kills === s.kills && s.tally!.gold === s.gold && s.tally!.xp > 0);
  setHunt(s, "rats", 1, true, NOW + 120_000);
  assert.ok(s.tally!.kills > 0, "changing floor or lock keeps the count");
  const { kills } = s.tally!;
  startTraining(s, NOW + 121_000);
  setHunt(s, "rats", 1, false, NOW + 122_000);
  assert.equal(s.tally!.kills, kills, "leaving and coming back keeps the count");
});

test("changing the team keeps the count, and what the hero who left did stays in it", () => {
  // arrange
  const state = start();
  addHero(state, "mage");
  advance(state, NOW + 10 * 60_000);
  const before = structuredClone(state.tally!);
  assert.ok(before.heroes!.warrior!.xp > 0 && before.damage.warrior! > 0);
  // act
  setTeam(state, ["mage"], NOW + 10 * 60_000);
  advance(state, NOW + 20 * 60_000);
  // assert
  const { damage, heroes, seconds, kills } = state.tally!;
  assert.deepEqual([damage.warrior, heroes!.warrior], [before.damage.warrior, before.heroes!.warrior]);
  assert.ok(seconds > before.seconds && kills >= before.kills);
  assert.ok(Math.abs(heroes!.mage!.seconds - (seconds - before.seconds)) < 1e-6, "the newcomer's pace counts only the time it fought");
});

test("another dungeon starts the count over", () => {
  const s = start();
  advance(s, NOW + 120_000);
  startTraining(s, NOW + 121_000);
  const other = HUNTS.find(({ id, level }) => id !== "rats" && level === 1)!;
  setHunt(s, other.id, 1, false, NOW + 122_000);
  assert.equal(s.tally, undefined);
});

test("a count from before each hero's share starts from the team's average", () => {
  const s = start();
  s.tally = { seconds: 100, kills: 1, gold: 0, xp: 50, damage: { warrior: 10 }, items: emptyItems(), materials: {}, keys: 0 };
  advance(s, NOW + 60_000);
  assert.ok(Math.abs(s.tally!.heroes!.warrior!.seconds - s.tally!.seconds) < 1e-6 && Math.abs(s.tally!.heroes!.warrior!.xp - s.tally!.xp) < 1e-6);
});
