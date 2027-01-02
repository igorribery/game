import assert from "node:assert/strict";
import { test } from "node:test";
import { ABILITIES } from "../../shared/abilities.js";
import { advance } from "../../shared/advance.js";
import { attackOf, CLASS_IDS, healthOf, ITEM_LEVELS, PIECES, placeOf, slotAt, slotsOf, TIERS, type ClassId } from "../../shared/catalog.js";
import { newGame as freshGame, noMaterials, STATE_VERSION, toFighter, type GameState, type Hero } from "../../shared/state.js";
import { upgrade } from "../../shared/upgrade.js";
import { WAND_SIZES } from "../../shared/wands.js";
import { cancelOrder, order } from "../../shared/work.js";
import { oldGame as newGame, oldReport } from "./old-saves.js";

/** Mochila como as versões 1 a 3 gravavam: 6 tipos de peça, sem classe. */
const oldBag = () => Array.from({ length: 6 }, () => TIERS.map(() => 0));

/** Mochila da versão 4: 22 peças sem nível. */
const bagOf4 = () => Array.from({ length: 22 }, () => TIERS.map(() => 0));
/** Só as peças dos espaços que já existiam até a versão 7. */
const oldGear = ({ gear }: Hero) => Object.fromEntries(Object.entries(gear).filter(([slot]) => Number(slot) < 22));
const oldStock = (state: GameState) => state.bag.slice(0, 22 * 7).flat().reduce((a, b) => a + b);
/** Varinhas até a versão 9: guardadas por vocação, e a aberta com a maestria escolhida. */
const classWands = (): any => Object.fromEntries(CLASS_IDS.map((cls) => [cls, [0, 0, 0]]));
const noWand = { skill: null, charges: 0 };
const worn = (kind: number, tier: number) => ({ kind, tier });

/** Jogo como a versão 1 gravava. */
const old = () => ({
  ...newGame("mage", 0, 9), bag: oldBag(), version: 1, team: ["paladin", "mage"], record: 26, gold: 900,
  heroes: [
    { cls: "mage", level: 30, xp: 12, skill: 41, skillPoints: 7, gear: { 2: 1, 4: 0, 5: 0 } },
    { cls: "paladin", level: 21, xp: 0, skill: 33, skillPoints: 0, gear: { 1: 2, 4: 0, 5: 0 } },
  ],
  chest: { ...oldReport("mage", 0, 9, 60_000), items: oldBag(), made: undefined, levels: { paladin: 2, mage: 1 } },
});

test("a game saved before the vocations keeps everything it had", () => {
  const saved: any = old();
  delete saved.chest.made;
  const state = upgrade(saved);
  assert.equal(state.version, STATE_VERSION);
  assert.deepEqual(state.team, ["archer", "mage"]);
  assert.deepEqual({ ...state.heroes[0], gear: oldGear(state.heroes[0]) }, { cls: "mage", level: 30, xp: 12, skills: { fire: { level: 41, points: 7 }, lightning: { level: 41, points: 7 } }, focus: null, wand: null, charges: {}, gear: { 7: worn(51, 1), 8: worn(56, 0), 9: worn(63, 0) }, abilities: ["meteor", "thunderbolt"], buffs: {}, autoPotions: false });
  assert.deepEqual(state.heroes[1].skills, { bow: { level: 33, points: 0 }, holy: { level: 33, points: 0 } });
  assert.deepEqual(state.chest!.levels, { archer: 2, mage: 1 });
  assert.deepEqual([state.record, state.gold], [26, 900]);
  assert.ok(advance(state, 3_600_000).kills > 0);
});

test("a current game is not touched", () => {
  const state: GameState = freshGame("priest", 0, 1);
  assert.equal(upgrade(state), state);
});

