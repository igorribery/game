import assert from "node:assert/strict";
import { extractOf } from "../../shared/materials.js";
import { test } from "node:test";
import { chestOdds } from "../../shared/chests.js";
import { advance, captainPieceChance, CHEST_AFTER_MS, dropOdds, EXTRACT_CHANCE, materialChance, GOLDEN_PIECES, mergeReports, rollItem } from "../../shared/advance.js";
import { earlyXp, mob, skillCost, xpToNext } from "../../shared/balance.js";
import { CLASS_IDS, CLASSES, PIECES, type ClassId } from "../../shared/catalog.js";
import { foeOf, FLOORS, floorWaves, HUNT_TYPES, HUNTS, huntById, powerOn, reachOf, stagesOn, type HuntId } from "../../shared/dungeons.js";
import { ROLES, worthOf } from "../../shared/waves.js";
import { fighters, setFocus, setHunt, setTeam, startTraining, addHero, type GameState, type Hero, type Training } from "../../shared/state.js";
import { SECONDS_PER_CHARGE } from "../../shared/wands.js";
import { newGame } from "./plain.js";

const MINUTE = 60_000, HOUR = 60 * MINUTE;

function squad(classes: ClassId[], level: number, floor = 1, seed = 7): GameState {
  const s = newGame(classes[0], 0, seed);
  s.heroes[0].level = 35;
  for (const cls of classes.slice(1)) addHero(s, cls);
  for (const h of s.heroes) {
    h.level = level;
    for (const skill of Object.values(h.skills)) skill.level = 60;
  }
  setTeam(s, classes, 0);
  s.record = 80;
  s.cleared = Object.fromEntries(HUNTS.map(({ id }) => [id, FLOORS])); // todos os andares abertos
  s.hunt.floor = floor;
  return s;
}
const totalXp = (h: Hero) => h.xp + Array.from({ length: h.level - 1 }, (_, i) => xpToNext(i + 1)).reduce((a, b) => a + b, 0);
const pointsOf = ({ level, points }: Training) => points + Array.from({ length: level - 10 }, (_, i) => skillCost(10 + i)).reduce((a, b) => a + b, 0);
const totalSkill = (h: Hero) => Object.values(h.skills).reduce((sum, skill) => sum + pointsOf(skill), 0);
const items = (grid: number[][]) => grid.flat().reduce((a, b) => a + b, 0);
/** A força dos monstros do Porão em um andar. */
const rats = (floor: number) => powerOn(huntById("rats"), floor);
const near = (a: number, b: number, tolerance = 1e-6) => assert.ok(Math.abs(a - b) <= tolerance * Math.max(1, Math.abs(b)), `${a} != ${b}`);

test("an hour away yields exactly the same as an hour watching", () => {
  const away = newGame("mage", 0, 99), watching = newGame("mage", 0, 99);
  advance(away, HOUR);
  for (let t = 15_000; t <= HOUR; t += 15_000) advance(watching, t);
  assert.ok(away.kills > 100);
  assert.equal(watching.chest, null);
  assert.ok(away.chest);
  assert.deepEqual({ ...watching, chest: null }, { ...away, chest: null });
});

test("an hour of training away yields exactly the same as an hour watching", () => {
  const games = [0, 1].map(() => squad(["warrior", "mage"], 20));
  for (const s of games) startTraining(s, 0);
  advance(games[0], HOUR);
  for (let t = 15_000; t <= HOUR; t += 15_000) advance(games[1], t);
  assert.deepEqual({ ...games[1], chest: null }, { ...games[0], chest: null });
});

/** Quantos monstros comuns valem os primeiros `kills` abates de um andar repetido. */
function worthOfKills(id: HuntId, floor: number, kills: number): number {
  const hunt = huntById(id);
  const cycle = [...floorWaves(hunt, floor).flat(), "captain" as const].map((role) => ROLES[role].worth);
  return Array.from({ length: kills }, (_, i) => cycle[i % cycle.length]).reduce((a, b) => a + b, 0);
}

/** Monstros das ondas do Porão no andar. */
const commonAt = (floor: number) => floorWaves(huntById("rats"), floor).flat().length;

