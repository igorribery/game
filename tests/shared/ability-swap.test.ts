// Trocar habilidades no meio da caçada: a onda em curso não muda e nenhuma recarga é ganha de graça.
import assert from "node:assert/strict";
import { test } from "node:test";
import { choicesOf, type AbilityId } from "../../shared/abilities.js";
import { advance } from "../../shared/advance.js";
import { forceOf, powerIn } from "../../shared/balance.js";
import { foeNow } from "../../shared/bosses.js";
import type { ClassId } from "../../shared/catalog.js";
import { fight, type CombatEvent } from "../../shared/combat.js";
import { FLOORS, HUNTS } from "../../shared/dungeons.js";
import { addHero, challengeBoss, fighters, RuleError, setAbility, setHunt, setTeam, startTraining, summonBoss, toFighter, type GameState } from "../../shared/state.js";
import { newGame } from "./plain.js";

function hunting(floor = 10): GameState {
  const s = newGame("warrior", 0, 7);
  for (const cls of ["priest", "mage"] as ClassId[]) addHero(s, cls);
  for (const hero of s.heroes) {
    hero.level = 50;
    for (const skill of Object.values(hero.skills)) skill.level = 60;
  }
  setTeam(s, ["warrior", "priest", "mage"], 0);
  s.cleared = Object.fromEntries(HUNTS.map(({ id }) => [id, FLOORS]));
  setHunt(s, "trolls", floor, true, 0);
  return s;
}
const heroOf = (s: GameState, cls: ClassId) => s.heroes.find((hero) => hero.cls === cls)!;
const readyOf = (s: GameState, cls: ClassId) => s.hunt.vitals[s.team.indexOf(cls)].ready;
/** Anda até a luta em curso acabar. Devolve quanto ela durou. */
function finishFight(s: GameState): number {
  const { clock } = s;
  for (let now = s.seenAt; s.clock === clock; ) advance(s, (now += 100));
  return (s.clock - clock) / 1000;
}
const near = (actual: number | undefined, expected: number) => assert.ok(Math.abs(actual! - expected) < 1e-6, `${actual} != ${expected}`);

test("a swap waits for the next wave of the same floor and does not change the one going on", () => {
  const plain = hunting(), swapped = structuredClone(plain);
  advance(plain, 1000);
  advance(swapped, 1000);
  setAbility(swapped, "mage", 0, "chain");
  assert.deepEqual(heroOf(swapped, "mage").abilities, heroOf(plain, "mage").abilities);
  assert.equal(finishFight(swapped), finishFight(plain));
  assert.deepEqual([swapped.seed, swapped.tally, swapped.hunt], [plain.seed, plain.tally, plain.hunt]);
  assert.deepEqual([swapped.hunt.floor, swapped.hunt.wave], [10, 1], "no mesmo andar, uma onda depois");
  assert.equal(heroOf(swapped, "mage").abilities[0], "chain");
  assert.equal(heroOf(swapped, "mage").nextAbilities, undefined);
});

test("nobody in a boss fight can swap, and a swap asked before it is already in use", () => {
  for (const begin of [
    (s: GameState) => { s.keys.trolls = 1; challengeBoss(s, "trolls", 1000); },
    (s: GameState) => { s.souls.fogo = 1e6; summonBoss(s, "ignivar", "easy", 1000); },
  ]) {
    const s = hunting();
    addHero(s, "druid");
    setAbility(s, "mage", 0, "chain");
    begin(s);
    assert.deepEqual([heroOf(s, "mage").abilities[0], heroOf(s, "mage").nextAbilities], ["chain", undefined]);
    const before = structuredClone(s);
    assert.throws(() => setAbility(s, "mage", 0, "meteor"), RuleError);
    assert.deepEqual(s, before);
    const spare = choicesOf("druid").find((id) => !heroOf(s, "druid").abilities.includes(id))!;
    setAbility(s, "druid", 0, spare); // quem ficou na vila troca na hora
    assert.equal(heroOf(s, "druid").abilities[0], spare);
    startTraining(s, 2000);
    setAbility(s, "mage", 0, "meteor");
    assert.equal(heroOf(s, "mage").abilities[0], "meteor");
  }
});