test("a game saved before the ruler keeps heroes, items and record, and restarts its floor", () => {
  const { ruler: _ruler, activity: _activity, ...rest } = newGame("mage", 0, 9);
  const chest: any = oldReport("mage", 0, 9, 600_000);
  for (const key of ["bosses", "trainingSeconds", "skills", "materials", "made", "elixirs", "work", "wands"]) delete chest[key];
  chest.items = oldBag();
  const saved: any = { ...structuredClone(rest), bag: oldBag(), version: 2, record: 26, gold: 900, chest, hunt: { id: "bugs", floor: 25, home: 26, locked: true, wins: 7, need: 10 } };
  saved.bag[2][3] = 4;
  saved.heroes[0].gear = { 2: 3, 4: 1, 5: 0 };
  saved.heroes[0].level = 100; // as peças convertidas têm nível, e o herói precisa alcançá-lo
  const state = upgrade(structuredClone(saved));
  assert.deepEqual([state.version, state.ruler, state.activity, state.record, state.gold], [STATE_VERSION, null, "dungeon", 26, 900]);
  assert.deepEqual([oldGear(state.heroes[0]), state.bag[53][3], state.heroes[0].level], [{ 7: worn(53, 3), 8: worn(58, 1), 9: worn(63, 0) }, 4, saved.heroes[0].level]);
  assert.deepEqual(state.hunt, { id: "bugs", floor: 10, home: 10, locked: true, wave: 0, vitals: [], wins: 0, need: 1, falls: 0, shielded: false, challenge: false }); // força 25 passa do andar 10
  advance(state, 3_600_000);
  assert.equal(state.chest!.seconds, 600 + 3600);
});

test("pieces that served many classes go to the heroes of the account, and none is lost", () => {
  const saved: any = { ...newGame("mage", 500, 9), version: 3, bag: oldBag(), gold: 900, essence: 70 };
  saved.heroes = [
    { ...saved.heroes[0], gear: { 2: 3, 4: 1, 5: 0 } },
    { ...newGame("warrior", 0, 1).heroes[0], gear: { 0: 2, 3: 0, 4: 0, 5: 4 } },
  ];
  for (const hero of saved.heroes) hero.level = 100;
  saved.bag[4][2] = 5; // elmos: divididos entre os dois
  saved.bag[2][1] = 3; // cajados: só o mago usa
  saved.bag[1][6] = 2; // arcos: ninguém usa ainda
  for (const key of ["materials", "elixirs", "work"]) delete saved[key];
  const state = upgrade(structuredClone(saved));
  const owned = (name: string, tier: number) => state.bag[PIECES.findIndex((piece) => piece.name === name)][tier];
  assert.deepEqual([owned("Elmo do Touro", 2), owned("Chapéu do Mestre", 2)], [3, 2]);
  assert.deepEqual([owned("Cajado de Fogo", 1), owned("Vento do Norte", 6)], [3, 2]);
  assert.equal(oldStock(state), 10);
  assert.deepEqual(state.heroes.slice(0, saved.heroes.length).map(oldGear), [{ 7: worn(53, 3), 8: worn(58, 1), 9: worn(63, 0) }, { 0: worn(3, 2), 1: worn(7, 0), 2: worn(14, 0), 3: worn(26, 4) }]);
  assert.deepEqual([state.gold, state.essence, state.materials, state.work.clock], [900, 70, noMaterials(), 500]);
  assert.ok(advance(state, 3_600_000).kills > 0);
});