test("the waves and the captain climb one floor, and only the captain raises the record", () => {
  const s = squad(["warrior"], 100, 9);
  Object.assign(s, { record: 1, cleared: { rats: 8 } });
  while (s.kills < commonAt(9)) advance(s, s.seenAt + 1000);
  assert.deepEqual([s.hunt.floor, s.hunt.wave, s.record, s.cleared.rats], [9, stagesOn(huntById("rats"), 9), 1, 8]);
  while (s.kills <= commonAt(9)) advance(s, s.seenAt + 1000);
  assert.deepEqual([s.hunt.floor, s.hunt.wave, s.hunt.vitals, s.record, s.cleared.rats], [10, 0, [], rats(9), 9]);
});

test("floor 10 is the last: the captain falls and the group stays", () => {
  const s = squad(["warrior"], 100, 10);
  s.cleared = { rats: 9 };
  advance(s, HOUR);
  assert.deepEqual([s.hunt.floor, s.cleared.rats], [10, 10]);
});

test("the captain pays like six monsters", () => {
  const s = squad(["warrior"], 100, 10);
  while (s.kills < commonAt(10)) advance(s, s.seenAt + 1000);
  const before = structuredClone(s);
  let bosses = 0;
  while (s.kills <= commonAt(10)) bosses += advance(s, s.seenAt + 1000).bosses;
  assert.equal(bosses, 1);
  near(s.gold - before.gold, mob(rats(10)).gold * 6 * HUNT_TYPES.items.gold * 0.5); // sozinho no nível 100: 50%
  near(totalXp(s.heroes[0]) - totalXp(before.heroes[0]), mob(rats(10)).xp * 6 * 0.5);
});

test("life never rises between fights of a floor without a healer", () => {
  const s = squad(["warrior"], 50);
  setHunt(Object.assign(s.heroes[0], { level: 50 }) && s, "ossuary", 9, false, 0);
  const lifeOf = ({ hunt }: GameState) => hunt.vitals[0]?.life ?? 1;
  let last = { wave: s.hunt.wave, life: 1 };
  for (let i = 0; i < 600; i++) {
    advance(s, s.seenAt + 1000);
    if (s.hunt.wave > last.wave) assert.ok(lifeOf(s) < last.life);
    else if (s.hunt.wave < last.wave) assert.equal(lifeOf(s), 1);
    last = { wave: s.hunt.wave, life: lifeOf(s) };
  }
});

test("three falls in a row drop one floor and cost only time", () => {
  const s = squad(["mage"], 50);
  const floor = 5;
  s.hunt.id = "abyss"; // forte demais para ele
  setHunt(Object.assign(s, { gold: 500 }), "abyss", floor, false, 0);
  let losses = 0;
  while (s.hunt.floor === floor) losses += advance(s, s.seenAt + 1000).losses;
  assert.equal(losses, 3);
  assert.deepEqual([s.hunt.floor, s.hunt.need, s.hunt.vitals, s.gold, s.heroes[0].level, s.heroes[0].xp], [floor - 1, 3, [], 500, 50, 0]);
});

test("on floor 1 a loss just tries again", () => {
  const s = newGame("mage", 0, 1);
  s.heroes[0].skills = { fire: { level: 1, points: 0 }, lightning: { level: 1, points: 0 } };
  s.heroes[0].gear = {};
  s.hunt.vitals = [{ life: 0.001, ready: {} }];
  assert.equal(advance(s, MINUTE).losses > 0, true);
  assert.equal(s.hunt.floor, 1);
});

test("a locked group stays on its floor", () => {
  const s = squad(["warrior"], 100, 5);
  setHunt(s, "rats", 5, true, 0);
  advance(s, HOUR);
  assert.equal(s.hunt.floor, 5);
});

test("a locked group that keeps losing keeps coming back, never above its floor", () => {
  const s = squad(["warrior"], 60, 1);
  const found = HUNTS.map((hunt) => ({ hunt, best: reachOf(fighters(s), hunt) })).find(({ hunt, best }) => hunt.level <= 60 && best >= 1 && best <= 8)!;
  const { best } = found;
  setHunt(s, found.hunt.id, best + 1, true, 0);
  const floors = new Set<number>();
  const returns = new Set<number>();
  for (let minute = 1; minute <= 240; minute++) {
    advance(s, minute * MINUTE);
    if (floors.has(best) && s.hunt.floor === best + 1) returns.add(minute);
    floors.add(s.hunt.floor);
  }
  assert.ok(floors.has(best) && returns.size > 0, [...floors].join());
  assert.equal(Math.max(...floors), best + 1);
});

