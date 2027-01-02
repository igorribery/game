import assert from "node:assert/strict";
import { test } from "node:test";
import { ABILITIES, abilitiesOf, choicesOf, isPassive, startingAbilities, type ChoiceId, type Loadout } from "../../shared/abilities.js";
import { PASSIVES, type PassiveId } from "../../shared/passives.js";
import { damage, effectAt, foesAt, forceOf, life, mob, NEUTRAL, powerIn, passiveAt, rhythmOf, steadyEffectAt, type Fighter , HEAL_CAPS } from "../../shared/balance.js";
import { CLASS_IDS, CLASSES, type ClassId, type Foe } from "../../shared/catalog.js";
import { AREA_EVERY, clearFloor, fight, maxFloor, maxFloorOf, type CombatEvent, type Vital } from "../../shared/combat.js";
import { CAPTAIN_STAGE, isRanged, ROLES, waveAt, wavesOf } from "../../shared/waves.js";
import type { Stats } from "../../shared/stats.js";

/** Um conjunto do nível do herói: `gear` é o multiplicador da raridade. */
const gearOf = (level: number, gear: number) => ({ attack: 6 * Math.sqrt(level) * gear, health: (40 + 6 * level) * gear });
const fighter = (cls: ClassId, stats: Stats = {}, level = 50, skill = 60, gear = 1.45): Fighter => ({
  cls, level, ...gearOf(level, gear), stats, skills: Object.fromEntries(CLASSES[cls].skills.map((id) => [id, skill])),
});
/** Como os heróis chegam, com as recargas na ordem das habilidades que eles lançam. */
interface Start { life: number; ready: number[] }
const arriving = (team: readonly Fighter[], starts: readonly Start[]): Vital[] => starts.map(({ life: part, ready }, i) => {
  const cast = (team[i].abilities ?? startingAbilities(team[i].cls)).filter((id) => !isPassive(id));
  return { life: part, ready: Object.fromEntries(cast.map((id, slot) => [id, ready[slot] ?? 0])) };
});
const AREA: Foe = { ...NEUTRAL, area: 0.35 };
const near = (actual: number, expected: number, tolerance = 1e-9) => assert.ok(Math.abs(actual - expected) <= tolerance * Math.abs(expected), `${actual} != ${expected}`);
function eventsOf(team: Fighter[], floor: number, foe = NEUTRAL, stage = 0, roll?: () => number): CombatEvent[] {
  const events: CombatEvent[] = [];
  fight(forceOf(team, foe), floor, stage, { on: (event) => events.push(event), roll });
  return events;
}
const only = <T extends CombatEvent["type"]>(events: CombatEvent[], type: T) => events.filter((e): e is Extract<CombatEvent, { type: T }> => e.type === type);

test("blows and abilities are parts of the same base damage", () => {
  for (const cls of CLASS_IDS) {
    const hero = fighter(cls);
    const base = ((27 + 15 * Math.sqrt(50) + 60 ** 2 / 16 + hero.attack) * CLASSES[cls].damage) / 1.025;
    const { hit, every } = rhythmOf(hero, CLASSES[cls].skills[0]);
    near(hit / every, base * CLASSES[cls].hits);
    for (const id of abilitiesOf(cls)) assert.ok(Math.abs(powerIn(hero, id).hit - base * (ABILITIES[id].hit ?? 0)) < 1e-9, id);
  }
});

test("a long fight deals what the formula says", () => {
  for (const cls of CLASS_IDS) {
    const hero = fighter(cls);
    const sturdy = { ...forceOf([hero]), foeDefense: 0 };
    sturdy.strikers = sturdy.strikers.map((s) => ({ ...s, maxLife: 1e12 }));
    let dealt = 0;
    const { seconds } = fight(sturdy, 150, CAPTAIN_STAGE, { on: (e) => { if (e.type === "hit") dealt += e.amount; if (e.type === "spell" || e.type === "burn") dealt += e.hits[0].amount; } });
    near(dealt / (seconds - 3), damage(hero), 0.07); // a fórmula não conta uma habilidade esperando a outra
  }
});

test("a healer who cannot hurt the monster loses instead of fighting forever", () => {
  const light: Foe = { ...NEUTRAL, attack: "luz", takes: { trevas: 1.2, luz: 0 } };
  assert.equal(fight(forceOf([fighter("priest")], light), 1).win, false);
  assert.equal(maxFloor([fighter("priest")], light), 0);
  assert.ok(maxFloor([fighter("priest"), fighter("warrior")], light) > 0);
});

