import assert from "node:assert/strict";
import { test } from "node:test";
import { advance } from "../../shared/advance.js";
import { skillCost } from "../../shared/balance.js";
import { CLASS_IDS, CLASSES, WAND_IDS } from "../../shared/catalog.js";
import { RuleError, setHunt, setTeam, setFocus, startTraining, trainingRate, addHero, type GameState, type Training } from "../../shared/state.js";
import { newGame } from "./plain.js";
import { buyWand, chargesOf, setNextWand, setWand, SECONDS_PER_CHARGE, trainedBy, WAND_POINTS_PER_MINUTE, WAND_SIZES, wandName, wandPrice } from "../../shared/wands.js";

const HOUR = 3_600_000;
const refuses = (work: () => unknown) => assert.throws(work, RuleError);
const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-4 * Math.max(1, expected), `${actual} != ${expected}`);
const pointsOf = ({ level, points }: Training) => points + Array.from({ length: level - 10 }, (_, i) => skillCost(10 + i)).reduce((a, b) => a + b, 0);

function rich(gold = 1e6): GameState {
  const s = newGame("mage", 0, 5);
  s.gold = gold;
  return s;
}

test("the large wand lasts eight hours", () => {
  assert.equal(WAND_SIZES[2].charges * SECONDS_PER_CHARGE, 8 * 3600);
});

test("the three sizes cost the same per charge", () => {
  assert.deepEqual(WAND_SIZES.map(({ charges }, size) => [charges, wandPrice("fire", size)]), [[500, 2000], [1800, 7200], [14_400, 57_600]]);
});

test("buying takes the gold and only serves heroes of the account", () => {
  const s = rich(5000);
  buyWand(s, "fire", 0, 2);
  assert.deepEqual([s.gold, s.wands.fire], [1000, [2, 0, 0]]);
  refuses(() => buyWand(s, "fire", 0, 1));
  refuses(() => buyWand(s, "ice", 0, 1));
  assert.equal(s.gold, 1000);
});

test("a wand trains one skill of the class, which also takes the whole normal training, and the other stops", () => {
  const s = rich();
  refuses(() => setWand(s, "mage", "fire"));
  buyWand(s, "fire", 1, 1);
  refuses(() => setWand(s, "mage", "ice"));
  refuses(() => setWand(s, "mage", "lightning")); // a varinha comprada é a de Fogo
  setWand(s, "mage", "fire");
  startTraining(s, 0);
  const report = advance(s, HOUR / 2);
  near(report.wands.mage!, 900);
  near(pointsOf(s.heroes[0].skills.fire!), 35 * 30 + 18_000);
  assert.equal(pointsOf(s.heroes[0].skills.lightning!), 0);
  near(chargesOf(s, s.heroes[0], "fire"), 900);
});

test("the smallest wand opens first, and training goes on without any", () => {
  const s = rich();
  buyWand(s, "fire", 0, 1);
  buyWand(s, "fire", 1, 1);
  setWand(s, "mage", "fire");
  startTraining(s, 0);
  advance(s, HOUR / 4);
  assert.deepEqual(s.wands.fire, [0, 1, 0]);
  near(s.heroes[0].charges.fire!, 50);
  const report = advance(s, 5 * HOUR);
  near(report.wands.mage!, 1850);
  assert.deepEqual([s.wands.fire, s.heroes[0].wand, s.heroes[0].charges], [[0, 0, 0], null, {}]);
  const withWand = 4600 / 60; // minutos com varinha: o resto volta a dividir entre todas
  near(pointsOf(s.heroes[0].skills.fire!), 35 * withWand + 17.5 * (300 - withWand) + 46_000);
  near(pointsOf(s.heroes[0].skills.lightning!), 17.5 * (300 - withWand));
});