test("each hero of a trio gets 1.4 / 3 of the experience and a bench hero of the same level gets none", () => {
  const s = squad(["warrior", "archer", "mage"], 50, 9);
  addHero(s, "druid");
  s.heroes[3].level = 50; // acima do teto do banco
  setHunt(s, "rats", 9, true, 0);
  const before = s.heroes.map(totalXp);
  advance(s, 10 * MINUTE);
  const expected = mob(rats(9)).xp * worthOfKills("rats", 9, s.kills) * (1.4 / 3);
  for (const i of [0, 1, 2]) near(totalXp(s.heroes[i]) - before[i], expected);
  assert.equal(s.heroes[3].xp, 0);
});

test("the first levels get extra experience", () => {
  const s = newGame("warrior", 0, 3);
  while (s.kills === 0) advance(s, s.seenAt + 1000);
  near(s.heroes[0].xp, mob(1).xp * worthOf(floorWaves(huntById("rats"), 1)[0]) * earlyXp(1) * 0.5); // sozinho: 50%
});

test("the group in the dungeon earns 70% of the training, and the bench trains 35 points a minute", () => {
  const s = squad(["warrior", "mage"], 50, 5);
  delete s.orderedAt;
  setTeam(s, ["warrior"], 0);
  const before = s.heroes.map(totalSkill);
  advance(s, HOUR);
  const minutes = s.clock / MINUTE;
  assert.ok(minutes > 58);
  near(totalSkill(s.heroes[0]) - before[0], 3 * 17.5 * 0.7 * minutes);
  near(totalSkill(s.heroes[1]) - before[1], 35 * minutes);
});

test("the group in training earns skill and nothing else", () => {
  const s = squad(["warrior", "mage"], 50, 5);
  startTraining(s, 0);
  const before = structuredClone(s);
  const report = advance(s, HOUR);
  near(totalSkill(s.heroes[0]) - totalSkill(before.heroes[0]), 3 * 17.5 * 60); // três maestrias juntas
  assert.deepEqual([s.kills, s.gold, s.bag, s.hunt, s.heroes.map(totalXp)], [before.kills, before.gold, before.bag, before.hunt, before.heroes.map(totalXp)]);
  assert.equal(report.trainingSeconds, 3600);
});

test("the report tells which skills went up", () => {
  const s = newGame("mage", 0, 1);
  startTraining(s, 0);
  const { skills } = advance(s, HOUR);
  assert.equal(skills.mage!.fire, s.heroes[0].skills.fire!.level - 10);
  assert.ok(skills.mage!.fire! > 0);
});

test("every skill trains at the same pace, or the whole training goes to the chosen one", () => {
  const s = squad(["warrior", "mage"], 50, 5);
  setFocus(s, "mage", "lightning");
  startTraining(s, 0);
  const before = structuredClone(s.heroes);
  advance(s, HOUR);
  const gained = (hero: number, id: "attack" | "defense" | "resistance" | "fire" | "lightning") => pointsOf(s.heroes[hero].skills[id]!) - pointsOf(before[hero].skills[id]!);
  const minutes = s.clock / MINUTE;
  for (const id of ["attack", "defense", "resistance"] as const) near(gained(0, id), 17.5 * minutes);
  near(gained(1, "lightning"), 35 * minutes);
  assert.equal(gained(1, "fire"), 0);
});

test("focus is the same rule for every vocation: one skill gets everything and the others stop", () => {
  for (const cls of CLASS_IDS) {
    const { skills } = CLASSES[cls];
    assert.ok(skills.length > 1, `${cls} tem o que escolher`);
    const s = newGame(cls, 0, 1);
    setFocus(s, cls, skills[1]);
    startTraining(s, 0);
    advance(s, HOUR);
    for (const id of skills) near(pointsOf(s.heroes[0].skills[id]!), id === skills[1] ? 17.5 * 60 * skills.length : 0);
  }
});

test("the monster's weakness speeds up the hunt", () => {
  const earned = (id: "catacombs" | "frozenPass") => {
    const s = squad(["warrior", "priest"], 80, 2);
    setHunt(s, id, 2, true, 0); // Catacumbas: trevas, fracas à luz do Sacerdote. Passo Gelado: gelo, sem fraqueza a ele
    return advance(s, 600_000).gold; // mesma faixa e mesmo tipo: o mesmo ouro por monstro
  };
  assert.ok(earned("catacombs") > earned("frozenPass"));
});