test("a hero casting does not strike", () => {
  const events = eventsOf([fighter("mage")], 60, NEUTRAL, CAPTAIN_STAGE);
  const casts = only(events, "cast");
  assert.ok(casts.length > 0);
  for (const { at, lasts } of casts) assert.equal(only(events, "hit").filter((hit) => hit.at > at && hit.at < at + lasts).length, 0);
});

test("haste of each kind speeds up what it says", () => {
  const [plain] = forceOf([fighter("mage")]).strikers;
  const [quick] = forceOf([fighter("mage", { attackSpeed: 0.25, cooldown: 0.2, cast: 0.25, crit: 0.1, critDamage: 0.2 })]).strikers;
  near(quick.every, plain.every / 1.25);
  near(quick.powers[0].cooldown, plain.powers[0].cooldown * 0.8);
  near(quick.powers[0].cast, plain.powers[0].cast * 0.75);
  near(quick.crit, 0.15);
  near(quick.critPower, 1.7);
  near(quick.hit, plain.hit);
});

test("each hero walks at his own pace", () => {
  const [archer, mage] = forceOf([fighter("archer"), fighter("mage")]).strikers;
  near(archer.walk, 3 / 1.15);
  near(mage.walk, 3 / 0.9);
  near(forceOf([fighter("warrior", { speed: 0.3 })]).strikers[0].walk, 2.1);
});

/** Quando o herói faz a primeira coisa na luta. */
const firstAct = (events: CombatEvent[], hero: number): number =>
  Math.min(...events.flatMap((e) => ((e.type === "hit" || e.type === "cast" || e.type === "spell") && e.hero === hero ? [e.at] : [])));

test("a slow hero joins late and loses his blows", () => {
  const events = eventsOf([fighter("warrior"), fighter("mage")], 60, NEUTRAL, CAPTAIN_STAGE);
  const [late] = only(events, "late");
  assert.equal(late.hero, 1);
  near(late.seconds, 3 / 0.9 - 3);
  assert.ok(firstAct(events, 1) >= late.seconds - 1e-9);
});

test("a fast hero never passes the front one", () => {
  assert.deepEqual(only(eventsOf([fighter("warrior"), fighter("archer")], 60), "late"), []);
});

test("monsters ignore who has not arrived, even with the front one down", () => {
  const events: CombatEvent[] = [];
  const team = [fighter("warrior"), fighter("mage", { speed: -3 })];
  const result = fight(forceOf(team), 60, CAPTAIN_STAGE, { vitals: arriving(team, [{ life: 0.001, ready: READY }, { life: 1, ready: READY }]), on: (e) => events.push(e) });
  const [{ seconds }] = only(events, "late");
  assert.ok(only(events, "fall").some((e) => e.hero === 0 && e.at < seconds));
  assert.ok(only(events, "mobs").every((e) => e.at >= seconds || e.hits[0].hero === 0));
  assert.ok(result.seconds > seconds);
});

test("common blows hit only the front, and the area attack reaches everyone", () => {
  const team = [fighter("warrior"), fighter("archer"), fighter("mage")];
  const attacks = only(eventsOf(team, 60, AREA, CAPTAIN_STAGE), "mobs");
  attacks.forEach(({ area, hits }, i) => {
    assert.equal(area, (i + 1) % AREA_EVERY === 0);
    assert.equal(hits[0].hero, 0);
    if (!area) assert.equal(hits.length, 1);
  });
  assert.ok(attacks.some(({ hits }) => hits.length === 3));
  assert.ok(only(eventsOf(team, 60, NEUTRAL, CAPTAIN_STAGE), "mobs").every(({ area, hits }) => !area && hits.length === 1));
});

test("empty places weigh on the front, and a full group feels nothing", () => {
  const swept = (team: Fighter[]) => {
    const { hits } = only(eventsOf(team, 60, AREA, CAPTAIN_STAGE), "mobs")[AREA_EVERY - 1];
    const plain = only(eventsOf(team, 60, NEUTRAL, CAPTAIN_STAGE), "mobs")[AREA_EVERY - 1];
    return hits[0].amount / plain.hits[0].amount;
  };
  near(swept([fighter("warrior")]), 1 + 0.35 * 3);
  near(swept([fighter("warrior"), fighter("mage")]), 1 + 0.35 * 1.5);
  near(swept([fighter("warrior"), fighter("mage"), fighter("druid")]), 1);
});

