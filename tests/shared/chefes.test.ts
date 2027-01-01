import { test } from "node:test";
import assert from "node:assert/strict";
import { advance, newReport } from "../../shared/advance.js";
import { upgrade } from "../../shared/upgrade.js";
import { BOSS_IDS, BOSSES, bossFoe, DIFFICULTIES, DIFFICULTY_IDS, ELEMENT_BOSSES, LORD, oddsOf, pieceRank, type BossId, type Difficulty } from "../../shared/bosses.js";
import { BOSS_DROPS, CLASS_IDS, CLASSES, ELEMENTS, HUNT_DROPS, ITEM_LEVELS, rankOf, TIERS, type Element } from "../../shared/catalog.js";
import { countsForBosses, FLOORS, huntById, HUNTS, type HuntId } from "../../shared/dungeons.js";
import { elementsOf } from "../../shared/potions.js";
import { matchup } from "../../shared/balance.js";
import { challengeBoss, newHunt, RuleError, setHunt, startTraining, STATE_VERSION, summonBoss, type GameState, type Report } from "../../shared/state.js";
import { withOldWork } from "./old-saves.js";
import { newGame } from "./plain.js";

const DAY = 24 * 3_600_000;
const refuses = (act: () => void): void => assert.throws(act, RuleError);

/** Três heróis fortes demais para perder, parados no andar 3 de uma masmorra. */
function ready(level = 400): GameState {
  const s = newGame("arbalist", 0, 7);
  s.heroes = (["arbalist", "warrior", "priest"] as const).map((cls) => {
    const one = newGame(cls, 0, 1).heroes[0];
    for (const skill of Object.values(one.skills)) skill!.level = 150;
    return Object.assign(one, { level });
  });
  s.team = s.heroes.map((h) => h.cls);
  s.hunt = newHunt("rats", 3);
  return s;
}

function fightOut(s: GameState): void {
  while (s.hunt.summon) advance(s, s.seenAt + 1000);
}

test("a kill counts for the boss of its element only near the level of the strongest hero", () => {
  const hunted = (level: number, id: HuntId): GameState => {
    const s = ready(level);
    s.hunt = newHunt(id, 1);
    advance(s, DAY / 48);
    assert.ok(s.kills > 0, id);
    return s;
  };
  for (const id of ["titanVault", "hydraTemple"] as const) {
    const s = hunted(400, id);
    assert.deepEqual(s.souls, { [huntById(id).wings[0][1]]: s.kills }, id);
  }
  assert.deepEqual(hunted(400, "brokenThrone").souls, {}, "duas faixas abaixo");
  assert.deepEqual(hunted(400, "rats").souls, {});
  assert.ok(hunted(1, "rats").souls.fisico! > 0);
});

test("a strong hero left out of the team still sets the level that counts", () => {
  const s = ready(5);
  s.team = ["arbalist", "warrior"];
  s.heroes[2].level = 200;
  advance(s, DAY / 48);
  assert.ok(s.kills > 0);
  assert.deepEqual(s.souls, {});
});

test("the two dungeon tiers that count always cover the seven elements once the second one opens", () => {
  for (let level = 8; level <= 300; level++) {
    const elements = new Set(HUNTS.filter((hunt) => hunt.level <= level && countsForBosses(hunt, level)).map(({ wings }) => wings[0][1]));
    assert.equal(elements.size, 7, `nível ${level}`);
  }
});

test("the piece follows the strongest hero up to the limit of the difficulty", () => {
  const levels = (level: number) => DIFFICULTY_IDS.map((difficulty) => ITEM_LEVELS[pieceRank(level, difficulty)]);
  assert.deepEqual([1, 20, 80, 150, 200].map(levels), [[1, 1, 1], [25, 25, 25], [40, 100, 100], [40, 100, 150], [40, 100, 250]]);
  const s = ready();
  s.souls.fogo = 2000;
  summonBoss(s, "ignivar", "easy", 0);
  fightOut(s);
  assert.equal(ITEM_LEVELS[rankOf(s.bossChests[0].kind)], 40);
});

