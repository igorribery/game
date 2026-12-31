// As habilidades dos bosses: o que cada uma faz com o time, e o limite de tempo da luta.
import assert from "node:assert/strict";
import { test } from "node:test";
import { forceOf, type Fighter } from "../../shared/balance.js";
import { FURY, furyAt, MAX_SUMMONS, secondsOf, SKILL_FIRST, SUMMONED, type BossSkillId } from "../../shared/boss-skills.js";
import { BOSS_IDS, bossFoe, LORD } from "../../shared/bosses.js";
import { CLASSES, type ClassId } from "../../shared/catalog.js";
import { fight, type CombatEvent } from "../../shared/combat.js";
import { foeOf, HUNTS, huntById } from "../../shared/dungeons.js";
import { BOSS_STAGE, CAPTAIN_STAGE } from "../../shared/waves.js";

const hero = (cls: ClassId, more: Partial<Fighter> = {}): Fighter =>
  ({ cls, level: 60, attack: 300, health: 2500, skills: Object.fromEntries(CLASSES[cls].skills.map((id) => [id, 60])), ...more });
const TEAM = [hero("warrior"), hero("mage"), hero("priest")];

/** Um boss com uma habilidade só, para medir cada uma. */
function against(skill: BossSkillId | null, team = TEAM, might = 0, stage = BOSS_STAGE) {
  const foe = foeOf(huntById("frozenPass"), 10), events: CombatEvent[] = [];
  const result = fight(forceOf(team, { ...foe, boss: { skills: skill ? [skill] : [], might, hp: 1, atk: 0.2 } }), 10, stage, { on: (event) => events.push(event) });
  const used = events.filter((event) => event.type === "boss");
  return { ...result, events, used, during: (seconds: number) => events.filter(({ at, type }) => at > SKILL_FIRST && at < SKILL_FIRST + seconds && type !== "boss") };
}
const acts = (events: readonly CombatEvent[], ...types: CombatEvent["type"][]) => events.filter(({ type }) => types.includes(type));

test("every boss has skills, and the floor chief has none", () => {
  for (const hunt of HUNTS) assert.equal(foeOf(hunt, 10).boss!.skills.length, 2, hunt.id);
  for (const id of BOSS_IDS) assert.equal(new Set(bossFoe(id, "easy").boss!.skills).size, id === LORD ? 4 : 3, id);
  assert.equal(against("stun", TEAM, 0, CAPTAIN_STAGE).used.length, 0);
});

test("the durations go from 3 to 5 and from 10 to 20 seconds", () => {
  assert.deepEqual([secondsOf("stun", 0), secondsOf("stun", 1), secondsOf("silence", 0), secondsOf("silence", 1)], [3, 5, 10, 20]);
});

test("a stunned team does nothing until it wakes up", () => {
  const { used, during } = against("stun");
  assert.deepEqual(used[0].heroes.map(({ lasts }) => lasts), [3, 3, 3]);
  assert.deepEqual(acts(during(3), "hit", "spell", "cast", "aura", "heal"), []);
  assert.ok(acts(during(4), "hit", "spell", "cast").length > 0);
});

test("a silenced team only strikes", () => {
  const { during } = against("silence");
  assert.deepEqual(acts(during(10), "spell", "cast", "aura"), []);
  assert.ok(acts(during(10), "hit").length > 5);
});

test("a pushed team is out of reach while it runs back, and nobody arrives before the front", () => {
  const { used, during } = against("push");
  const [front, ...others] = used[0].heroes.map(({ lasts }) => lasts);
  assert.ok(others.every((lasts) => lasts >= front));
  assert.deepEqual(acts(during(front), "hit", "spell", "mobs"), []);
});

test("a hero that suffers nothing also ignores the boss skills", () => {
  const { used, events } = against("stun", [hero("warrior", { abilities: ["bulwark", "whirl"] }), hero("mage")]);
  const shields = events.flatMap((event) => (event.type === "aura" && event.effect === "immune" ? [[event.at, event.at + event.lasts]] : []));
  for (const { at, heroes } of used) {
    assert.equal(heroes.some(({ hero: id }) => id === 0), !shields.some(([from, until]) => from <= at && at < until));
  }
});

test("the called monsters fall before the boss, or with it, and only come a few times", () => {
  const { used, events, win } = against("summon");
  assert.ok(win && used.length >= 1 && used.length <= MAX_SUMMONS);
  assert.ok(used.every(({ called }) => called.length === SUMMONED));
  const kills = acts(events, "kill") as Extract<CombatEvent, { type: "kill" }>[];
  assert.equal(new Set(kills.map(({ mob }) => mob)).size, kills.length);
  assert.equal(kills.length, 1 + used.length * SUMMONED);
  assert.ok(!acts(events, "hit").some((event) => event.type === "hit" && event.mob === 0 && event.at > used[0].at && event.at < kills[SUMMONED - 1].at));
});

test("no fight goes on forever: after five minutes the boss hits harder and harder", () => {
  assert.deepEqual([furyAt(0), furyAt(FURY.after), furyAt(FURY.after + 2 * FURY.every)], [1, 1, 3]);
  const weak = TEAM.map((one) => ({ ...one, attack: 1, health: 60_000 }));
  assert.ok(against(null, weak, 0).seconds < 3600);
});