test("when the front falls the next hero takes its place, and the fight ends with the last one", () => {
  const events = eventsOf([fighter("warrior"), fighter("mage"), fighter("druid")], 200);
  assert.deepEqual(only(events, "fall").map(({ hero }) => hero), [0, 1, 2]);
  const [first] = only(events, "fall");
  assert.ok(only(events, "mobs").filter(({ at }) => at > first.at).every(({ hits }) => hits.every(({ hero }) => hero !== 0)));
  assert.ok([...only(events, "hit"), ...only(events, "cast")].every(({ hero, at }) => hero !== 0 || at <= first.at));
  assert.equal(events.at(-1)!.type, "fall");
});

test("a fallen hero stays down for the next fight of the floor", () => {
  const team = [fighter("warrior"), fighter("mage")], force = forceOf(team);
  const events: CombatEvent[] = [];
  const { vitals } = fight(force, 10, 1, { vitals: arriving(team, [{ life: 0, ready: [0, 0] }, { life: 1, ready: [0, 0] }]), on: (e) => events.push(e) });
  assert.equal(vitals[0].life, 0);
  assert.ok(only(events, "hit").every(({ hero }) => hero === 1));
});

test("the passive healing goes to the most wounded and never brings back the fallen", () => {
  const team = [fighter("warrior"), armed("warlock", "vampiricTouch", "plague"), fighter("mage")], force = forceOf(team);
  const heals: number[] = [];
  const start = arriving(team, [{ life: 0.9, ready: [9, 9] }, { life: 0, ready: [9, 9] }, { life: 0.3, ready: [9, 9] }]);
  fight(force, 40, CAPTAIN_STAGE, { vitals: start, on: (e) => { if (e.type === "heal") heals.push(e.target); } });
  assert.deepEqual(heals, [], "o Mago das Trevas caiu e não cura");
  start[1].life = 1;
  fight(force, 20, CAPTAIN_STAGE, { vitals: start, on: (e) => { if (e.type === "heal") heals.push(e.target); } });
  assert.equal(heals[0], 2);
});

test("life and recharge carry over between the fights of a floor", () => {
  const team = [fighter("warrior")], force = forceOf(team);
  let vitals: Vital[] = [];
  let life = 1;
  for (let stage = 0; stage <= wavesOf(30).length; stage++) {
    ({ vitals } = fight(force, 30, stage, { vitals }));
    assert.ok(vitals[0].life <= life, `stage ${stage}`);
    life = vitals[0].life;
  }
  assert.ok(life < 1, "o dano de uma luta chega na seguinte");
  assert.ok(fight(force, 30, 0, { vitals: arriving(team, [{ life: 1, ready: [0, 0] }]) }).seconds < fight(force, 30, 0, { vitals: arriving(team, [{ life: 1, ready: [60, 60] }]) }).seconds);
});

test("criticals happen as often as the chance says, and the average matches", () => {
  let seed = 1;
  const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const hero = fighter("archer", { crit: 0.25 });
  const hits = Array.from({ length: 60 }, () => only(eventsOf([hero], 70, NEUTRAL, CAPTAIN_STAGE, roll), "hit")).flat();
  const rate = hits.filter(({ crit }) => crit).length / hits.length;
  assert.ok(Math.abs(rate - 0.3) < 0.04, String(rate));
});

test("the last floor in sequence is where the first wing stops the group", () => {
  const team = [fighter("warrior"), fighter("mage")];
  const wings = [NEUTRAL, { ...NEUTRAL, attack: "luz", area: 0.5 }, AREA] as Foe[];
  const best = maxFloorOf(team, wings);
  const wins = (floor: number) => clearFloor(forceOf(team, wings[Math.floor((floor - 1) / 5) % 3]), floor).win;
  for (let floor = 1; floor <= best; floor++) assert.ok(wins(floor), String(floor));
  assert.equal(wins(best + 1), false);
  assert.equal(maxFloor([{ ...fighter("mage", {}, 1, 1, 0.01) }]), 0);
});

test("a hopeless fight ends, and time counts the walk", () => {
  const lost = fight(forceOf([fighter("mage")]), 300);
  assert.equal(lost.win, false);
  assert.ok(lost.seconds > 3 && Number.isFinite(lost.seconds));
});

/** Um andar e uma onda que tenham a função pedida. */
function stageWith(role: "shooter" | "caster", from = 50): [floor: number, stage: number] {
  for (let floor = from; ; floor++) for (let stage = 0; stage < wavesOf(floor).length; stage++) if (waveAt(floor, stage).includes(role)) return [floor, stage];
}