test("a team that was training goes back to training after the boss", () => {
  const s = ready();
  startTraining(s, 0);
  s.souls.fogo = 2000;
  summonBoss(s, "ignivar", "easy", 0);
  assert.equal(s.activity, "dungeon");
  const report = advance(s, DAY / 24);
  assert.deepEqual([s.activity, s.hunt.id, s.hunt.floor, s.hunt.summon, s.kills], ["training", "rats", 3, undefined, 0]);
  assert.ok(report.trainingSeconds > 3000, String(report.trainingSeconds));
});

test("invoking is refused while the team fights a dungeon boss, and the key is not lost", () => {
  const s = ready();
  s.souls.fogo = 2000;
  s.keys.rats = 1;
  s.cleared.rats = FLOORS;
  challengeBoss(s, "rats", 0);
  const before = structuredClone(s);
  refuses(() => summonBoss(s, "ignivar", "easy", 0));
  assert.deepEqual(s, before);
});

test("invoking asks for the element's kills without spending them, and refusing changes nothing", () => {
  assert.deepEqual(DIFFICULTY_IDS.map((id) => DIFFICULTIES[id].cost), [2000, 5000, 10000]);
  const s = ready();
  s.souls.fogo = 4999;
  const before = structuredClone(s);
  refuses(() => summonBoss(s, "ignivar", "hard", 0));
  refuses(() => summonBoss(s, "nobody" as never, "easy", 0));
  refuses(() => summonBoss(s, "ignivar", "nobody" as never, 0));
  refuses(() => summonBoss(s, LORD, "easy", 0));
  assert.deepEqual(s, before);
  summonBoss(s, "ignivar", "easy", 0);
  assert.deepEqual([s.souls.fogo, s.hunt.summon!.boss, s.hunt.challenge], [4999, "ignivar", true]);
  refuses(() => summonBoss(s, "ignivar", "easy", 0));
});

test("after the fight the group goes back to where it was", () => {
  for (const level of [400, 1]) {
    const s = ready(level);
    s.souls.fogo = 2000;
    summonBoss(s, "ignivar", "easy", 0);
    fightOut(s);
    assert.deepEqual([s.hunt.id, s.hunt.floor, s.hunt.challenge, s.hunt.summon], ["rats", 3, false, undefined]);
  }
});

test("leaving for a dungeon keeps the kills", () => {
  const s = ready();
  s.souls.fogo = 2000;
  summonBoss(s, "ignivar", "easy", 0);
  setHunt(s, "rats", 1, false, 0);
  assert.deepEqual([s.hunt.summon, s.souls.fogo], [undefined, 2000]);
});

test("only a win spends the invocation, and a defeat leaves it for another try", () => {
  const weak = ready(1);
  for (const hero of weak.heroes) for (const skill of Object.values(hero.skills)) skill!.level = 10;
  weak.souls.fogo = 2500;
  weak.lordCalls.easy = 1;
  for (const boss of ["ignivar", LORD, "ignivar"] as const) {
    summonBoss(weak, boss, "easy", 0);
    fightOut(weak);
    assert.deepEqual([weak.hunt.summon, weak.souls.fogo, weak.lordCalls.easy], [undefined, 2500, 1], boss);
  }
  const strong = ready();
  strong.souls.fogo = 2500;
  summonBoss(strong, "ignivar", "easy", 0);
  fightOut(strong);
  assert.deepEqual([strong.hunt.summon, strong.souls.fogo], [undefined, 500]);
});

test("a save in the middle of a paid summon gets the price back once", () => {
  for (const boss of ["ignivar", LORD] as const) {
    const s = ready();
    s.souls.fogo = 5000;
    s.lordCalls.hard = 1;
    summonBoss(s, boss, "hard", 0);
    const old: any = { ...structuredClone(s), version: 27 };
    if (boss === LORD) old.lordCalls.hard = 0;
    else old.souls.fogo = 0;
    const now = upgrade(old);
    assert.deepEqual([now.version, now.souls.fogo, now.lordCalls.hard], [STATE_VERSION, 5000, 1], boss);
  }
});