test("each type of dungeon pays its own way", () => {
  const run = (id: "rats" | "rotworms") => {
    const s = squad(["warrior", "archer", "mage"], 60, 10);
    setHunt(s, id, 10, true, 0);
    const before = totalXp(s.heroes[0]);
    advance(s, HOUR);
    return { gold: s.gold / s.kills, xp: (totalXp(s.heroes[0]) - before) / s.kills };
  };
  const items = run("rats"), gold = run("rotworms");
  assert.ok(gold.gold > items.gold * 1.5); // por abate: os monstros do Porão valem mais cada um
  assert.ok(gold.xp < items.xp);
});

test("without elixir the air of XP dungeons weakens the group, and one dose lasts one floor", () => {
  const start = (elixirs: Record<number, number>) => {
    const s = squad(["warrior", "mage"], 60, 1);
    for (const h of s.heroes) for (const skill of Object.values(h.skills)) skill.level = 40; // forte demais, o ar pesado nem se nota
    s.elixirs = elixirs;
    setHunt(s, "swamp", 4, true, 0); // força 38,6: grau 4. O andar 5 (40,8) já pede o grau 5
    return s;
  };
  const dry = start({}), protectedTeam = start({ 4: 1000, 5: 5 });
  assert.equal(protectedTeam.elixirs[4], 999);
  const slow = advance(dry, HOUR), fast = advance(protectedTeam, HOUR);
  assert.ok(fast.kills > slow.kills * 1.08);
  assert.equal(1000 - protectedTeam.elixirs[4], fast.bosses + fast.losses + 1);
  assert.equal(protectedTeam.elixirs[5], 5, "usa sempre o menor grau que serve");
  setHunt(protectedTeam, "swamp", 5, true, HOUR);
  assert.equal(protectedTeam.elixirs[5], 4);
  const stock = structuredClone(protectedTeam.elixirs);
  startTraining(protectedTeam, HOUR);
  setHunt(protectedTeam, "swamp", 5, true, HOUR);
  assert.deepEqual(protectedTeam.elixirs, stock, "sair e voltar não gasta outra dose");
});

/** Conta com uma varinha em uso e carga para tantas horas de treino. */
function withCharges(hours: number): GameState {
  const s = newGame("mage", 0, 5);
  addHero(Object.assign(s, { record: 1000, gold: 1e9 }), "warrior");
  s.heroes[0].charges.fire = (hours * 3600) / SECONDS_PER_CHARGE;
  s.heroes[0].wand = "fire";
  return s;
}
const DAY = 24 * HOUR;
/** O que o tempo mudou, sem o baú nem o relógio. */
const gains = ({ kills, gold, bag, heroes }: GameState) => structuredClone({ kills, gold, bag, heroes });

test("away, the team stays 12 hours in the dungeon and then leaves alone to train", () => {
  const short = newGame("mage", 0, 5), long = newGame("mage", 0, 5);
  assert.equal(advance(short, 12 * HOUR).rested, false);
  assert.equal(short.activity, "dungeon");
  const report = advance(long, 20 * HOUR);
  assert.deepEqual([report.rested, long.activity, report.seconds], [true, "training", 20 * 3600]);
  assert.ok(long.kills - short.kills <= 10 && long.kills >= short.kills, "só termina a luta que tinha começado");
  assert.ok(Math.abs(report.trainingSeconds - 8 * 3600) < 600, String(report.trainingSeconds));
  assert.ok(long.heroes[0].skills.fire!.level > short.heroes[0].skills.fire!.level);
});

test("normal training away ends after 24 hours, from the dungeon or not", () => {
  const [days, exact] = [newGame("mage", 0, 5), newGame("mage", 0, 5)];
  const report = advance(days, 60 * HOUR);
  assert.equal(report.trainingSeconds, 24 * 3600);
  advance(exact, 37 * HOUR); // 12 de masmorra, a luta que faltava e 24 de treino
  assert.deepEqual(gains(days), gains(exact));
  assert.equal(days.clock, 60 * HOUR);
  const trained = newGame("mage", 0, 5);
  startTraining(trained, 0);
  const only = advance(trained, 60 * HOUR);
  assert.deepEqual([only.trainingSeconds, only.seconds, only.rested], [24 * 3600, 24 * 3600, false]);
});