test("shooters spare the front and take turns on the back row", () => {
  const [floor, stage] = stageWith("shooter");
  const team = [fighter("warrior"), fighter("mage"), fighter("druid")];
  const shots = only(eventsOf(team, floor, AREA, stage), "shots").flatMap((e) => e.shots);
  assert.ok(shots.length > 0);
  assert.ok(shots.every(({ hero }) => hero > 0));
  const alone = only(eventsOf([fighter("warrior")], floor, AREA, stage), "shots").flatMap((e) => e.shots);
  assert.ok(alone.length > 0 && alone.every(({ hero }) => hero === 0));
});

test("only waves with a caster attack everyone, and killing it stops the area", () => {
  const team = [fighter("warrior"), fighter("mage"), fighter("druid")];
  for (let floor = 50; floor < 60; floor++) wavesOf(floor).forEach((wave, stage) => {
    const events = eventsOf(team, floor, AREA, stage);
    const caster = wave.indexOf("caster");
    const dead = only(events, "kill").find(({ mob }) => mob === caster)?.at ?? Infinity;
    for (const { at, area } of only(events, "mobs")) if (area) assert.ok(caster >= 0 && at <= dead);
  });
  const [floor, stage] = stageWith("caster", 85);
  assert.ok(only(eventsOf(team, floor, AREA, stage), "mobs").some(({ area }) => area));
});

test("monsters keep the life and the strength of their role", () => {
  const [floor, stage] = stageWith("shooter");
  const units = foesAt(floor, stage, { foeDefense: 0, foeArea: 0.35, pattern: 0, curve: { start: 1, step: 1 } });
  const { hp, atk } = mob(floor);
  for (const unit of units) assert.deepEqual([unit.hp, unit.atk], [hp * ROLES[unit.role].hp, atk * ROLES[unit.role].atk]);
});

// ---------- habilidades ----------
const armed = (cls: ClassId, ...abilities: ChoiceId[]): Fighter => ({ ...fighter(cls), abilities: abilities as Loadout });
/** As recargas prontas ou longe de ficar: só a habilidade testada entra na luta. */
const READY = [0, 999];
const run = (team: Fighter[], floor: number, stage: number, starts: Start[], foe = NEUTRAL) => {
  const events: CombatEvent[] = [];
  const result = fight(forceOf(team, foe), floor, stage, { vitals: arriving(team, starts), on: (e) => events.push(e) });
  return { ...result, events };
};
/** A parte da força cheia no herói dos testes: nível 50, maestria 60. */
const s60 = steadyEffectAt(50, 60);
const passive60 = (id: PassiveId) => passiveAt(id, 50, 60);

test("every hero has four abilities and one passive of the vocation, and brings two of the five", () => {
  for (const cls of CLASS_IDS) {
    const count = cls === "priest" ? 5 : 4; // o Toque de Luz é a quinta dela
    assert.equal(abilitiesOf(cls).length, count, cls);
    assert.deepEqual(startingAbilities(cls), abilitiesOf(cls).slice(0, 2));
    const [passive, ...more] = choicesOf(cls).filter(isPassive);
    assert.deepEqual([PASSIVES[passive].cls, more.length, choicesOf(cls).length], [cls, 0, count + 1]);
    for (const id of abilitiesOf(cls)) assert.ok(CLASSES[cls].skills.includes(ABILITIES[id].skill), id);
  }
});

test("only the chosen abilities are used", () => {
  const { events } = run([armed("mage", "chain", "combustion")], 60, CAPTAIN_STAGE, []);
  assert.deepEqual(new Set(only(events, "spell").map((e) => e.ability)), new Set(["chain", "combustion"]));
});

/** Maior e menor golpe comum do herói, e o que o chefe tira dele com e sem proteção. */
const spread = (amounts: number[]) => Math.max(...amounts) / Math.min(...amounts);
const hitsOf = (events: CombatEvent[], hero: number) => only(events, "hit").filter((e) => e.hero === hero).map(({ amount }) => amount);

