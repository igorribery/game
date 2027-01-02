// A força dos chefes: cada dificuldade é para um nível, e o Final Lord pede o Besteiro.
import assert from "node:assert/strict";
import { test } from "node:test";
import { startingAbilities } from "../../shared/abilities.js";
import { forceOf, type Fighter } from "../../shared/balance.js";
import { bossFoe, DIFFICULTY_IDS, ELEMENT_BOSSES, LORD, type BossId, type Difficulty } from "../../shared/bosses.js";
import { attackOf, CLASS_IDS, CLASSES, damageElement, healthOf, ITEM_LEVELS, kindOf, masteryOf, slotsOf, type ClassId, type Rank, type Tier } from "../../shared/catalog.js";
import { fight } from "../../shared/combat.js";
import { FLOORS, foeOf, huntById, reachOf } from "../../shared/dungeons.js";
import { PASSIVES, type PassiveId } from "../../shared/passives.js";
import { elementsOf } from "../../shared/potions.js";
import { BOSS_STAGE } from "../../shared/waves.js";

const FRONT: readonly ClassId[] = ["warrior", "druid", "arbalist", "archer", "warlock", "mage", "priest"];
const TRIOS = CLASS_IDS.flatMap((a, i) => CLASS_IDS.slice(i + 1).flatMap((b, j) => CLASS_IDS.slice(i + j + 2).map((c) => [a, b, c].sort((x, y) => FRONT.indexOf(x) - FRONT.indexOf(y)))));
/** Maestria e raridade de um herói que chegou àquele nível. */
const GROWN: Readonly<Record<number, readonly [number, Tier]>> = { 20: [45, 1], 35: [60, 1], 80: [85, 2], 100: [90, 2], 150: [100, 3], 200: [105, 3] };
/** Nos outros níveis, a maestria sobe rápido até 60 e depois devagar, e as peças são incomuns. */
const grownAt = (level: number): readonly [number, Tier] =>
  GROWN[level] ?? [level <= 10 ? 10 + 0.8 * level : level <= 50 ? 18 + (level - 10) * 1.05 : 60 + (level - 50) * 0.43, 1];

/** Herói com o conjunto da faixa dele, a primeira habilidade e a passiva. */
function hero(cls: ClassId, level: number): Fighter {
  const [mastery, tier] = grownAt(level);
  const kinds = slotsOf(cls).map((slot) => kindOf(slot, ITEM_LEVELS.findLastIndex((need) => need <= level) as Rank));
  const sum = (of: (kind: number, tier: Tier) => number) => kinds.reduce((total, kind) => total + of(kind, tier), 0);
  const passive = (Object.keys(PASSIVES) as PassiveId[]).find((id) => PASSIVES[id].cls === cls)!;
  return { cls, level, attack: sum(attackOf), health: sum(healthOf), abilities: [startingAbilities(cls)[0], passive], skills: Object.fromEntries(CLASSES[cls].skills.map((id) => [id, mastery + (damageElement(id) ? sum(masteryOf) : 0)])) };
}

const wins = (trio: readonly ClassId[], level: number, boss: BossId, difficulty: Difficulty): boolean =>
  fight(forceOf(trio.map((cls) => hero(cls, level)), bossFoe(boss, difficulty)), 1, BOSS_STAGE).win;
const strongAgainst = (cls: ClassId, boss: BossId): boolean => elementsOf(cls).some((element) => (bossFoe(boss, "easy").takes[element] ?? 1) > 1);

test("the seven bosses fall to most trios with the strong class at the level of the difficulty, and to none far below it", () => {
  const levels: Readonly<Record<Difficulty, number>> = { easy: 20, hard: 80, inferno: 150 };
  for (const boss of ELEMENT_BOSSES) {
    const trios = TRIOS.filter((trio) => trio.some((cls) => strongAgainst(cls, boss)));
    for (const difficulty of DIFFICULTY_IDS) {
      const won = trios.filter((trio) => wins(trio, levels[difficulty], boss, difficulty)).length;
      assert.ok(won * 2 >= trios.length, `${boss} ${difficulty}: ${won} de ${trios.length}`);
    }
    assert.ok(!TRIOS.some((trio) => wins(trio, 20, boss, "hard")), `${boss} difícil no nível 20`);
    // No Inferno só os melhores times, no máximo um em cada quatro, chegam antes da hora.
    const early = TRIOS.filter((trio) => wins(trio, 80, boss, "inferno")).length;
    assert.ok(early * 4 <= TRIOS.length, `${boss} inferno no nível 80: ${early}`);
  }
});

test("at the level of each difficulty the Lord only falls to a team with the arbalist", () => {
  const levels: Readonly<Record<Difficulty, number>> = { easy: 35, hard: 100, inferno: 200 };
  for (const difficulty of DIFFICULTY_IDS) {
    const won = TRIOS.filter((trio) => wins(trio, levels[difficulty], LORD, difficulty));
    assert.ok(won.length >= 7, `${difficulty}: só ${won.length} times vencem`);
    assert.deepEqual(won.filter((trio) => !trio.includes("arbalist")), [], difficulty);
  }
});

test("a dungeon boss beats most teams that just cleared floor 10, and falls to them once they grow", () => {
  const sample = TRIOS.filter((_, i) => i % 5 === 0);
  for (const id of ["rats", "trolls", "stormTower", "sunPalace"] as const) {
    const hunt = huntById(id), foe = foeOf(hunt, FLOORS);
    const team = (trio: readonly ClassId[], level: number) => trio.map((cls) => hero(cls, level));
    const beats = (trio: readonly ClassId[], level: number) => fight(forceOf(team(trio, level), foe), FLOORS, BOSS_STAGE).win;
    let fresh = 0, grown = 0;
    for (const trio of sample) {
      let level = hunt.level;
      while (reachOf(team(trio, level), hunt) < FLOORS) level += Math.max(1, Math.floor(level / 40));
      fresh += Number(beats(trio, level));
      grown += Number(beats(trio, level * 2 + 2));
    }
    assert.ok(fresh * 4 <= sample.length, `${id}: ${fresh} de ${sample.length} vencem logo que chegam`);
    assert.ok(grown * 3 >= sample.length * 2, `${id}: só ${grown} de ${sample.length} vencem com o dobro do nível`);
  }
});