test("pieces without level get the lowest one that keeps their strength, and queue and chest follow", () => {
  const saved: any = { ...newGame("warrior", 0, 9), version: 4, bag: bagOf4() };
  saved.heroes[0].gear = { 0: 0, 1: 0, 2: 0, 3: 2 };
  saved.heroes[0].level = 100;
  saved.hunt = { ...saved.hunt, vitals: undefined, wave: 3, life: 0.4, floor: 9, wins: 2, need: 3 };
  saved.record = 20;
  saved.work.queues.forge = [{ kind: 3, tier: 2, count: 2 }];
  saved.chest = { ...oldReport("warrior", 0, 9, 60_000), items: bagOf4(), made: bagOf4() };
  saved.chest.made[3][1] = 2;
  const OLD = [1, 1.4, 2, 3, 4.5, 7, 11], BY_LEVEL = [1, 1.15, 1.35, 1.6, 1.9, 2.25, 2.7];
  saved.bag.forEach((row: number[]) => row.forEach((_, tier) => { row[tier] = tier + 1; }));
  const state = upgrade(structuredClone(saved));
  const forged = ["Peitoral Gasto", "Perneiras Gastas"].map((name) => PIECES.findIndex((piece) => piece.name === name));
  for (const kind of forged) { // o que estava na fila saiu pronto
    assert.equal(state.bag[kind][2], 2);
    state.bag[kind][2] = 0;
  }
  assert.equal(oldStock(state), 22 * 28);
  state.bag.forEach((row, kind) => row.forEach((count, tier) => {
    if (count && tier < 5) assert.ok(BY_LEVEL[ITEM_LEVELS.indexOf(PIECES[kind].level as 1)] * TIERS[tier].power >= OLD[tier]);
    if (count && tier >= 5) assert.equal(PIECES[kind].level, 100);
  }));
  assert.deepEqual(state.heroes[0].gear[3], worn(24, 2));
  assert.ok(toFighter(state.heroes[0]).health > 0);
  assert.deepEqual([state.hunt.wave, state.hunt.vitals, state.hunt.floor, state.hunt.wins], [0, [], 6, 2]); // força 9 é o andar 6 do Porão
  assert.ok(!("life" in state.hunt));
  assert.ok(advance(state, 3_600_000).kills > 0);
});

test("a game saved before the wands keeps its skills, and the warrior learns resistance", () => {
  const saved: any = { ...newGame("warrior", 0, 9), version: 5 };
  delete saved.wands;
  delete saved.heroes[0].wand;
  saved.heroes[0].skills = { attack: { level: 41, points: 7 }, defense: { level: 33, points: 2 } };
  saved.hunt = { ...saved.hunt, floor: 9, wave: 3, wins: 1, need: 3 };
  saved.record = 20;
  saved.chest = { ...oldReport("warrior", 0, 9, 60_000), wands: undefined };
  delete saved.chest.wands;
  const state = upgrade(structuredClone(saved));
  assert.deepEqual(state.heroes[0].skills, { ...saved.heroes[0].skills, resistance: { level: 10, points: 0 } });
  assert.deepEqual([state.version, state.record, state.hunt.floor, state.hunt.wave, state.hunt.wins], [STATE_VERSION, 20, 6, 0, 1]);
  assert.deepEqual([state.heroes[0].wand, state.wands.attack, state.chest!.wands], [null, [0, 0, 0], {}]);
  assert.ok(advance(state, 3_600_000).kills > 0);
});

test("the druid's light becomes ice at the same level, and the archer learns light without slowing the bow", () => {
  const { heroes: [druid] } = newGame("druid", 0, 9);
  const { heroes: [archer] } = newGame("archer", 0, 9);
  const saved: any = { ...newGame("druid", 0, 9), version: 6, wands: classWands(), heroes: [
    { ...druid, skills: { light: { level: 44, points: 3 }, earth: { level: 30, points: 1 } }, focus: "light", wand: { skill: "light", charges: 90 } },
    { ...archer, skills: { bow: { level: 50, points: 2 } }, wand: noWand },
  ] };
  saved.chest = { ...oldReport("druid", 0, 9, 60_000), skills: { druid: { light: 2 } } };
  const state = upgrade(structuredClone(saved));
  assert.deepEqual(state.heroes[0].skills, { ice: { level: 44, points: 3 }, earth: { level: 30, points: 1 } });
  assert.deepEqual([state.heroes[0].focus, state.heroes[0].wand, state.heroes[0].charges], ["ice", "ice", { ice: 135 }]);
  assert.deepEqual([state.heroes[1].skills, state.heroes[1].focus], [{ bow: { level: 50, points: 2 }, holy: { level: 10, points: 0 } }, "bow"]);
  assert.deepEqual(state.chest!.skills, { druid: { ice: 2 } });
  assert.ok(advance(state, 3_600_000).kills > 0);
});