test("the warrior's auras are only his", () => {
  const vitals = [{ life: 1, ready: READY }, { life: 1, ready: [999, 999] }];
  const guarded = run([armed("warrior", "ironAura", "whirl"), fighter("mage")], 60, CAPTAIN_STAGE, vitals).events;
  const { part, seconds } = ABILITIES.ironAura.ownGuard!;
  assert.deepEqual(only(guarded, "aura")[0].heroes, [0]);
  const blows = only(guarded, "mobs");
  near(blows[0].hits[0].amount / blows.find(({ at }) => at > seconds + 1)!.hits[0].amount, 1 - part * s60);
  const strong = run([armed("warrior", "warAura", "whirl"), fighter("mage")], 60, CAPTAIN_STAGE, vitals).events;
  near(spread(hitsOf(strong, 0)), 1 + ABILITIES.warAura.ownDamage!.part * s60);
  near(spread(hitsOf(strong, 1)), 1);
});

test("only the priest strengthens the team", () => {
  for (const [id, { cls, teamGuard, healAll }] of Object.entries(ABILITIES)) if (teamGuard || healAll) assert.equal(cls, "priest", id);
  for (const { cls, blessing } of Object.values(PASSIVES)) assert.equal(Boolean(blessing), cls === "priest", cls);
  const { events } = run([fighter("warrior"), armed("priest", "aegis", "judgment"), fighter("mage")], 60, CAPTAIN_STAGE, [{ life: 1, ready: [999, 999] }, { life: 1, ready: READY }, { life: 1, ready: [999, 999] }]);
  assert.deepEqual(only(events, "aura")[0].heroes, [0, 1, 2]);
});

test("a passive is worth nothing until it takes one of the two places", () => {
  const passives = Object.entries(PASSIVES) as [keyof typeof PASSIVES, (typeof PASSIVES)[keyof typeof PASSIVES]][];
  for (const [id, { cls }] of passives) {
    const [first] = abilitiesOf(cls);
    const [without] = forceOf([fighter(cls)]).strikers;
    assert.deepEqual([without.passive, without.powers.length], [{}, 2], cls);
    for (const pair of [[id, first], [first, id]] as const) {
      const [striker] = forceOf([armed(cls, ...pair)]).strikers;
      assert.deepEqual(striker.passive, passive60(id), cls);
      assert.deepEqual(striker.powers.map((power) => power.id), [first], cls);
    }
  }
});

test("each passive does what it says", () => {
  const idle = { life: 1, ready: [999] };
  const boss = only(run([armed("arbalist", "bossHunt", "piercing")], 40, CAPTAIN_STAGE, [idle]).events, "hit")[0].amount;
  const wave = only(run([armed("arbalist", "bossHunt", "piercing")], 40, 0, [idle]).events, "hit")[0].amount;
  near(boss / wave, 1 + passive60("bossHunt").bossDamage!);

  const own = only(run([armed("druid", "livingBark", "quake")], 30, CAPTAIN_STAGE, [{ life: 0.5, ready: [999] }]).events, "heal")[0];
  near(own.amount / life(fighter("druid")), passive60("livingBark").regen! * 2);

  const blowAt = (part: number) => only(run([armed("warrior", "whirl", "lastStand")], 40, CAPTAIN_STAGE, [{ life: part, ready: [999] }]).events, "mobs")[0].hits[0].amount;
  near(blowAt(0.4) / blowAt(1), 1 - passive60("lastStand").lastStand!.guard);

  const shielded = (part: number) => only(run([armed("mage", "manaShield", "chain")], 40, CAPTAIN_STAGE, [{ life: part, ready: [999] }]).events, "mobs")[0].hits[0].amount;
  near(shielded(1) / shielded(0.4), 1 - passive60("manaShield").manaShield!.guard);
});

test("the living wall waits for danger and then nothing hurts for a few seconds", () => {
  const team = [armed("warrior", "bulwark", "whirl")];
  assert.equal(only(run(team, 20, 0, [{ life: 1, ready: READY }]).events, "aura").length, 0);
  const { events } = run(team, 60, CAPTAIN_STAGE, [{ life: 0.4, ready: READY }]);
  const [wall] = only(events, "aura");
  const lasts = ABILITIES.bulwark.immune! * s60;
  assert.equal(wall.effect, "immune");
  near(wall.lasts, lasts);
  const blows = only(events, "mobs");
  assert.ok(blows.filter(({ at }) => at < wall.at + lasts).every(({ hits }) => hits[0].amount === 0));
  assert.ok(blows.some(({ at, hits }) => at > wall.at + lasts && hits[0].amount > 0));
});