test("charges wait while the hero is in the dungeon, and the bench keeps using them", () => {
  const s = rich();
  s.heroes[0].level = 8;
  addHero(s, "warrior");
  setTeam(s, ["mage"], 0);
  for (const [cls, skill] of [["mage", "fire"], ["warrior", "resistance"]] as const) {
    buyWand(s, skill, 2, 1);
    setWand(s, cls, skill);
  }
  setHunt(s, "rats", 1, true, 0);
  const report = advance(s, HOUR);
  assert.equal(chargesOf(s, s.heroes[0], "fire"), 14_400);
  near(report.wands.warrior!, s.clock / 2000);
  assert.ok(s.heroes[1].skills.resistance!.level > s.heroes[1].skills.defense!.level);
  setWand(s, "warrior", null);
  const left = chargesOf(s, s.heroes[1], "resistance");
  advance(s, 2 * HOUR);
  assert.equal(chargesOf(s, s.heroes[1], "resistance"), left);
});

test("closed or open, the game spends the same charges", () => {
  const play = (stepMs: number) => {
    const s = rich();
    buyWand(s, "fire", 0, 3);
    setWand(s, "mage", "fire");
    startTraining(s, 0);
    for (let now = stepMs; now <= HOUR; now += stepMs) advance(s, now);
    return [s.heroes[0], s.wands];
  };
  assert.deepEqual(play(HOUR), play(15_000));
});

test("each skill has its own wand, and changing wands loses no charge", () => {
  const s = rich();
  buyWand(s, "fire", 0, 1);
  buyWand(s, "lightning", 0, 1);
  startTraining(s, 0);
  setWand(s, "mage", "fire");
  advance(s, 400_000);
  setWand(s, "mage", "lightning");
  advance(s, 800_000);
  const [mage] = s.heroes;
  near(mage.charges.fire!, 300);
  near(mage.charges.lightning!, 300);
  assert.deepEqual([s.wands.fire, s.wands.lightning], [[0, 0, 0], [0, 0, 0]]);
  near(pointsOf(mage.skills.fire!), pointsOf(mage.skills.lightning!));
});

test("the training sword raises attack and defense together, and elemental defense needs its own shield", () => {
  const s = newGame("warrior", 0, 5);
  s.gold = 1e6;
  buyWand(s, "attack", 1, 1);
  setWand(s, "warrior", "attack");
  startTraining(s, 0);
  advance(s, HOUR / 2);
  const { attack, defense, resistance } = s.heroes[0].skills;
  near(pointsOf(attack!), (52.5 / 2) * 30 + 18_000);
  near(pointsOf(defense!), pointsOf(attack!));
  assert.equal(pointsOf(resistance!), 0);
  near(chargesOf(s, s.heroes[0], "attack"), 900); // as duas sobem com as mesmas cargas
  refuses(() => setWand(s, "warrior", "defense" as never));
  refuses(() => buyWand(s, "defense" as never, 0, 1));
});

test("elemental defense costs five times more to train than anything else", () => {
  for (const id of WAND_IDS) for (const size of [0, 1, 2]) assert.equal(wandPrice(id, size), wandPrice("fire", size) * (id === "resistance" ? 5 : 1));
});

test("every skill of every vocation has a wand", () => {
  const s = rich(1e9);
  s.heroes[0].level = 80;
  for (const cls of CLASS_IDS) if (cls !== "mage") addHero(s, cls);
  for (const cls of CLASS_IDS) {
    const wands = WAND_IDS.filter((id) => CLASSES[cls].skills.includes(id));
    assert.deepEqual(new Set(wands.flatMap(trainedBy)), new Set(CLASSES[cls].skills));
    for (const id of wands) {
      buyWand(s, id, 0, 1);
      setWand(s, cls, id);
      assert.equal(s.heroes.find((hero) => hero.cls === cls)!.wand, id);
    }
  }
  assert.equal(new Set(WAND_IDS.map((id) => wandName(id, 0))).size, 14);
});

test("gold buys a lead that free training cannot match in the same time", () => {
  const after = (wands: boolean): number => {
    const s = rich(1e7);
    s.heroes[0].focus = "fire";
    if (wands) { // 11.200 de ouro
      buyWand(s, "fire", 1, 1);
      buyWand(s, "fire", 0, 2);
      setWand(s, "mage", "fire");
    }
    startTraining(s, 0);
    advance(s, 6 * HOUR);
    return s.heroes[0].skills.fire!.level;
  };
  assert.ok(after(true) >= after(false) + 12, `${after(true)} contra ${after(false)}`);
});