test("a game with four pieces gets the other four at the same strength, on every hero and in the bag", () => {
  for (const cls of CLASS_IDS) {
    const { heroes: [hero], ...rest } = newGame(cls, 0, 9);
    const saved: any = { ...rest, version: 7, wands: classWands(), bag: Array.from({ length: 154 }, () => TIERS.map(() => 0)), heroes: [{ ...hero, level: 40, wand: noWand }] };
    const first = slotsOf(cls)[0];
    saved.heroes[0].gear = Object.fromEntries(slotsOf(cls).filter((slot) => slot < 22).map((slot) => [slot, worn(slot * 7 + 3, 3)]));
    saved.bag[first * 7 + 4][2] = 3;
    saved.work.queues.forge = [{ kind: first * 7, tier: 1, count: 2 }];
    saved.chest = { ...oldReport(cls, 0, 9, 600_000), items: structuredClone(saved.bag), made: structuredClone(saved.bag) };
    const state = upgrade(structuredClone(saved));
    const fighter = toFighter(state.heroes[0]);
    const whole = slotsOf(cls).map((slot) => slot * 7 + 3);
    assert.equal(Object.keys(state.heroes[0].gear).length, slotsOf(cls).length, cls);
    assert.ok(Math.abs(fighter.attack - whole.reduce((sum, kind) => sum + attackOf(kind, 3), 0)) < 1e-9 && Math.abs(fighter.health - whole.reduce((sum, kind) => sum + healthOf(kind, 3), 0)) < 1e-9, cls);
    assert.equal(state.bag[slotAt(cls, "ring")! * 7 + 4][2], 3, "o anel acompanha a arma guardada");
    assert.deepEqual([state.bag.length, state.chest!.items.length], [486, 486]);
    assert.ok(state.bag.flat().reduce((a, b) => a + b) >= 3 + 2 + 2, "a peça da fila e as que nascem com ela saíram prontas");
    assert.ok(advance(state, 3_600_000).kills > 0);
  }
});

test("a game saved before level 150 keeps every item and material, and gets room for the new ones", () => {
  const game = newGame("mage", 0, 9);
  const saved: any = { ...game, version: 12, bag: game.bag.slice(0, 378), materials: { ...game.materials, gem6: 5, scale: 9 } };
  for (const id of ["metal7", "metal8"]) delete saved.materials[id];
  saved.bag[377][6] = 2;
  saved.chest = { ...oldReport("mage", 0, 9, 60_000) };
  saved.chest.items = saved.chest.items.slice(0, 378);
  const state = upgrade(structuredClone(saved));
  assert.deepEqual([state.version, state.bag.length, state.chest!.items.length], [STATE_VERSION, 486, 486]);
  assert.deepEqual([state.bag[377][6], state.materials.gem6, state.materials.scale, state.materials.metal7, state.materials.metal8], [2, 5, 9, 0, 0]);
  assert.deepEqual(state.heroes.slice(0, saved.heroes.length), saved.heroes);
  assert.ok(advance(state, 3_600_000).kills > 0);
});

test("an empty place stays empty after the new places arrive", () => {
  const { heroes: [hero], ...rest } = newGame("druid", 0, 9);
  const [branch] = slotsOf("druid");
  const state = upgrade({ ...rest, version: 7, wands: classWands(), heroes: [{ ...hero, wand: noWand, gear: { [branch]: worn(branch * 7, 2) } }] });
  assert.deepEqual(Object.keys(state.heroes[0].gear).map((slot) => placeOf(Number(slot))).sort(), ["off", "ring", "weapon"]);
});

test("a game with one spell per hero gets two abilities on each, and restarts its floor", () => {
  const heroes = CLASS_IDS.map((cls) => {
    const { abilities, ...hero } = newGame(cls, 0, 9).heroes[0];
    return { ...hero, wand: noWand };
  });
  const game = newGame("mage", 0, 9);
  const saved: any = { ...game, version: 8, wands: classWands(), heroes, team: ["warrior", "priest", "mage"], hunt: { ...game.hunt, wave: 3, vitals: [{ life: 0.4, ready: 2 }, { life: 1, ready: 0 }, { life: 1, ready: 1 }] } };
  const state = upgrade(structuredClone(saved));
  assert.equal(state.version, STATE_VERSION);
  for (const { cls, abilities } of state.heroes) {
    assert.equal(new Set(abilities).size, 2, cls);
    assert.ok(abilities.every((id) => ABILITIES[id].cls === cls), cls);
  }
  assert.deepEqual([state.hunt.floor, state.hunt.wave, state.hunt.vitals], [game.hunt.floor, 0, []]);
  assert.ok(advance(state, 3_600_000).kills > 0);
});

