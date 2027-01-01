import assert from "node:assert/strict";
import { test } from "node:test";
import { advance, BOSS_WORTH } from "../../shared/advance.js";
import { forceOf, mob, xpShare } from "../../shared/balance.js";
import { BOSS_EVERY, fight } from "../../shared/combat.js";
import { bossEssence, FLOORS, foeOf, HUNT_TYPES, huntById, HUNTS, powerOn } from "../../shared/dungeons.js";
import { openChests } from "../../shared/chests.js";
import { BOSS_STAGE } from "../../shared/waves.js";
import { challengeBoss, fighters, newGame, RuleError, setHunt, setTeam, startTraining, addHero, type GameState } from "../../shared/state.js";

const MINUTE = 60_000, HOUR = 60 * MINUTE;
const rats = huntById("rats");
const refuses = (fn: () => void) => assert.throws(fn, RuleError);

/** Trio forte o bastante para vencer o boss do Porão, com o andar 10 vencido e `keys` chaves. */
function ready(keys = 1, level = 60): GameState {
  const s = newGame("warrior", 0, 7);
  s.heroes[0].level = 35;
  addHero(s, "mage");
  addHero(s, "archer");
  for (const h of s.heroes) {
    h.level = level;
    for (const skill of Object.values(h.skills)) skill.level = 60;
  }
  setTeam(s, ["warrior", "mage", "archer"], 0);
  delete s.orderedAt; // o time foi montado há tempo
  s.cleared = { rats: FLOORS };
  if (keys) s.keys = { rats: keys };
  return s;
}

/** Joga até a luta do boss acabar. */
function fightOut(s: GameState) {
  const before = { kills: s.kills, essence: s.essence, gold: s.gold, xp: s.heroes.map((h) => h.xp), materials: { ...s.materials } };
  while (s.hunt.challenge) advance(s, s.seenAt + 1000);
  return before;
}

test("the boss asks for floor 10 and a key, and refusing changes nothing", () => {
  for (const s of [ready(0), Object.assign(ready(), { cleared: { rats: 9 } })]) {
    const before = structuredClone(s);
    refuses(() => challengeBoss(s, "rats", 0));
    assert.deepEqual(s, before);
  }
  refuses(() => challengeBoss(ready(), "nowhere" as never, 0));
  refuses(() => challengeBoss(ready(1, 1), "trolls", 0));
});

test("a second order during the fight spends no other key", () => {
  const s = ready(2);
  challengeBoss(s, "rats", 0);
  refuses(() => challengeBoss(s, "rats", 0));
  assert.deepEqual([s.keys.rats, s.hunt.floor, s.hunt.challenge], [1, FLOORS, true]);
});

test("a beaten boss pays XP, gold, essence and a chest with one rare or better piece, and the group goes back to floor 10", () => {
  const s = ready();
  challengeBoss(s, "rats", 0);
  const before = fightOut(s);
  assert.equal(s.bag.flat().reduce((a, b) => a + b), 0, "a peça espera no baú");
  openChests(s, { all: true });
  const byTier = s.bag[0].map((_, tier) => s.bag.reduce((sum, row) => sum + row[tier], 0));
  assert.deepEqual([byTier.slice(0, 2), byTier.reduce((a, b) => a + b)], [[0, 0], 1]);
  assert.deepEqual([s.essence - before.essence, s.slain.rats, s.kills - before.kills], [bossEssence(rats), 1, 1]);
  const { xp, gold } = mob(powerOn(rats, FLOORS));
  const pays = HUNT_TYPES[rats.type];
  assert.equal(s.gold - before.gold, gold * BOSS_WORTH * pays.gold);
  assert.ok(s.heroes.every((h, i) => h.xp !== before.xp[i]));
  assert.ok(s.tally!.xp >= xp * BOSS_WORTH * pays.xp * xpShare(3));
  assert.deepEqual(s.materials, before.materials);
  assert.deepEqual([s.hunt.floor, s.hunt.wave, s.hunt.vitals, s.keys.rats], [FLOORS, 0, [], undefined]);
});

test("a lost boss keeps the key spent", () => {
  const s = ready(1, 1);
  s.heroes.forEach((h) => Object.values(h.skills).forEach((skill) => { skill.level = 10; }));
  setTeam(s, ["warrior"], 0); // sozinho, no nível 1
  challengeBoss(s, "rats", 0);
  const before = fightOut(s);
  assert.deepEqual([s.essence, s.slain.rats, s.keys.rats, s.kills], [before.essence, undefined, undefined, before.kills]);
});

test("closing the game during the boss ends it once, the same as watching", () => {
  const away = ready(), watching = ready();
  for (const s of [away, watching]) challengeBoss(s, "rats", 0);
  advance(away, HOUR);
  for (let t = 1000; t <= HOUR; t += 1000) advance(watching, t);
  assert.deepEqual({ ...watching, chest: null }, { ...away, chest: null });
  assert.deepEqual([away.slain.rats, away.chest!.slain, away.chest!.essence], [1, 1, bossEssence(rats)]);
});

test("leaving, changing the team or the dungeon abandons the boss without returning the key", () => {
  for (const leave of [
    (s: GameState) => startTraining(s, 0),
    (s: GameState) => setTeam(s, ["warrior", "mage"], 0),
    (s: GameState) => setHunt(s, "rats", 1, false, 0),
  ]) {
    const s = ready();
    challengeBoss(s, "rats", 0);
    leave(s);
    assert.deepEqual([s.hunt.challenge, s.keys.rats, s.essence], [false, undefined, 0]);
    advance(s, HOUR);
    assert.equal(s.slain.rats, undefined);
  }
});

test("keys drop from the dungeon's monsters and are told in the report", () => {
  const s = ready(0);
  setHunt(s, "rats", FLOORS, true, 0);
  let found = 0;
  for (let i = 1; i <= 4; i++) found += advance(s, i * 12 * HOUR).keys.rats ?? 0;
  assert.ok(found > 0);
  assert.equal(s.keys.rats, found);
  assert.deepEqual(HUNTS.filter(({ id }) => id !== "rats" && s.keys[id]), []);
});

test("the boss of the first dungeon hurts a fresh team, and the team still wins", () => {
  // Nível 8 com as peças do começo: antes, a frente nunca saía de 85% da vida.
  const s = ready(1, 8);
  for (const { skills } of s.heroes) for (const skill of Object.values(skills)) skill.level = 17;
  const lives: number[] = [], blows: number[] = [];
  const { win } = fight(forceOf(fighters(s), foeOf(rats, FLOORS)), FLOORS, BOSS_STAGE, { on: (event) => {
    if (event.type !== "mobs") return;
    lives.push(event.hits[0].life);
    blows.push(event.at);
  } });
  assert.ok(win);
  assert.ok(Math.min(...lives) < 0.7, `${Math.min(...lives)}`);
  assert.ok(blows.slice(1).every((at, i) => at - blows[i] >= BOSS_EVERY - 1e-9));
});
