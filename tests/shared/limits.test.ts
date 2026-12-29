// Nada pode furar o ritmo das habilidades: nem peças, nem poções, nem passivas, nem o que ainda vamos criar.
import assert from "node:assert/strict";
import { test } from "node:test";
import { ABILITIES, abilitiesOf, choicesOf, type AbilityId, type Loadout } from "../../shared/abilities.js";
import { forceOf, NEUTRAL, passiveAt, powerIn, steadyEffectAt, type Fighter } from "../../shared/balance.js";
import { CLASS_IDS, CLASSES, type ClassId } from "../../shared/catalog.js";
import { fight, maxFloor, type Vital } from "../../shared/combat.js";
import { PASSIVES, type PassiveId } from "../../shared/passives.js";
import { STAT_IDS, STAT_LIMITS, type Stats } from "../../shared/stats.js";
import { wavesOf } from "../../shared/waves.js";

const AREA = { ...NEUTRAL, area: 0.2 };
/** Um conjunto do nível do herói: `gear` é o multiplicador da raridade. */
const gearOf = (level: number, gear: number) => ({ attack: 6 * Math.sqrt(level) * gear, health: (40 + 6 * level) * gear });
const fighter = (cls: ClassId, stats: Stats, abilities?: Loadout): Fighter => ({
  cls, level: 120, ...gearOf(120, 1.75), stats, abilities, skills: Object.fromEntries(CLASSES[cls].skills.map((id) => [id, 90])),
});
const pairsOf = (cls: ClassId): Loadout[] => choicesOf(cls).flatMap((a, i, all) => all.slice(i + 1).map((b) => [a, b]));
/** Todo atributo no teto, e muito além dele: o que uma soma esquecida de poções e prédios poderia dar. */
const CAPPED: Stats = { ...STAT_LIMITS };
const ABSURD: Stats = Object.fromEntries(STAT_IDS.map((id) => [id, 0.95]));
const leastCycle = (id: AbilityId): number => ABILITIES[id].cooldown * (1 - STAT_LIMITS.cooldown) + ABILITIES[id].cast * (1 - STAT_LIMITS.cast);

/** Menor tempo entre dois usos de cada habilidade do herói, do começo ao fim de um andar. */
function quickest(hero: Fighter, floor: number, team: readonly Fighter[] = [hero]): Map<AbilityId, number> {
  const force = forceOf(team, AREA);
  const who = force.strikers.findIndex(({ cls }) => cls === hero.cls);
  const last = new Map<AbilityId, number>(), least = new Map<AbilityId, number>();
  let clock = 0;
  let vitals: Vital[] = [];
  for (let stage = 0; stage <= wavesOf(floor).length; stage++) {
    const { seconds, vitals: after } = fight(force, floor, stage, { vitals, on: (event) => {
      if ((event.type !== "spell" && event.type !== "aura") || event.hero !== who) return;
      const at = clock + event.at;
      const gap = at - (last.get(event.ability) ?? -Infinity);
      if (gap === 0) return; // a mesma habilidade pode dar dois avisos juntos
      least.set(event.ability, Math.min(gap, least.get(event.ability) ?? Infinity));
      last.set(event.ability, at);
    } });
    clock += seconds;
    vitals = after;
  }
  return least;
}

test("only recharge and cast attributes bring an ability back sooner, and only to the limit", () => {
  for (const cls of CLASS_IDS) for (const pair of pairsOf(cls)) for (const stats of [{}, CAPPED, ABSURD]) for (const floor of [1, 20, 60]) {
    const hero = fighter(cls, stats, pair);
    for (const [id, gap] of quickest(hero, floor)) {
      const { cooldown, cast } = powerIn(hero, id);
      const least = Math.max(cooldown + cast, leastCycle(id));
      assert.ok(gap >= least - 1e-9, `${id} no andar ${floor}: ${gap.toFixed(2)} s, mínimo ${least.toFixed(2)} s`);
    }
  }
});