test("a game with one wand per vocation keeps every skill and charge, and the new skills start as strong as the old ones", () => {
  const before = (cls: ClassId, skills: object, more = {}): any => ({ ...newGame(cls, 0, 9).heroes[0], level: 13, skills, focus: null, wand: noWand, charges: undefined, ...more });
  const saved: any = { ...newGame("warrior", 0, 9), version: 9, wands: { ...classWands(), mage: [2, 1, 0], arbalist: [0, 0, 3] }, team: ["warrior"], heroes: [
    before("warrior", { attack: { level: 55, points: 4 }, defense: { level: 28, points: 1 }, resistance: { level: 47, points: 2 } }, { focus: "resistance", wand: { skill: "resistance", charges: 40 } }),
    before("mage", { fire: { level: 49, points: 8 }, lightning: { level: 55, points: 9 } }, { focus: "lightning", wand: { skill: "fire", charges: 120 } }),
    before("warlock", { dark: { level: 55, points: 30 } }),
    before("arbalist", { crossbow: { level: 54, points: 7 } }, { wand: { skill: null, charges: 60 } }),
  ] };
  const state = upgrade(structuredClone(saved));
  assert.equal(state.version, STATE_VERSION);
  const [warrior, mage, warlock, arbalist] = state.heroes;
  assert.deepEqual([warrior.skills, mage.skills], [saved.heroes[0].skills, saved.heroes[1].skills]);
  assert.deepEqual(warlock.skills, { dark: { level: 55, points: 30 }, lifesteal: { level: 55, points: 0 } });
  assert.deepEqual(arbalist.skills, { crossbow: { level: 54, points: 7 }, penetration: { level: 54, points: 0 } });
  assert.deepEqual([warrior.focus, mage.focus], [null, "lightning"], "o foco do Guerreiro valia só para um lado do treino");
  assert.deepEqual([warrior.wand, warrior.charges], ["attack", { attack: 60 }], "cargas baratas não viram escudo elemental");
  assert.deepEqual([mage.wand, mage.charges, state.wands.fire, state.wands.lightning], ["fire", { fire: 180 }, [5, 1, 0], [0, 0, 0]]);
  assert.deepEqual([arbalist.wand, arbalist.charges, state.wands.crossbow], [null, { crossbow: 90 }, [0, 4, 4]]);
  assert.ok(advance(state, 3_600_000).kills > 0);
});

test("the old materials become those of the best band the heroes can use, and none is lost", () => {
  const game = newGame("mage", 0, 9);
  const saved: any = { ...game, version: 10, heroes: [{ ...game.heroes[0], level: 27 }], materials: { hide: 7, chitin: 5, iron: 3, fang: 2, slime: 9, horn: 1, scale: 4 } };
  saved.chest = { ...oldReport("mage", 0, 9, 60_000), materials: { hide: 2, slime: 1 } };
  const state = upgrade(structuredClone(saved));
  assert.deepEqual(state.materials, { ...noMaterials(), leather2: 7, gem2: 5, metal2: 3, bone2: 2, slime: 9, horn: 1, scale: 4 });
  assert.deepEqual([state.version, state.chest!.materials], [STATE_VERSION, { leather2: 2, slime: 1 }]);
  assert.ok(advance(state, 3_600_000).kills > 0);
});

