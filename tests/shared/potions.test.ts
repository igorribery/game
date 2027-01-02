// As poções: de quem é o efeito, quanto dura, o que custa e quem bebe sozinho.
import assert from "node:assert/strict";
import { test } from "node:test";
import { advance } from "../../shared/advance.js";
import { forceOf, NEUTRAL } from "../../shared/balance.js";
import { ELEMENTS, type ClassId, type Element } from "../../shared/catalog.js";
import { foeOf, HUNTS, huntById, stagesOn } from "../../shared/dungeons.js";
import { extractOf } from "../../shared/materials.js";
import { elementsOf, POTION_IDS, POTION_SECONDS, POTION_SIZES, POTIONS, xpBoost, type PotionId } from "../../shared/potions.js";
import { drinkPotion, fighters, heroOf, newGame, RuleError, setAutoElixir, setAutoPotions, setHunt, startTraining, toFighter, type GameState } from "../../shared/state.js";
import { DAMAGE_BONUS_LIMIT } from "../../shared/stats.js";
import { cancelOrder, order } from "../../shared/work.js";

const HOUR = 3_600_000;
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);

/** Time forte, travado no andar 1 da primeira masmorra: a luta nunca se perde. */
function squad(classes: ClassId[] = ["warrior", "mage"]): GameState {
  const s = newGame(classes[0], 0, 7);
  s.heroes = classes.map((cls) => ({ ...newGame(cls, 0, 1).heroes[0], level: 60 }));
  s.team = [...classes];
  setHunt(s, "rats", 1, true, 0);
  return s;
}
const refuses = (s: GameState, act: () => void) => {
  const before = structuredClone(s);
  assert.throws(act, RuleError);
  assert.deepEqual(s, before);
};

test("there are three sizes of attack and defense for every element, plus the XP potion", () => {
  assert.equal(POTION_IDS.length, 2 * 3 * Object.keys(ELEMENTS).length + 1);
  assert.equal(new Set(POTION_IDS.map((id) => POTIONS[id].name)).size, POTION_IDS.length);
});

test("the extract of each element drops in the level band or in the one below, from the first potion on", () => {
  const levels = [...new Set(HUNTS.map((hunt) => hunt.level))];
  for (const [i, level] of levels.entries()) {
    if (levels[i + 1] <= POTION_SIZES[0].level) continue; // antes disso ninguém faz poção
    const found = new Set(HUNTS.filter((hunt) => hunt.level === level || hunt.level === levels[i - 1]).flatMap((hunt) => hunt.wings.map(([, element]) => extractOf(element))));
    assert.equal(found.size, Object.keys(ELEMENTS).length, `nível ${level}`);
  }
});

test("a potion helps only the hero who drank it", () => {
  const s = squad(["warrior", "mage"]);
  s.potions.attack_fisico_2 = 1;
  const plain = forceOf(fighters(s), NEUTRAL);
  drinkPotion(s, "warrior", "attack_fisico_2");
  const force = forceOf(fighters(s), NEUTRAL);
  const hitOf = (one: typeof force, cls: ClassId) => one.strikers.find((striker) => striker.cls === cls)!.hit;
  near(hitOf(force, "warrior"), hitOf(plain, "warrior") * 1.12);
  near(hitOf(force, "mage"), hitOf(plain, "mage"));
});

test("an attack potion raises only the powers of its element", () => {
  const s = squad(["mage"]);
  const [mine, other] = elementsOf("mage");
  assert.notEqual(mine, other);
  const potion: PotionId = `attack_${mine}_1`;
  s.potions[potion] = 1;
  const plain = forceOf(fighters(s), NEUTRAL).strikers[0].powers;
  drinkPotion(s, "mage", potion);
  const parts = forceOf(fighters(s), NEUTRAL).strikers[0].powers.map((power, i) => (plain[i].hit ? power.hit / plain[i].hit : 1));
  assert.ok(parts.some((part) => Math.abs(part - 1.08) < 1e-9));
  assert.ok(parts.every((part) => Math.abs(part - 1.08) < 1e-9 || Math.abs(part - 1) < 1e-9));
});

test("a defense potion reduces only hits of its element", () => {
  const taken = (attack: Element, potion?: PotionId) => {
    const s = squad(["mage"]);
    s.heroes[0].gear = {};
    if (potion) { s.potions[potion] = 1; drinkPotion(s, "mage", potion); }
    return forceOf(fighters(s), { ...NEUTRAL, attack }).strikers[0].taken;
  };
  near(taken("fogo", "guard_fogo_2"), taken("fogo") * 0.92);
  near(taken("gelo", "guard_fogo_2"), taken("gelo"));
  near(taken("fisico", "guard_fisico_0"), taken("fisico") * 0.96);
});

test("an attack potion never takes the damage bonus past the limit", () => {
  const s = squad(["warrior"]);
  const base = toFighter(s.heroes[0]);
  const hit = (part: number) => forceOf([{ ...base, potions: { attack: { element: "fisico", part } } }], NEUTRAL).strikers[0].hit;
  assert.ok(hit(5) <= hit(0) * (1 + DAMAGE_BONUS_LIMIT) + 1e-9);
  near(hit(5), hit(9));
});