/** As peças ganhas, por raridade: ficam nos baús até o jogador abrir. */
const pieces = (s: GameState): number[] => s.bag[0].map((_, tier) => s.bossChests.filter((chest) => chest.tier === tier).length);

test("a beaten boss pays essence, pieces and hearts, and no XP or gold", () => {
  const s = ready();
  s.souls.fogo = 5000;
  summonBoss(s, "ignivar", "hard", 0);
  const before = { gold: s.gold, xp: s.heroes.map((h) => h.xp), kills: s.kills };
  fightOut(s);
  assert.deepEqual([s.essence, s.materials.heart], [300, 1]);
  assert.deepEqual([pieces(s).slice(0, 2), pieces(s).reduce((a, b) => a + b)], [[0, 0], 1]);
  assert.deepEqual([s.gold, s.heroes.map((h) => h.xp), s.kills], [before.gold, before.xp, before.kills]);
  assert.deepEqual(s.beaten.hard, ["ignivar"]);
});

test("beating the seven on one difficulty gives one Lord call there", () => {
  const s = ready();
  for (const id of ELEMENT_BOSSES) s.souls[BOSSES[id].element] = 2000;
  for (const id of ELEMENT_BOSSES) {
    assert.deepEqual(s.lordCalls, {});
    summonBoss(s, id, "easy", s.seenAt);
    fightOut(s);
  }
  assert.deepEqual([s.lordCalls, s.beaten], [{ easy: 1 }, { easy: [] }]);
  const essence = s.essence;
  summonBoss(s, LORD, "easy", s.seenAt);
  assert.equal(s.lordCalls.easy, 1);
  fightOut(s);
  assert.equal(s.lordCalls.easy, 0);
  assert.deepEqual([s.essence - essence, pieces(s).slice(0, 3)], [600, pieces(s).slice(0, 3)]);
});

const takes = (boss: BossId, element: Element): number => bossFoe(boss, "easy").takes[element] ?? 1;

test("each boss is immune to its own element, weak to its opposite and close to 100% elsewhere", () => {
  // Físico, Fogo, Gelo, Raio, Terra, Luz, Trevas, em %.
  const approved: Readonly<Partial<Record<BossId, readonly number[]>>> = {
    brakkar: [0, 100, 100, 130, 85, 100, 105],
    ignivar: [100, 0, 130, 100, 85, 95, 100],
    skadryn: [105, 130, 0, 85, 100, 100, 95],
    voltharion: [100, 105, 95, 0, 130, 100, 100],
    morgrum: [105, 130, 100, 85, 0, 100, 95],
    serapheon: [100, 95, 105, 100, 100, 0, 130],
    nyxara: [95, 100, 85, 100, 100, 130, 0],
  };
  for (const id of ELEMENT_BOSSES) assert.deepEqual((Object.keys(ELEMENTS) as Element[]).map((element) => Math.round(takes(id, element) * 100)), approved[id], id);
});

test("the Lord only fears physical blows", () => {
  for (const element of Object.keys(ELEMENTS) as Element[]) assert.equal(takes(LORD, element), element === "fisico" ? 1.3 : 0.05, element);
});

test("penetration does not get through a physical immunity", () => {
  assert.equal(matchup("fisico", bossFoe("brakkar", "easy"), 0.5), 0);
});

test("every class is strong against some boss", () => {
  for (const cls of CLASS_IDS) {
    assert.ok(BOSS_IDS.some((boss) => elementsOf(cls).some((element) => takes(boss, element) > 1)), cls);
  }
});

test("the chance of each rarity is the approved one", () => {
  const percent = (boss: BossId) => DIFFICULTY_IDS.map((difficulty) => oddsOf(boss, difficulty));
  for (const boss of ELEMENT_BOSSES) assert.deepEqual(percent(boss), [[0, 0, 27, 70, 2.8, 0.2], [0, 0, 0, 59, 40, 1], [0, 0, 0, 0, 75, 25]]);
  assert.deepEqual(percent(LORD), [[0, 0, 0, 80, 17, 3], [0, 0, 0, 0, 80, 20], [0, 0, 0, 0, 0, 90, 10]]);
});