test("an account with endless floors starts each open dungeon on the equivalent floor", () => {
  const saved: any = { ...newGame("warrior", 0, 9), version: 11, record: 40, gold: 900 };
  for (const key of ["cleared", "keys", "slain"]) delete saved[key];
  saved.heroes[0].level = 20;
  saved.hunt = { id: "rats", floor: 40, home: 3, locked: false, wave: 4, vitals: [{ life: 0.5, ready: [] }], wins: 0, need: 1, falls: 0, shielded: false };
  const state = upgrade(structuredClone(saved));
  assert.deepEqual([state.version, state.record, state.gold, state.keys, state.slain], [STATE_VERSION, 40, 900, {}, {}]);
  // Porão: força 16,3 no andar 10, tudo vencido. Faixa 8: 13 + 2,2 × 9 = 32,8, também. Faixa 20: 32 a 40 são 4 andares.
  assert.deepEqual([state.cleared.rats, state.cleared.ossuary, state.cleared.trolls, state.cleared.orcs], [10, 10, 3, undefined]);
  assert.deepEqual([state.hunt.floor, state.hunt.home, state.hunt.wave, state.hunt.vitals, state.hunt.challenge], [10, 2, 0, [], false]);
});

test("an account without potions gets them empty, and the elixir lots in the queue give back what they cost", () => {
  const game: any = newGame("warrior", 0, 9);
  game.gold = 100;
  game.work.queues.alchemy = [{ grade: 5, count: 2 }];
  for (const id of Object.keys(game.materials)) if (id.startsWith("extract_")) delete game.materials[id];
  for (const key of ["potions", "autoElixir"]) delete game[key];
  for (const key of ["buffs", "autoPotions"]) delete game.heroes[0][key];
  const state = upgrade({ ...structuredClone(game), version: 14 });
  assert.deepEqual([state.version, state.potions, state.autoElixir, state.materials], [STATE_VERSION, {}, true, noMaterials()]);
  assert.deepEqual([state.heroes[0].buffs, state.heroes[0].autoPotions], [{}, false]);
  cancelOrder(state, 0, { grade: 5, count: 1 });
  assert.equal(state.gold, 100 + 2 * 2392);
});

test("lots queued when every grade took 5 of its material give back 5, and new ones do not join them", () => {
  const game: any = newGame("warrior", 0, 9);
  Object.assign(game, { version: 29, gold: 1e6 });
  game.work.skills.alchemy.level = 30;
  game.work.queue = [{ grade: 9, count: 2 }, { potion: "xp", count: 1 }, { grade: 8, count: 3 }];
  const state = upgrade(structuredClone(game));
  assert.equal(state.version, STATE_VERSION);
  state.materials.slime = 11;
  order(state, { grade: 8, count: 1 });
  assert.deepEqual(state.work.queue.map(({ count }) => count), [2, 1, 3, 1]);
  cancelOrder(state, 3, { grade: 8, count: 1 });
  cancelOrder(state, 2, { grade: 8, count: 1 });
  cancelOrder(state, 1, { potion: "xp", count: 1 });
  cancelOrder(state, 0, { grade: 9, count: 1 });
  assert.deepEqual([state.materials.slime, state.materials.horn, state.materials.heart], [11 + 15, 10, 1]);
});

test("an account from before the buildings starts with all of them small and loses nothing", () => {
  const game: any = newGame("warrior", 0, 9);
  Object.assign(game, { gold: 48_025, essence: 7, version: 20 });
  game.materials.metal3 = 55;
  game.bag[3][2] = 4;
  delete game.buildings;
  delete game.brewSeed;
  const state = upgrade(structuredClone(game));
  assert.deepEqual([state.version, Object.values(state.buildings)], [STATE_VERSION, [0, 0, 0, 0, 0, 0]]);
  assert.ok(Number.isInteger(state.brewSeed));
  assert.deepEqual([state.gold, state.essence, state.materials, state.bag, state.heroes.slice(0, game.heroes.length)], [game.gold, game.essence, game.materials, game.bag, game.heroes]);
});