test("the stunned do not attack, and the boss shakes it off in half the time", () => {
  const { events } = run([armed("druid", "quake", "spikes")], 40, 0, [{ life: 1, ready: READY }]);
  const [stun] = only(events, "curse");
  const until = stun.at + ABILITIES.quake.stun!.seconds * s60;
  assert.equal(stun.mobs.length + only(events, "kill").filter(({ at }) => at <= stun.at).length, waveAt(40, 0, 0, false).length);
  assert.equal(only(events, "mobs").filter(({ at }) => at > stun.at && at < until).length, 0);
  const [onBoss] = only(run([armed("druid", "quake", "spikes")], 40, CAPTAIN_STAGE, [{ life: 1, ready: READY }]).events, "curse");
  near(onBoss.mobs[0].lasts, (ABILITIES.quake.stun!.seconds * s60) / 2);
});

test("an area ability reaches only the group of its target, near or far, and the wide ones reach the whole wave", () => {
  const areas = CLASS_IDS.flatMap(abilitiesOf).filter((id) => ABILITIES[id].splash);
  assert.deepEqual(areas.filter((id) => ABILITIES[id].wide), ["chain", "blizzard", "weakness", "elvenFlash", "piercing"]);
  for (const id of areas) {
    const { cls, wide } = ABILITIES[id];
    const other = abilitiesOf(cls).find((one) => one !== id)!;
    let near = 0, far = 0, mixed = 0;
    for (let stage = 0; stage < wavesOf(40, 0, true).length; stage++) {
      const roles = waveAt(40, stage, 0, true), dead = new Set<number>();
      const events = run([armed(cls, id, other)], 40, stage, [{ life: 1, ready: [0, 999] }], AREA).events;
      for (const event of events) {
        if (event.type === "kill") dead.add(event.mob);
        if (event.type !== "spell" || event.ability !== id) continue;
        const main = isRanged(roles[event.mob]);
        const reached = roles.flatMap((role, mob) => (!dead.has(mob) && (wide || isRanged(role) === main) ? [mob] : []));
        assert.deepEqual(event.hits.map(({ mob }) => mob).sort(), reached, `${id} etapa ${stage}`);
        main ? far++ : near++;
        if (roles.some((role, mob) => !dead.has(mob) && isRanged(role) !== main)) mixed++;
      }
      for (const { mobs } of only(events, "curse").filter(({ ability }) => ability === id)) {
        if (!wide) assert.equal(new Set(mobs.map(({ mob }) => isRanged(roles[mob]))).size, 1, id);
      }
    }
    assert.ok(near > 0 && mixed > 0, `${id}: ${near} de perto, ${far} de longe, ${mixed} em onda mista`);
  }
});

test("slowed monsters deal less damage", () => {
  const { events } = run([armed("druid", "blizzard", "spikes")], 60, CAPTAIN_STAGE, [{ life: 1, ready: READY }]);
  const [slow] = only(events, "curse");
  const blows = only(events, "mobs");
  const { part, seconds } = ABILITIES.blizzard.slow!;
  near(blows.find(({ at }) => at > slow.at)!.hits[0].amount / blows.find(({ at }) => at > slow.at + seconds)!.hits[0].amount, 1 - part * s60);
});

test("fire keeps burning once per second after the blow", () => {
  const { events } = run([armed("mage", "combustion", "chain")], 55, CAPTAIN_STAGE, [{ life: 1, ready: READY }]);
  const [spell] = only(events, "spell");
  const ticks = only(events, "burn").slice(0, ABILITIES.combustion.burn!.seconds);
  ticks.forEach(({ at }, i) => near(at, spell.at + i + 1));
  near(ticks.length * ticks[0].hits[0].amount / spell.hits[0].amount, (ABILITIES.combustion.burn!.hit * 6) / ABILITIES.combustion.hit!);
});

test("the vital light heals only the archer at each arrow, even when he is full and another is hurt", () => {
  const team = [fighter("warrior"), armed("archer", "vitalLight", "rapidFire")];
  const idle = [999, 999];
  const { events } = run(team, 20, CAPTAIN_STAGE, [{ life: 0.3, ready: idle }, { life: 0.999, ready: idle }]);
  const heals = only(events, "heal"), stolen = PASSIVES.vitalLight.steal! * effectAt(50, 60) * life(team[1]);
  assert.ok(heals.length > 0);
  assert.ok(heals.every(({ hero, target }) => hero === 1 && target === 1), "nunca cura outro herói");
  for (const { at } of heals) assert.ok(only(events, "hit").some((hit) => hit.hero === 1 && hit.at === at), "só na hora da flecha");
  assert.ok(heals.every(({ amount }) => amount <= stolen + 1e-9));
  const hurt = run(team, 20, CAPTAIN_STAGE, [{ life: 1, ready: idle }, { life: 0.5, ready: idle }]);
  near(only(hurt.events, "heal")[0].amount, stolen);
});