/** Horas de treino sem parar para uma maestria em foco sair do 10 e chegar a `goal`. */
function hoursTo(goal: number, wand: boolean): number {
  const points = Array.from({ length: goal - 10 }, (_, i) => skillCost(10 + i)).reduce((a, b) => a + b, 0);
  return points / (trainingRate({ cls: "mage", focus: "fire" }, "fire") + (wand ? WAND_POINTS_PER_MINUTE : 0)) / 60;
}
test("training is quick up to 40 and slower at every step, even with a wand", () => {
  assert.ok(hoursTo(40, false) < 5 && hoursTo(40, true) < 1);
  for (const wand of [false, true]) for (const goal of [50, 60, 70, 80, 90, 100]) assert.ok(hoursTo(goal, wand) > 2.4 * hoursTo(goal - 10, wand), `${goal}`);
  assert.ok(hoursTo(80, true) > 18, "80 pede quase um dia inteiro de varinha");
  assert.ok(hoursTo(100, true) > 5 * 24, "100 pede mais de cinco dias sem parar");
});

// No dia 25, quem não compra está perto do 67, e quem compra uma varinha grande por dia chega perto do 91.
test("one large wand a day takes a focused skill far past free training by day 25", () => {
  const levelAt = (wands: boolean): number => {
    const s = rich(1e7);
    if (wands) s.heroes[0].focus = "fire";
    startTraining(s, 0);
    for (let day = 1; day <= 25; day++) {
      if (wands) {
        buyWand(s, "fire", 2, 1);
        setWand(s, "mage", "fire");
      }
      advance(s, day * 10 * HOUR);
    }
    return s.heroes[0].skills.fire!.level;
  };
  const [without, bought] = [levelAt(false), levelAt(true)];
  assert.ok(without >= 65 && without <= 69, `sem varinha: ${without}`);
  assert.ok(bought >= 89 && bought <= 93, `com varinha: ${bought}`);
});

test("when a wand ends the hero takes the next one he has, in the middle of the step, and then trains everything", () => {
  const play = (stepMs: number, next: boolean) => {
    const s = rich();
    buyWand(s, "lightning", 0, 1);
    buyWand(s, "fire", 0, 1);
    s.wands.lightning[0] = 0;
    s.heroes[0].charges.lightning = 0.5; // acaba no meio de um trecho
    setFocus(s, "mage", "fire");
    setWand(s, "mage", "lightning");
    setNextWand(s, "mage", next);
    startTraining(s, 0);
    for (let now = stepMs; now <= 2 * HOUR; now += stepMs) advance(s, now);
    return s;
  };
  const chained = play(2 * HOUR, true), stopped = play(2 * HOUR, false);
  assert.deepEqual([chained.heroes[0].wand, chained.heroes[0].focus, chargesOf(chained, chained.heroes[0], "fire")], [null, null, 0]);
  const free = 17.5 * (120 - 1001 / 60); // depois das duas varinhas, cada uma recebe a sua parte
  near(pointsOf(chained.heroes[0].skills.fire!), free + 35 * (1000 / 60) + 500 * 20);
  near(pointsOf(chained.heroes[0].skills.lightning!), free + 35 / 60 + 0.5 * 20);
  assert.deepEqual([stopped.heroes[0].wand, stopped.heroes[0].focus, stopped.wands.fire], [null, null, [1, 0, 0]]);
  const open = play(15_000, true);
  assert.deepEqual([open.heroes, open.wands], [chained.heroes, chained.wands], "aberto ou fechado dá no mesmo");
});

// A longo prazo a maestria é para chegar a 120, 130 e 140, cada vez mais devagar, como no Tibia.
test("with a wand always in use, mastery 120 takes about half a year, 130 a year and 140 two", () => {
  const days = (goal: number) => Array.from({ length: goal - 10 }, (_, i) => skillCost(10 + i)).reduce((a, b) => a + b, 0) / WAND_POINTS_PER_MINUTE / 1440;
  for (const [goal, least, most] of [[100, 25, 35], [120, 170, 210], [130, 330, 400], [140, 650, 780]]) assert.ok(days(goal) > least && days(goal) < most, `${goal}: ${days(goal)}`);
  for (let goal = 30; goal < 200; goal += 10) assert.ok(days(goal + 10) - days(goal) > days(goal) - days(goal - 10), `${goal}`);
});