test("a potion lasts two hours of hunting and does not run while the team trains", () => {
  const s = squad(["warrior"]);
  s.potions.attack_fisico_0 = 1;
  drinkPotion(s, "warrior", "attack_fisico_0");
  assert.deepEqual([s.heroes[0].buffs.attack, s.potions], [{ id: "attack_fisico_0", left: POTION_SECONDS, waits: true }, {}]);
  advance(s, HOUR);
  const { left } = s.heroes[0].buffs.attack!;
  assert.ok(Math.abs(left - POTION_SECONDS / 2) < 60, `${left}`);
  startTraining(s, HOUR);
  advance(s, 5 * HOUR);
  assert.equal(s.heroes[0].buffs.attack!.left, left);
  setHunt(s, "rats", 1, true, 5 * HOUR);
  advance(s, 6.1 * HOUR);
  assert.deepEqual(s.heroes[0].buffs, {});
});

test("on automatic a hero keeps drinking what fits the floor, also while away, and the others keep theirs", () => {
  const s = squad(["warrior", "mage"]);
  const { element } = foeOf(huntById("rats"), 1);
  s.potions = { attack_fisico_0: 9, [`guard_${element}_0`]: 9, attack_luz_2: 5 };
  setAutoPotions(s, "warrior", true);
  assert.deepEqual(Object.values(s.heroes[0].buffs).map(({ id }) => id), ["attack_fisico_0", `guard_${element}_0`]);
  advance(s, 11 * HOUR);
  assert.deepEqual([s.potions.attack_fisico_0, s.potions[`guard_${element}_0`], s.potions.attack_luz_2], [3, 3, 5]);
  assert.deepEqual(heroOf(s, "mage").buffs, {});
  setAutoPotions(s, "warrior", false);
  advance(s, 20 * HOUR);
  assert.deepEqual([s.potions.attack_fisico_0, s.heroes[0].buffs], [3, {}]);
});

test("the strongest potion in stock goes first", () => {
  const s = squad(["warrior"]);
  s.potions = { attack_fisico_0: 1, attack_fisico_2: 1 };
  setAutoPotions(s, "warrior", true);
  assert.equal(s.heroes[0].buffs.attack!.id, "attack_fisico_2");
});

test("nobody drinks what is missing, what does not suit them or what they already drank", () => {
  const s = squad(["warrior"]);
  refuses(s, () => drinkPotion(s, "warrior", "attack_fisico_0"));
  refuses(s, () => drinkPotion(s, "warrior", "__proto__" as PotionId));
  s.potions = { attack_fogo_0: 1, attack_fisico_0: 2 };
  refuses(s, () => drinkPotion(s, "warrior", "attack_fogo_0"));
  drinkPotion(s, "warrior", "attack_fisico_0");
  refuses(s, () => drinkPotion(s, "warrior", "attack_fisico_0"));
});

test("the XP potion gives half more XP to one hero and works once a day", () => {
  const s = squad(["warrior", "mage"]);
  s.potions.xp = 3;
  drinkPotion(s, "warrior", "xp");
  assert.equal(xpBoost(s.heroes[0].buffs), 1, "bebida no meio da luta, vale na próxima");
  while (s.clock === 0) advance(s, s.seenAt + 1000);
  assert.deepEqual([xpBoost(s.heroes[0].buffs), xpBoost(s.heroes[1].buffs)], [1.5, 1]);
  const before = s.heroes.map(({ xp }) => xp);
  advance(s, HOUR / 2);
  const [a, b] = s.heroes.map(({ xp }, i) => xp - before[i]);
  assert.equal(s.heroes[0].level, 60);
  assert.ok(Math.abs(a / b - 1.5) < 0.01, `${a / b}`);
  advance(s, 3 * HOUR);
  assert.equal(s.heroes[0].buffs.xp, undefined);
  refuses(s, () => drinkPotion(s, "warrior", "xp"));
  advance(s, 14 * HOUR);
  advance(s, 25 * HOUR);
  drinkPotion(s, "warrior", "xp");
  assert.equal(s.potions.xp, 1);
});

test("the king brews potions one at a time, and canceling gives everything back", () => {
  const s = squad(["warrior"]);
  Object.assign(s, { gold: 1000 });
  Object.assign(s.materials, { extract_fogo: 3, slime: 3 });
  refuses(s, () => order(s, { potion: "attack_fogo_0", count: 1 }));
  s.work.skills.alchemy.level = 10;
  order(s, { potion: "attack_fogo_0", count: 3 });
  assert.deepEqual([s.gold, s.materials.extract_fogo, s.materials.slime], [400, 0, 0]);
  startTraining(s, 0);
  advance(s, POTIONS.attack_fogo_0.seconds * 1000);
  assert.equal(s.potions.attack_fogo_0, 1);
  cancelOrder(s, 0, { potion: "attack_fogo_0", count: 1 });
  assert.deepEqual([s.gold, s.materials.extract_fogo, s.work.queue], [800, 2, []]);
});

test("the XP potion cannot be made while its ingredient does not exist", () => {
  const s = squad(["warrior"]);
  s.gold = 1e9;
  s.work.skills.alchemy.level = 99;
  refuses(s, () => order(s, { potion: "xp", count: 1 }));
});

test("with the automatic elixir off the team saves its doses", () => {
  const s = squad(["warrior"]);
  s.elixirs = { 1: 5, 2: 5, 3: 5 };
  setAutoElixir(s, false);
  setHunt(s, "bugs", 1, true, 0);
  advance(s, HOUR);
  assert.deepEqual([s.elixirs, s.hunt.shielded], [{ 1: 5, 2: 5, 3: 5 }, false]);
  while (s.hunt.wave >= stagesOn(huntById("bugs"), s.hunt.floor)) advance(s, s.seenAt + 1000); // no chefe do andar ninguém bebe
  setAutoElixir(s, true);
  assert.equal(s.hunt.shielded, true);
});