test("Celestial only drops from the Lord on Inferno", () => {
  const celestial = TIERS.length - 1;
  for (const boss of BOSS_IDS) for (const difficulty of DIFFICULTY_IDS) {
    assert.equal((oddsOf(boss, difficulty)[celestial] ?? 0) > 0, boss === LORD && difficulty === "inferno", `${boss} ${difficulty}`);
  }
  assert.equal(HUNT_DROPS[celestial] ?? 0, 0);
  assert.equal(BOSS_DROPS[celestial] ?? 0, 0);
});

const wands = (s: GameState): number[] => [0, 1, 2].map((size) => Object.values(s.wands).reduce((sum, stock) => sum + stock[size], 0));

test("only the first win over a boss on a difficulty gives three training wands, one size up each step", () => {
  const s = ready();
  s.souls.fogo = 100_000;
  const win = (difficulty: Difficulty): number[] => {
    summonBoss(s, "ignivar", difficulty, s.seenAt);
    fightOut(s);
    return wands(s);
  };
  assert.deepEqual(win("easy"), [3, 0, 0]);
  assert.equal(Object.values(s.wands).filter((stock) => stock[0]).length, 3, "três maestrias diferentes");
  assert.deepEqual(win("easy"), [3, 0, 0]);
  assert.deepEqual(win("hard"), [3, 3, 0]);
  assert.deepEqual(win("inferno"), [3, 3, 3]);
  assert.deepEqual(win("inferno"), [3, 3, 3]);
  const trained = new Set(s.heroes.flatMap(({ cls }) => CLASSES[cls].skills));
  for (const [skill, stock] of Object.entries(s.wands)) if (stock.some(Boolean)) assert.ok(trained.has(skill as never), skill);
});

test("a team that trains fewer than three masteries still gets three wands", () => {
  const s = ready();
  s.heroes = s.heroes.filter(({ cls }) => cls === "warrior");
  s.team = ["warrior"];
  s.souls.fogo = 2000;
  summonBoss(s, "ignivar", "easy", s.seenAt);
  fightOut(s);
  assert.deepEqual([s.wands.attack[0] + s.wands.resistance[0], wands(s)], [3, [3, 0, 0]]);
});

test("losing gives no wand and keeps the first win for later", () => {
  const s = ready(1);
  s.souls.fogo = 10_000;
  summonBoss(s, "ignivar", "inferno", s.seenAt);
  fightOut(s);
  assert.deepEqual([wands(s), s.firstWins], [[0, 0, 0], {}]);
});

test("a save from before the trophies still owes every first win", () => {
  const { firstWins, ...old } = ready();
  const chest = newReport(1) as Partial<Report>;
  delete chest.wandsWon;
  const s = upgrade({ ...withOldWork(old as GameState), version: 19, chest });
  assert.deepEqual([s.version, s.firstWins, s.chest!.wandsWon], [STATE_VERSION, {}, {}]);
});

test("repeating one of the seven pays only essence, on the difficulty already won", () => {
  const s = ready();
  s.souls.fogo = 100_000;
  const win = (difficulty: Difficulty) => {
    const before = [s.essence, s.materials.heart, pieces(s).reduce((a, b) => a + b)];
    summonBoss(s, "ignivar", difficulty, s.seenAt);
    fightOut(s);
    return [s.essence - before[0], s.materials.heart - before[1], pieces(s).reduce((a, b) => a + b) - before[2]];
  };
  assert.deepEqual(win("hard"), [300, 1, 1]);
  assert.deepEqual(win("hard"), [300, 0, 0]);
  assert.deepEqual(win("inferno"), [800, 2, 1], "a primeira vitória é por dificuldade");
});

test("the Lord pays in full every time", () => {
  const s = ready();
  s.lordCalls.easy = 2;
  for (let fight = 1; fight <= 2; fight++) {
    summonBoss(s, LORD, "easy", s.seenAt);
    fightOut(s);
    assert.deepEqual([s.essence, s.materials.heart, pieces(s).reduce((a, b) => a + b)], [600 * fight, fight, fight]);
  }
});