test("a hero with training charges goes on alone, for up to 7 days", () => {
  const training = (hours: number, away: number) => {
    const s = withCharges(hours);
    startTraining(s, 0);
    return { s, report: advance(s, away) };
  };
  const day = training(72, DAY), three = training(72, 10 * DAY), week = training(30 * 24, 10 * DAY);
  assert.deepEqual([three.report.trainingSeconds, week.report.trainingSeconds], [3 * 24 * 3600, 7 * 24 * 3600]);
  assert.deepEqual(three.s.heroes[1], day.s.heroes[1], "sem varinha, o outro herói parou em 24 horas");
  assert.ok(three.s.heroes[0].skills.fire!.level > day.s.heroes[0].skills.fire!.level);
  assert.equal(three.s.heroes[0].wand, null);
  assert.equal(week.s.heroes[0].wand, "fire");
  assert.ok(Math.abs(week.s.heroes[0].charges.fire! - (23 * 24 * 3600) / SECONDS_PER_CHARGE) < 1e-3, "o que sobrou fica guardado");
});

test("a hero outside the team was already training: the 24 hours count from closing", () => {
  const after = (hours: number) => {
    const s = newGame("mage", 0, 3);
    addHero(s, "warrior");
    setTeam(s, ["mage"], 0);
    advance(s, hours * HOUR);
    return s.heroes.map(({ skills }) => JSON.stringify(skills));
  };
  const [mage, warrior] = after(25), [mageLater, warriorLater] = after(30);
  assert.equal(warriorLater, warrior, "o do banco parou em 24 h");
  assert.notEqual(mageLater, mage, "o time treina até 36 h");
});

test("opening the game starts every deadline again", () => {
  const s = newGame("mage", 0, 5);
  advance(s, 11 * HOUR);
  assert.equal(advance(s, 22 * HOUR).rested, false);
  startTraining(s, 22 * HOUR);
  advance(s, 45 * HOUR);
  assert.equal(advance(s, 68 * HOUR).trainingSeconds, 23 * 3600);
});

test("a chest keeps telling that the team left the dungeon", () => {
  const s = newGame("mage", 0, 5);
  advance(s, 13 * HOUR);
  advance(s, 14 * HOUR);
  assert.equal(s.chest!.rested, true);
});

test("a clock that goes backwards changes nothing and play resumes", () => {
  const s = newGame("mage", 10 * HOUR, 5);
  advance(s, 11 * HOUR);
  const { kills, gold, heroes, bag } = structuredClone(s);
  advance(s, 2 * HOUR);
  assert.deepEqual([s.kills, s.gold, s.heroes, s.bag], [kills, gold, heroes, bag]);
  advance(s, 2 * HOUR + 10 * MINUTE);
  assert.ok(s.kills > kills && s.kills < kills * 2);
});

test("hunts drop every rarity with the high ones very rare, bosses drop rare or better, and both serve a hero of the account", () => {
  const s = newGame("mage", 0, 11);
  const rolled = (odds: readonly number[]) => {
    const tiers = Array(7).fill(0);
    for (let i = 0; i < 500_000; i++) {
      const { kind, tier } = rollItem(s, odds, 3);
      assert.deepEqual([PIECES[kind].cls, PIECES[kind].level], ["mage", 40]);
      tiers[tier] += 1 / 500_000;
    }
    return tiers;
  };
  const hunt = rolled(dropOdds("hunt")), boss = rolled(dropOdds("boss"));
  [0.8, 0.18, 0.016, 0.0034, 0.00056, 0.00004, 0].forEach((part, tier) => near(hunt[tier], part, 0.005));
  assert.ok(hunt[2] + hunt[3] > 0.015 && hunt[2] + hunt[3] < 0.025);
  [0, 0, 0.8, 0.17, 0.028, 0.002, 0].forEach((part, tier) => near(boss[tier], part, 0.005));
});

test("a gold dungeon has the same rarity odds as any other, from chiefs and from the boss", () => {
  for (const gold of HUNTS.filter((hunt) => hunt.type === "gold")) {
    assert.deepEqual(chestOdds(gold.id), chestOdds("rats"), gold.id);
    assert.deepEqual(chestOdds(`${gold.id}:captain`), chestOdds("rats:captain"), gold.id);
  }
});