test("what was queued at the forge comes out ready, with its points, and the alchemy goes on", () => {
  const game: any = newGame("warrior", 0, 9);
  Object.assign(game, { version: 21, gold: 77 });
  game.materials.metal2 = 9;
  game.work.queues = { forge: [{ kind: 40, tier: 3, count: 2, paid: { metal0: 1 } }, { kind: 3, tier: 0, count: 5 }], alchemy: [{ grade: 2, count: 3 }] };
  game.work.elapsed = { forge: 100_000, alchemy: 7000 };
  game.chest = oldReport("warrior", 0, 9, 600_000);
  const state = upgrade(structuredClone(game));
  assert.deepEqual([state.bag[40][3], state.bag[3][0], state.gold, state.materials], [2, 5, 77, game.materials]);
  assert.deepEqual(state.work, { queue: [{ grade: 2, count: 3, paidMaterials: { slime: 5 } }], elapsed: 7000, skills: { forge: { level: 3, points: 260 - 90 - 90 * 1.1 }, alchemy: { level: 1, points: 0 } }, clock: 0 });
  assert.ok(!("made" in state.chest!) && !("capped" in state.chest!));
  assert.equal(state.chest!.rested, false);
  assert.equal(upgrade(state), state);
  assert.ok(advance(state, 3_600_000).kills > 0);
});

test("the recharges kept by place go to the abilities in those places, without counting the passive", () => {
  const game: any = newGame("warrior", 0, 9);
  game.heroes[0].abilities = ["lastStand", "whirl"];
  Object.assign(game, { version: 26, hunt: { ...game.hunt, wave: 2, vitals: [{ life: 0.5, ready: [4] }] } });
  game.work.queue = [];
  const state = upgrade(structuredClone(game));
  assert.deepEqual([state.version, state.hunt.vitals], [STATE_VERSION, [{ life: 0.5, ready: { whirl: 4 } }]]);
});

test("an account from just before the seven heroes also gets the building fix of the next version", () => {
  const game: any = newGame("warrior", 0, 9);
  Object.assign(game, { version: 24, buildings: Object.fromEntries(Object.keys(game.buildings).map((id) => [id, 3])) });
  game.work.queue = [];
  const state = upgrade(structuredClone(game));
  assert.ok(Object.values(state.buildings).every((level) => level === 2));
});

// A carga caiu de 30 para 20 pontos: o que já era do jogador continua valendo pelo menos o mesmo treino.
test("wands bought before the 8-hour ones are worth at least the same training, and little more", () => {
  const POINTS = { before: 30, now: 20 };
  for (const stock of [[0, 0, 0], [1, 1, 1], [2, 2, 2], [3, 0, 1], [0, 5, 3], [7, 1, 0]]) {
    const game: any = newGame("mage", 0, 9);
    Object.assign(game, { version: 30, wands: { ...game.wands, fire: stock } });
    game.heroes[0].charges = { fire: 100.5 };
    const state = upgrade(game);
    const chargesIn = (wands: number[]) => wands.reduce((sum, count, size) => sum + count * WAND_SIZES[size].charges, 0);
    const gained = chargesIn(state.wands.fire) * POINTS.now - chargesIn(stock) * POINTS.before;
    assert.ok(gained >= 0 && gained <= 350 * POINTS.now, `${stock}: ${gained}`);
    assert.equal(state.heroes[0].charges.fire, 150.75);
  }
});

test("the archer's two choices that left give their places, and the recharge, to the ones that came", () => {
  const game: any = newGame("archer", 0, 9);
  game.heroes[0].abilities = ["hunterMark", "barbedTips"];
  game.heroes[0].nextAbilities = ["barbedTips", "arrowRain"];
  Object.assign(game, { version: 31, hunt: { ...game.hunt, wave: 2, vitals: [{ life: 0.5, ready: { hunterMark: 4, arrowRain: 1 } }] } });
  const state = upgrade(structuredClone(game));
  assert.deepEqual([state.version, state.heroes[0].abilities, state.heroes[0].nextAbilities], [STATE_VERSION, ["elvenFlash", "vitalLight"], ["vitalLight", "arrowRain"]]);
  assert.deepEqual(state.hunt.vitals, [{ life: 0.5, ready: { elvenFlash: 4, arrowRain: 1 } }]);
  const older: any = { ...structuredClone(game), version: 26, hunt: { ...game.hunt, vitals: [{ life: 0.5, ready: [4] }] } };
  older.heroes[0].abilities = ["barbedTips", "hunterMark"];
  older.work.queue = [];
  assert.deepEqual(upgrade(older).hunt.vitals, [{ life: 0.5, ready: { elvenFlash: 4 } }]);
});