test("the dark siphon gives life back to the whole team", () => {
  const team = [fighter("warrior"), armed("warlock", "siphon", "bloodPact"), fighter("mage")];
  const { events } = run(team, 20, CAPTAIN_STAGE, [{ life: 0.5, ready: [999, 999] }, { life: 0.5, ready: [0, 999] }, { life: 0.5, ready: [999, 999] }]);
  const heals = only(events, "heal").filter(({ ability }) => ability === "siphon").slice(0, 3);
  assert.deepEqual(heals.map(({ target }) => target), [0, 1, 2]);
  heals.forEach(({ amount }, i) => near(amount, ABILITIES.siphon.drain! * s60 * life(team[i])));
});

test("the meteor starts during the walk and lands early", () => {
  const team = [armed("mage", "meteor", "chain")], force = forceOf(team);
  const { vitals } = fight(force, 20, 0, { vitals: arriving(team, [{ life: 1, ready: [0.5, 999] }]) });
  assert.ok(vitals[0].ready.meteor! > 0, "acabou de ser usado");
  const casts: number[] = [];
  fight(force, 20, 1, { vitals: arriving(team, [{ life: 1, ready: [-1.8, 999] }]), on: (e) => { if (e.type === "spell" && e.ability === "meteor") casts.push(e.at); } });
  near(casts[0], ABILITIES.meteor.cast - 1.8);
});

test("the team heal waits for the wounded, and resurrection lifts the fallen into the line", () => {
  const team = [fighter("warrior"), armed("priest", "mending", "resurrection"), fighter("mage")];
  const idle = [999, 999];
  const healthy = run(team, 10, 0, [{ life: 1, ready: idle }, { life: 1, ready: READY }, { life: 1, ready: idle }]);
  assert.equal(only(healthy.events, "heal").filter((e) => e.ability).length, 0);
  const { events } = run(team, 40, CAPTAIN_STAGE, [{ life: 0, ready: idle }, { life: 1, ready: [999, 0] }, { life: 1, ready: idle }]);
  const [raised] = only(events, "revive");
  assert.equal(raised.target, 0);
  near(raised.life, Math.min(HEAL_CAPS.revive, powerIn(team[1], "resurrection").revive / life(team[0])));
  assert.equal(only(events, "mobs").find(({ at }) => at > raised.at)!.hits[0].hero, 0, "volta para a frente");
});

test("the blood pact costs life and is not signed by the wounded", () => {
  const team = [armed("warlock", "bloodPact", "plague")];
  const [paid] = only(run(team, 40, CAPTAIN_STAGE, [{ life: 1, ready: READY }]).events, "pay");
  near(paid.life, 1 - ABILITIES.bloodPact.cost!);
  assert.equal(only(run(team, 200, CAPTAIN_STAGE, [{ life: 0.4, ready: READY }]).events, "pay").length, 0);
});

test("nobody wastes an ability on a monster immune to it", () => {
  const { events } = run([armed("mage", "meteor", "chain")], 40, CAPTAIN_STAGE, [], { ...NEUTRAL, takes: { raio: 1.2, fogo: 0 } });
  assert.ok(only(events, "spell").length > 0 && only(events, "spell").every((e) => e.ability === "chain"));
});

test("rapid fire shortens the time between blows", () => {
  const { events } = run([armed("archer", "rapidFire", "arrowRain")], 90, CAPTAIN_STAGE, [{ life: 1, ready: READY }]);
  const [first, second] = only(events, "hit");
  const { part } = ABILITIES.rapidFire.ownHaste!;
  near(second.at - first.at, 1 / (1.2 * (1 + part * s60)));
});

test("the finisher hurts more whoever is almost dead", () => {
  const { events } = run([armed("arbalist", "finisher", "explosive")], 36, CAPTAIN_STAGE, [{ life: 1, ready: [0, 9999] }]);
  const shots = only(events, "spell").filter((e) => e.hits[0].hp > 0).map((e) => e.hits[0].amount);
  near(Math.max(...shots) / shots[0], ABILITIES.finisher.execute!.times);
});