test("attributes beyond the limit are worth the limit", () => {
  for (const cls of CLASS_IDS) for (const id of abilitiesOf(cls)) {
    const [most, beyond] = [CAPPED, ABSURD].map((stats) => powerIn(fighter(cls, stats), id));
    assert.deepEqual([beyond.cooldown, beyond.cast], [most.cooldown, most.cast], id);
  }
});

test("recharge and cast time have room to grow, and the meteor still never falls more than once in nine seconds", () => {
  assert.deepEqual([STAT_LIMITS.cooldown, STAT_LIMITS.cast], [0.5, 0.5]);
  assert.ok(leastCycle("meteor") >= 9 && ABILITIES.meteor.cooldown >= 18);
});

test("no protection, stun or immunity is ever permanent", () => {
  const share = (id: AbilityId, seconds: number): number => seconds / leastCycle(id);
  const most = steadyEffectAt(2000, 130); // o maior herói que o jogo pretende ter
  for (const id of Object.keys(ABILITIES) as AbilityId[]) {
    const { teamGuard, ownGuard, immune, stun } = ABILITIES[id];
    if (teamGuard) assert.ok(share(id, teamGuard.seconds) <= 0.45, id);
    if (ownGuard) assert.ok(share(id, ownGuard.seconds) <= 0.75, id);
    if (immune) assert.ok(share(id, immune * most) <= 0.2, id);
    if (stun) assert.ok(share(id, stun.seconds * most) <= 0.55, id);
  }
});

test("every effect grows with the level and with the mastery, and never reaches its ceiling", () => {
  const at = (level: number, skill: number) => (id: AbilityId): number[] => {
    const cls = ABILITIES[id].cls;
    const { strength, stun, immune } = powerIn({ ...fighter(cls, {}), level, skills: Object.fromEntries(CLASSES[cls].skills.map((one) => [one, skill])) }, id);
    return [strength, stun, immune];
  };
  for (const id of Object.keys(ABILITIES) as AbilityId[]) {
    const { stun, immune } = ABILITIES[id], base = at(50, 60)(id);
    for (const more of [at(100, 60)(id), at(50, 70)(id)]) base.forEach((value, i) => assert.ok(value === 0 ? more[i] === 0 : more[i] > value, id));
    const [strength, stunned, safe] = at(2000, 130)(id);
    assert.ok(strength < 1 && stunned <= (stun?.seconds ?? 0) && safe <= (immune ?? 0), id);
  }
  const numbers = (value: unknown): number[] => (typeof value === "number" ? [value] : typeof value === "object" && value ? Object.values(value).flatMap(numbers) : []);
  const total = (value: unknown): number => numbers(value).reduce((a, b) => a + b, 0);
  for (const id of Object.keys(PASSIVES) as PassiveId[]) {
    const { name, about, cls, skills, ...ceiling } = PASSIVES[id];
    assert.ok(skills.every((skill) => CLASSES[cls].skills.includes(skill)), id);
    const now = total(passiveAt(id, 50, 60));
    assert.ok(total(passiveAt(id, 100, 60)) > now && total(passiveAt(id, 50, 70)) > now && total(passiveAt(id, 2000, 130)) < total(ceiling), `${id}: ${name}, ${about}`);
  }
});

test("with everything at the limit, no lone hero reaches what three reach", () => {
  const alone = CLASS_IDS.map((cls) => Math.max(...pairsOf(cls).map((pair) => maxFloor([fighter(cls, CAPPED, pair)], AREA))));
  const trios = CLASS_IDS.flatMap((a, i) => CLASS_IDS.slice(i + 1).flatMap((b, j) => CLASS_IDS.slice(i + j + 2).map((c) => [a, b, c])));
  const together = trios.map((trio) => maxFloor(trio.map((cls) => fighter(cls, CAPPED)), AREA));
  assert.ok(Math.max(...alone) < Math.min(...together), `${alone} e ${Math.min(...together)}`);
});
