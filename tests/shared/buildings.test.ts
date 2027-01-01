import assert from "node:assert/strict";
import { test } from "node:test";
import { advance, captainPieceChance, extractChance, materialChance } from "../../shared/advance.js";
import { benchLimit, benchXpAt, bonusAt, build, buildCost, BUILDING_IDS, MAX_BUILDING, missingToBuild, newBuildings, phaseOf, stockFor, type BuildingId } from "../../shared/buildings.js";
import { huntById } from "../../shared/dungeons.js";
import { fuseChance, melt, meltEssence } from "../../shared/items.js";
import { xpBoost } from "../../shared/potions.js";
import { newGame, newKingdom, RuleError, setHunt, startTraining, type GameState } from "../../shared/state.js";
import { WAND_POINTS_PER_MINUTE } from "../../shared/wands.js";
import { elixirRecipe, LOT_DOSES, order } from "../../shared/work.js";

const HOUR = 3_600_000;
const near = (got: number, wanted: number, room = 1e-9) => assert.ok(Math.abs(got - wanted) <= room, `${got} não é ${wanted}`);

/** Conta rica e treinando: só o que o teste faz muda o estoque. */
function rich(level = 250): GameState {
  const s = newGame("mage", 0, 7);
  startTraining(s, 0);
  s.heroes[0].level = level;
  s.gold = 1e8;
  s.essence = 1e5;
  for (const id of Object.keys(s.materials) as (keyof GameState["materials"])[]) s.materials[id] = 10_000;
  return s;
}
const withBuilding = (s: GameState, id: BuildingId, level: number): GameState => {
  s.buildings[id] = level;
  return s;
};
const refusesUnchanged = (s: GameState, fn: () => void) => {
  const before = structuredClone(s);
  assert.throws(fn, RuleError);
  assert.deepEqual(s, before);
};

test("each level asks for its hero, gold, material and essence", () => {
  assert.deepEqual(buildCost("forge", 0), { level: 1, gold: 3000, family: "metal", rank: 0, material: 100, essence: 0 });
  assert.deepEqual(buildCost("depot", 4), { level: 40, gold: 200_000, family: "wood", rank: 3, material: 700, essence: 200 });
  assert.deepEqual(buildCost("temple", 9), { level: 250, gold: 15_000_000, family: "cloth", rank: 8, material: 5000, essence: 6000 });
  assert.equal(buildCost("gate", MAX_BUILDING), null);
  const all = Array.from({ length: 10 }, (_, i) => buildCost("gate", i)!);
  const sum = (key: "gold" | "material" | "essence") => all.reduce((total, cost) => total + cost[key], 0);
  assert.deepEqual([sum("gold"), sum("material"), sum("essence")], [27_023_000, 15_250, 7200]);
});

test("the drawing changes at levels 5 and 8, and a new building gives nothing", () => {
  assert.deepEqual([1, 4, 5, 7, 8, 10].map(phaseOf), [0, 0, 1, 1, 2, 2]);
  assert.deepEqual(BUILDING_IDS.map((id) => bonusAt(id, 0)), [0, 0, 0, 0, 0, 0]);
  assert.deepEqual(BUILDING_IDS.map((id) => bonusAt(id, 1)), [0.01, 0.01, 0.01, 0.02, 0.02, 0.02]);
  assert.deepEqual(newGame("mage", 0, 1).buildings, newBuildings());
});

test("a higher band pays too, and the asked band goes first", () => {
  const s = rich(1);
  Object.assign(s.materials, { metal0: 30, metal1: 0, metal2: 90, metal3: 9 });
  for (let rank = 4; rank < 9; rank++) s.materials[`metal${rank}` as "metal4"] = 0;
  assert.equal(stockFor(s.materials, buildCost("forge", 0)!), 129);
  build(s, "forge", 0);
  assert.deepEqual([s.buildings.forge, s.materials.metal0, s.materials.metal2, s.materials.metal3, s.gold], [1, 0, 20, 9, 1e8 - 3000]);
  s.heroes[0].level = 25;
  s.buildings.forge = 3;
  Object.assign(s.materials, { metal0: 9999, metal1: 9999, metal2: 0, metal3: 199 });
  refusesUnchanged(s, () => build(s, "forge", 3)); // material de faixa mais baixa não serve
});