// ---------- quem ataca de longe ----------
const rangedIn = (floor: number, stage: number): number => waveAt(floor, stage).filter((role) => role === "shooter" || role === "caster").length;
function stageRanged(count: number): [floor: number, stage: number] {
  for (let floor = 9; ; floor++) for (let stage = 0; stage < wavesOf(floor).length; stage++) if (rangedIn(floor, stage) >= count) return [floor, stage];
}

test("the warrior walks to who attacks from range before hitting them, and the next one is closer", () => {
  const [floor, stage] = stageRanged(2);
  const events = eventsOf([armed("warrior", "lastStand")], floor, AREA, stage); // sem golpe em área, um alvo de cada vez
  const walks = only(events, "approach");
  assert.deepEqual(walks.map((e) => e.seconds), [1, 0.3]);
  for (const walk of walks) assert.ok(only(events, "hit").filter((e) => e.mob === walk.mob).every((e) => e.at >= walk.at + walk.seconds - 1e-9));
});

test("ranged heroes do not walk to anyone", () => {
  const [floor, stage] = stageRanged(1);
  assert.deepEqual(only(eventsOf([fighter("mage"), fighter("archer")], floor, AREA, stage), "approach"), []);
});

// ---------- Toque de Luz ----------
/** Sacerdote pronta para curar, atrás de um Guerreiro que não usa nada. */
const healed = (vitals: Vital[], priest = armed("priest", "lightTouch", "blessing"), tank = armed("warrior", "lastStand")) => {
  const events: CombatEvent[] = [];
  fight(forceOf([tank, priest]), 60, CAPTAIN_STAGE, { vitals: arriving([tank, priest], vitals), on: (e) => events.push(e) });
  return events;
};
const touches = (events: CombatEvent[]) => only(events, "heal").filter((e) => e.ability === "lightTouch");
const full = { life: 1, ready: READY };

test("the light touch heals the front hero the instant he is hit", () => {
  const events = healed([full, full]);
  const [blow] = only(events, "mobs");
  const [touch] = touches(events);
  assert.equal(touch.target, 0);
  assert.equal(touch.at, blow.at);
});

test("with the front hero full it heals the most wounded", () => {
  const [touch] = touches(healed([full, { life: 0.5, ready: [0, 999] }]));
  assert.equal(touch.target, 1);
});

test("the light touch is not spent when nobody is hurt, and waits for the priest to arrive", () => {
  const events = healed([full, { life: 1, ready: READY }], armed("priest", "lightTouch", "blessing"), armed("warrior", "lastStand"));
  assert.ok(touches(events).every((e) => e.at >= only(events, "mobs")[0].at));
  const [late] = only(events, "late");
  assert.ok(touches(healed([{ life: 0.5, ready: READY }, full])).every((e) => e.at >= late.seconds - 1e-9));
});

test("it works while the priest is casting and does not stop the cast", () => {
  const events = healed([full, { life: 1, ready: [0, 0] }], armed("priest", "lightTouch", "judgment"));
  const casting = only(events, "cast").filter((e) => e.ability === "judgment");
  const during = touches(events).filter((t) => casting.some((c) => t.at > c.at && t.at < c.at + c.lasts));
  const released = only(events, "spell").filter((e) => e.ability === "judgment");
  assert.ok(touches(events).length > 0);
  if (during.length) assert.ok(released.length > 0);
});

test("luz curativa has no cast", () => {
  assert.equal(ABILITIES.mending.cast, 0);
});

test("the fight says how much damage each hero dealt, without counting overkill", () => {
  const team = [fighter("warrior"), fighter("mage"), fighter("druid")];
  const { win, damage: dealt } = fight(forceOf(team, AREA), 50);
  const total = foesAt(50, 0, forceOf(team, AREA)).reduce((sum, { hp }) => sum + hp, 0);
  assert.ok(win && dealt.length === 3 && dealt.every((amount) => amount > 0), String(dealt));
  near(dealt.reduce((sum, amount) => sum + amount, 0), total, 1e-6);
});

test("every floor starts with all heroes at full life and every ability ready", () => {
  // arrange
  const force = forceOf([fighter("warrior"), fighter("mage"), fighter("druid")], AREA);
  const events: CombatEvent[] = [];
  // act
  fight(force, 5, 0, { on: (event) => events.push(event) });
  const opening = only(events, "recharge").filter(({ at }) => at === 0).slice(0, 6);
  // assert
  assert.equal(opening.length, 6);
  assert.deepEqual(opening.map(({ seconds }) => seconds), [0, 0, 0, 0, 0, 0]);
});