test("who enters starts with a full recharge, and who left comes back with what was missing", () => {
  // arrange
  const s = hunting();
  const [meteor, other] = heroOf(s, "mage").abilities as AbilityId[];
  setAbility(s, "mage", 0, "chain");
  finishFight(s);
  const left = readyOf(s, "mage")[meteor]!;
  assert.ok(left > 0, "foi usada na luta que acabou");
  // act: a próxima luta já é com a nova
  const force = forceOf(fighters(s), foeNow(s.hunt));
  const opening: CombatEvent[] = [];
  fight(force, s.hunt.floor, s.hunt.wave, { vitals: s.hunt.vitals, on: (event) => opening.push(event) });
  const wait = opening.find((event) => event.type === "recharge" && event.ability === "chain") as Extract<CombatEvent, { type: "recharge" }>;
  near(wait.seconds, powerIn(toFighter(heroOf(s, "mage")), "chain").cooldown);
  setAbility(s, "mage", 0, meteor);
  const seconds = finishFight(s);
  // assert
  assert.deepEqual(heroOf(s, "mage").abilities, [meteor, other]);
  near(readyOf(s, "mage")[meteor], Math.max(0, left - seconds));
});

test("undoing a swap before the fight ends leaves everything as it was", () => {
  const plain = hunting(), swapped = structuredClone(plain);
  const [first] = heroOf(swapped, "mage").abilities;
  setAbility(swapped, "mage", 0, "chain");
  setAbility(swapped, "mage", 0, first);
  assert.deepEqual(swapped, plain);
});

test("swapping the passive or the order keeps each recharge with its ability", () => {
  const s = hunting();
  setAbility(s, "warrior", 0, "lastStand");
  setAbility(s, "mage", 0, heroOf(s, "mage").abilities[1]);
  const plain = hunting();
  finishFight(s);
  finishFight(plain);
  assert.deepEqual(s.hunt.vitals, plain.hunt.vitals);
  assert.deepEqual(heroOf(s, "warrior").abilities, ["lastStand", "ironAura"]);
});

test("however much the player swaps, no recharge runs faster than the clock", () => {
  const s = hunting();
  let checked = 0, entered = 0;
  for (let turn = 0; turn < 300; turn++) {
    for (const [i, cls] of s.team.entries()) {
      const options = choicesOf(cls);
      setAbility(s, cls, turn % 2, options[(turn * 7 + i) % options.length]);
      if (turn % 3 === 0) setAbility(s, cls, (turn + 1) % 2, options[(turn + i) % options.length]);
    }
    const starts = structuredClone(s.hunt.vitals), fought = structuredClone(s.heroes);
    const spent = finishFight(s);
    if (!starts.length || !s.hunt.vitals.length) continue; // andar novo: todas começam prontas, como sempre
    for (const [i, cls] of s.team.entries()) {
      const fighter = toFighter(fought.find((hero) => hero.cls === cls)!);
      for (const [id, left] of Object.entries(s.hunt.vitals[i].ready) as [AbilityId, number][]) {
        const known = starts[i].ready[id];
        if (known === undefined) entered++;
        assert.ok(left >= (known ?? powerIn(fighter, id).cooldown) - spent - 1e-6, `${id} ganhou tempo`);
        checked++;
      }
    }
  }
  assert.ok(checked > 200 && entered > 20, `${checked} ${entered}`);
});

test("with the game open or closed, a swap gives the same result", () => {
  const open = hunting(), closed = structuredClone(open);
  for (const s of [open, closed]) setAbility(s, "mage", 1, "chain");
  for (let now = 1000; now <= 600_000; now += 1000) advance(open, now);
  advance(closed, 600_000);
  const facts = (s: GameState) => [s.seed, s.clock, s.hunt, s.gold, s.kills, s.heroes];
  assert.deepEqual(facts(open), facts(closed));
});

test("leaving the dungeon puts the pending swap to use at once", () => {
  const s = hunting();
  setAbility(s, "mage", 0, "chain");
  startTraining(s, 1000);
  assert.equal(heroOf(s, "mage").abilities[0], "chain");
  assert.equal(heroOf(s, "mage").nextAbilities, undefined);
});