test("a level goes up only with everything it asks, once per click", () => {
  const s = rich();
  build(s, "forge", 0);
  refusesUnchanged(s, () => build(s, "forge", 0)); // o clique repetido ainda via o nível 0
  for (const id of ["castle", "__proto__", undefined]) refusesUnchanged(s, () => build(s, id as never, 0));
  for (const from of [undefined, "2", NaN]) refusesUnchanged(s, () => build(s, "forge", from as never));
  refusesUnchanged(withBuilding(rich(), "depot", 10), () => build(withBuilding(rich(), "depot", 10), "depot", 10));
  const poor: [string, (s: GameState) => void][] = [
    ["herói", (one) => { one.heroes[0].level = 39; }], ["ouro", (one) => { one.gold = 199_999; }], ["essência", (one) => { one.essence = 199.99; }],
    ["madeira", (one) => { for (let r = 3; r < 9; r++) one.materials[`wood${r}` as "wood3"] = 0; }],
  ];
  for (const [word, take] of poor) {
    const one = withBuilding(rich(), "depot", 4);
    take(one);
    assert.match(missingToBuild(one, "depot")!, new RegExp(word));
    refusesUnchanged(one, () => build(one, "depot", 4));
  }
  const full = withBuilding(rich(), "depot", 4);
  build(full, "depot", 4);
  assert.deepEqual([full.buildings.depot, full.gold, full.essence, full.materials.wood3], [5, 1e8 - 200_000, 1e5 - 200, 9300]);
});

test("dungeons add to the XP potion instead of multiplying it, and raise materials and captain pieces", () => {
  const potion = { xp: { id: "xp", seconds: 1 } } as never;
  near(xpBoost(potion, 0.1), 1.6);
  near(xpBoost({}, 0.1), 1.1);
  for (const chance of [(b: number) => materialChance(huntById("rats"), b), (b: number) => captainPieceChance(huntById("rats"), b), extractChance]) near(chance(0.1) / chance(0), 1.1);
});

test("dungeons never change gold or keys, and level the heroes sooner", () => {
  const hunted = (level: number) => {
    const s = withBuilding(newGame("mage", 0, 11), "gate", level);
    s.heroes[0].level = 60;
    setHunt(s, "rats", 1, true, 0);
    return { s, report: advance(s, 3 * HOUR) };
  };
  const small = hunted(1), big = hunted(10);
  // O prédio muda a sorte seguinte, não o que cada monstro paga: o dourado é a única diferença possível no ouro.
  near(big.report.gold / big.report.kills / (small.report.gold / small.report.kills), 1, 0.06);
  assert.ok(big.s.tally!.xp / big.report.kills > (small.s.tally!.xp / small.report.kills) * 1.08);
});

test("the forge raises only its own share of the fusion chance", () => {
  const at = (level: number, tier: 3 | 5) => fuseChance(withBuilding(rich(), "forge", level), 0, tier, 0);
  assert.deepEqual([at(10, 3), at(1, 3), at(10, 5)], [16.5, 15.15, 2.2]);
});

test("the depot pays more essence for melting, the same one by one or all at once", () => {
  const one = withBuilding(rich(), "depot", 3), all = withBuilding(rich(), "depot", 3);
  for (const s of [one, all]) s.bag[0][3] = 10, s.essence = 0;
  for (let i = 0; i < 10; i++) melt(one, 0, 3, 1);
  melt(all, 0, 3, 10);
  assert.deepEqual([one.essence, all.essence], [42.4, 42.4]);
  assert.equal(meltEssence(withBuilding(rich(), "depot", 10), 3, 10), 48);
});

test("training counts more points, with the same charges spent", () => {
  const trained = (level: number, wand: boolean) => {
    const s = withBuilding(rich(), "training", level);
    Object.assign(s.heroes[0].skills.fire!, { level: 100, points: 0 });
    s.heroes[0].focus = "fire";
    if (wand) s.wands.fire[2] = 1, s.heroes[0].wand = "fire";
    const report = advance(s, HOUR);
    return [s.heroes[0].skills.fire!.points, report.wands.mage ?? 0];
  };
  for (const wand of [false, true]) {
    const [more, spent] = trained(10, wand), [less, spentToo] = trained(1, wand);
    near(more / less, 1.2 / 1.02, 1e-6);
    assert.equal(spent, spentToo);
  }
  near(trained(10, true)[0] - trained(10, false)[0], WAND_POINTS_PER_MINUTE * 60 * 1.2, 0.01);
});