test("common monsters drop the dungeon's materials and the extract of their element, captains leave chests and golden ones drop pieces", () => {
  const s = squad(["warrior", "archer", "mage"], 300, 10);
  setHunt(s, "rats", 10, true, 0);
  let kills = 0, bosses = 0, golden = 0;
  for (let i = 1; i <= 4; i++) {
    const report = advance(s, i * 12 * HOUR);
    kills += report.kills; bosses += report.bosses; golden += report.golden;
  }
  const rolls = kills + bosses * 5;
  for (const id of ["leather0", "cloth0"] as const) near(s.materials[id] / rolls, materialChance(huntById("rats")), 0.05);
  const extracts = extractOf(foeOf(huntById("rats"), 10).element);
  near(s.materials[extracts] / rolls, EXTRACT_CHANCE, 0.1);
  assert.equal(Object.values(s.materials).reduce((a, b) => a + b), s.materials.leather0 + s.materials.cloth0 + s.materials[extracts]);
  assert.equal(items(s.bag), golden * GOLDEN_PIECES);
  assert.ok(s.bossChests.length > 0 && s.bossChests.every(({ from }) => from === "rats:captain"));
  near(s.bossChests.length / bosses, captainPieceChance(huntById("rats")), 0.4);
});

test("floors below the dungeon's last open one drop less", () => {
  const perKill = (beaten: number) => {
    const s = squad(["warrior", "archer", "mage"], 300, 1);
    s.cleared = { rats: beaten };
    setHunt(s, "rats", 1, true, 0);
    let pieces = 0;
    for (let i = 1; i <= 5; i++) { // perto de 200 mil abates: a conta já não muda com mais
      pieces += advance(s, i * 12 * HOUR).materials.leather0 ?? 0;
      s.cleared = { rats: beaten }; // vencer o capitão do andar 1 não muda a conta
    }
    return pieces / s.kills;
  };
  const expected = 1.06 ** (rats(1) - rats(10));
  near(perKill(9) / perKill(0), expected, 0.08);
});

test("the chest gathers absences and only absences", () => {
  const s = newGame("mage", 0, 5);
  advance(s, CHEST_AFTER_MS);
  assert.equal(s.chest, null);
  advance(s, HOUR);
  const first = structuredClone(s.chest)!;
  advance(s, 3 * HOUR);
  assert.equal(s.chest!.seconds, first.seconds + 2 * 3600);
  assert.equal(s.chest!.floorFrom, first.floorFrom);
  assert.equal(s.chest!.floorTo, s.hunt.floor);
});

test("leaving and entering again pays nothing twice and restarts the floor", () => {
  const s = squad(["warrior"], 100, 10);
  while (s.hunt.wave < 3) advance(s, s.seenAt + 1000);
  const { kills, gold } = s;
  startTraining(s, s.seenAt);
  setHunt(s, "rats", 10, false, s.seenAt);
  advance(s, s.seenAt);
  assert.deepEqual([s.kills, s.gold, s.hunt.wave, s.hunt.vitals, s.activity], [kills, gold, 0, [], "dungeon"]);
});

test("merging reports adds everything up", () => {
  const a = advance(newGame("mage", 0, 1), HOUR), b = advance(newGame("mage", 0, 2), HOUR);
  const sum = mergeReports(a, b);
  assert.equal(sum.kills, a.kills + b.kills);
  assert.equal(items(sum.items), items(a.items) + items(b.items));
  assert.equal(sum.levels.mage, a.levels.mage! + b.levels.mage!);
  const trained = { ...a, trainingSeconds: 60, skills: { mage: { fire: 2 } } };
  assert.deepEqual(mergeReports(trained, trained).skills, { mage: { fire: 4 } });
  assert.equal(mergeReports(trained, b).trainingSeconds, 60);
});

test("twelve hours of a trio take under 600 ms", () => {
  const s = squad(["warrior", "mage", "druid"], 50, 9);
  s.elixirs[9] = 1e6;
  setHunt(s, "swamp", 9, false, 0);
  const start = performance.now();
  advance(s, 12 * HOUR);
  const took = performance.now() - start;
  assert.ok(took < 600, `${took} ms`);
});