test("a kill counts a little more for the bosses, without losing fractions", () => {
  const s = withBuilding(newGame("mage", 0, 5), "temple", 10);
  advance(s, 2 * HOUR);
  near(s.souls.fisico!, s.kills * 1.1, 0.01);
});

test("alchemy sometimes delivers one more, without teaching more", () => {
  const s = withBuilding(rich(), "alchemy", 10);
  s.seenAt = s.clock = s.work.clock = 0;
  const LOTS = 5000;
  for (let left = LOTS, now = 0; left > 0; left -= 100) {
    s.materials.slime = 10_000;
    order(s, { grade: 1, count: 100 });
    advance(s, (now = s.seenAt + 100 * elixirRecipe(1).seconds * 1000));
  }
  const extra = s.elixirs[1] / LOT_DOSES / LOTS - 1;
  assert.ok(extra > 0.18 && extra < 0.22, String(extra));
  const taught = structuredClone(withBuilding(rich(), "alchemy", 1));
  taught.materials.slime = 1e6;
  for (let i = 0; i < 50; i++) { order(taught, { grade: 1, count: 100 }); advance(taught, taught.seenAt + 100 * elixirRecipe(1).seconds * 1000); }
  assert.deepEqual(s.work.skills.alchemy, taught.work.skills.alchemy);
});

test("brewing does not change the luck of the fights, open or closed", () => {
  const games = [0, 1].map(() => {
    const s = newGame("mage", 0, 21);
    s.buildings.alchemy = 10;
    s.gold = 1e6;
    s.materials.slime = 1e4;
    order(s, { grade: 1, count: 100 });
    return s;
  });
  advance(games[0], 3 * HOUR);
  for (let t = 13_000; t < 3 * HOUR; t += 13_000) advance(games[1], t);
  advance(games[1], 3 * HOUR);
  assert.ok(games[0].elixirs[1] > 360, "algum lote saiu em dobro");
  assert.deepEqual({ ...games[1], chest: null }, { ...games[0], chest: null });
});

/** Sete heróis: o time no nível `strong`, os outros no nível `weak`, caçando por `hours`. */
function kingdomAt(strong: number, weak: number, hours: number, training = 0) {
  const s = withBuilding(newKingdom(0, 11), "training", training);
  for (const hero of s.heroes) hero.level = s.team.includes(hero.cls) ? strong : weak;
  setHunt(s, "rats", 1, true, 0);
  const report = advance(s, hours * HOUR);
  return { s, report, fighter: s.heroes.find(({ cls }) => s.team.includes(cls))!, bench: s.heroes.filter(({ cls }) => !s.team.includes(cls)) };
}

test("the bench earns from 20% to 60% of what a hero of the team earns", () => {
  assert.deepEqual([0, 5, 10].map(benchXpAt), [0.2, 0.4, 0.6]);
  for (const level of [0, 10]) {
    // Níveis altos: ninguém sobe, e o bônus de começo não entra na conta.
    const { fighter, bench } = kingdomAt(100, 60, 0.5, level);
    assert.equal(bench.length, 4);
    assert.ok(fighter.xp > 0);
    for (const hero of bench) near(hero.xp / fighter.xp, benchXpAt(level), 1e-9);
  }
});

test("the bench stops at 70% of the strongest hero, and whoever is above it keeps the XP", () => {
  assert.deepEqual([1, 4, 50, 100].map(benchLimit), [0, 2, 35, 70]);
  const { fighter, bench, report } = kingdomAt(20, 12, 11, 10);
  const limit = benchLimit(fighter.level); // o time também sobe, e o teto vai junto
  for (const hero of bench) {
    assert.equal(hero.level, limit);
    assert.equal(report.levels[hero.cls], limit - 12);
  }
  const s = newKingdom(0, 11);
  for (const hero of s.heroes) Object.assign(hero, { level: 40, xp: 123 });
  setHunt(s, "rats", 1, true, 0);
  advance(s, HOUR);
  for (const hero of s.heroes.filter(({ cls }) => !s.team.includes(cls))) assert.deepEqual([hero.level, hero.xp], [40, 123]);
});

test("the bench earns nothing while the team trains", () => {
  const s = newKingdom(0, 11);
  for (const hero of s.heroes) hero.level = s.team.includes(hero.cls) ? 100 : 5;
  startTraining(s, 0);
  advance(s, HOUR);
  assert.ok(s.heroes.every(({ xp }) => xp === 0));
});
