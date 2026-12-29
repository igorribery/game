import assert from "node:assert/strict";
import { test } from "node:test";
import { advance } from "../../shared/advance.js";
import { ITEM_LEVELS, PIECES, placeOf, rankOf, TIERS } from "../../shared/catalog.js";
import { familiesOf, FAMILIES, MATERIAL_IDS, MATERIALS } from "../../shared/materials.js";
import { HUNTS, rankIn } from "../../shared/dungeons.js";
import { fuseCost, melt, sell } from "../../shared/items.js";
import { newGame, RuleError, startTraining, type GameState } from "../../shared/state.js";
import { cancelOrder, elixirRecipe, goToWork, order, PIECE_RECIPES, pieceRecipe, salvage, workCost } from "../../shared/work.js";

const MINUTE = 60_000, HOUR = 60 * MINUTE;
/** Tempo de uma peça Comum. */
const PIECE = PIECE_RECIPES[0].seconds * 1000;

/** Conta com o time treinando: só o rei muda o estoque. */
function rich(): GameState {
  const s = newGame("warrior", 0, 3);
  startTraining(s, 0);
  s.gold = 1e6;
  for (const id of Object.keys(s.materials) as (keyof GameState["materials"])[]) s.materials[id] = 10_000;
  return s;
}
const refusesUnchanged = (s: GameState, fn: () => void) => {
  const before = structuredClone(s);
  assert.throws(fn, RuleError);
  assert.deepEqual(s, before);
};

test("the forge takes the price up front and delivers one piece at a time", () => {
  const s = rich();
  order(s, { kind: 0, tier: 0, count: 8 });
  assert.deepEqual([s.gold, s.materials.metal0], [1e6 - 160, 9968]);
  advance(s, PIECE - 1);
  assert.equal(s.bag[0][0], 0);
  advance(s, PIECE);
  assert.equal(s.bag[0][0], 1);
  advance(s, HOUR);
  assert.deepEqual([s.bag[0][0], s.work.queues.forge], [8, []]);
  assert.deepEqual(s.work.skills.forge, { level: 2, points: 2 });
});

test("working away yields exactly the same as watching, and stops at twelve hours", () => {
  const games = [rich(), rich()];
  for (const s of games) {
    order(s, { kind: 0, tier: 0, count: 7 });
    order(s, { grade: 1, count: 9 });
    for (let i = 0; i < 2; i++) order(s, { kind: 21, tier: 0, count: 999 });
  }
  advance(games[0], 5 * HOUR);
  for (let t = 13_000; t < 5 * HOUR; t += 13_000) advance(games[1], t);
  advance(games[1], 5 * HOUR);
  assert.deepEqual({ ...games[1], chest: null }, { ...games[0], chest: null });
  const report = advance(games[0], 5 * HOUR + 50 * HOUR);
  assert.equal(report.made[21][0], (12 * HOUR) / PIECE);
});

test("only making things raises the skill of that place", () => {
  const s = rich();
  order(s, { kind: 0, tier: 0, count: 8 });
  const report = advance(s, HOUR);
  assert.equal(workCost(1), 30);
  assert.deepEqual([s.work.skills.forge.level, report.work], [2, { forge: 1 }]);
  assert.equal(s.work.skills.alchemy.level, 1);
});

test("the ruler works in one place at a time, and the other queue waits", () => {
  const s = rich();
  order(s, { kind: 0, tier: 0, count: 2 });
  order(s, { grade: 1, count: 1 });
  advance(s, PIECE / 2);
  goToWork(s, "alchemy");
  advance(s, PIECE / 2 + 5 * MINUTE);
  assert.deepEqual([s.elixirs[1], s.bag[0][0]], [10, 0]);
  advance(s, PIECE + 5 * MINUTE);
  assert.deepEqual([s.work.place, s.bag[0][0]], ["forge", 1], "volta à forja e termina o que estava no meio");
});

test("an idle ruler goes to the new order at once", () => {
  const s = rich();
  goToWork(s, "alchemy");
  order(s, { kind: 0, tier: 0, count: 1 });
  assert.equal(s.work.place, "forge");
  order(s, { grade: 1, count: 1 });
  assert.equal(s.work.place, "forge");
});

test("canceling gives back exactly what was not made", () => {
  const s = rich();
  order(s, { kind: 0, tier: 0, count: 5 });
  advance(s, PIECE * 1.5);
  cancelOrder(s, "forge", 0, { kind: 0, tier: 0, count: 1 });
  assert.deepEqual([s.gold, s.materials.metal0, s.work.elapsed.forge], [1e6 - 20, 9996, 0]);
  refusesUnchanged(s, () => cancelOrder(s, "forge", 0, { kind: 0, tier: 0, count: 1 }));
  order(s, { kind: 7, tier: 0, count: 1 });
  refusesUnchanged(s, () => cancelOrder(s, "forge", 0, { kind: 0, tier: 0, count: 1 }));
  refusesUnchanged(s, () => cancelOrder(s, "__proto__" as never, 0, { grade: 1, count: 1 }));
});

test("orders refuse what the ruler cannot make and change nothing", () => {
  const s = rich();
  const bad = [
    { kind: 0, tier: 1, count: 1 }, { kind: 0, tier: 6, count: 1 }, { kind: PIECES.length, tier: 0, count: 1 }, { kind: "0", tier: 0, count: 1 },
    { kind: 0, tier: 0, count: 0 }, { kind: 0, tier: 0, count: -5 }, { kind: 0, tier: 0, count: 1.5 }, { kind: 0, tier: 0, count: 1e9 }, { kind: 0, tier: 0 },
    { grade: 2, count: 1 }, { grade: 0, count: 1 }, { grade: 1.5, count: 1 }, { grade: undefined, count: 1 }, { grade: 1, count: NaN },
  ];
  for (const wanted of bad) refusesUnchanged(s, () => order(s, wanted as never));
  s.materials.metal0 = 3;
  refusesUnchanged(s, () => order(s, { kind: 0, tier: 0, count: 1 }));
  s.materials.metal0 = 4;
  s.gold = 19;
  refusesUnchanged(s, () => order(s, { kind: 0, tier: 0, count: 1 }));
});

test("a higher item level costs more gold, the main material of its band, and needs a hero of that level", () => {
  const s = rich();
  const level10 = 1;
  s.heroes[0].level = 9;
  refusesUnchanged(s, () => order(s, { kind: level10, tier: 0, count: 1 }));
  s.heroes[0].level = 10;
  order(s, { kind: level10, tier: 0, count: 1 });
  assert.deepEqual([s.gold, s.materials.metal0, s.materials.metal1], [1e6 - 30, 10_000, 9996]);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map((rank) => pieceRecipe(rank, 0).gold), [20, 30, 50, 80, 120, 160, 240]);
});

test("the elixir gets dearer with the floors and changes material at grade 9", () => {
  assert.deepEqual([elixirRecipe(1).level, elixirRecipe(2).level, elixirRecipe(8).level], [1, 3, 15]);
  assert.equal(elixirRecipe(1).gold, Math.round(350 * 1.04 ** 9));
  assert.deepEqual([elixirRecipe(8).materials, elixirRecipe(9).materials], [{ slime: 5 }, { horn: 5 }]);
});

test("making a piece to sell or melt always loses, and so does fusing it", () => {
  PIECE_RECIPES.forEach((recipe, tier) => {
    const s = rich();
    s.bag[0][tier] = 2;
    assert.ok(sell(s, 0, tier as 0, 1) < recipe.gold);
    const before = { ...s.materials };
    melt(s, 0, tier as 0, 1);
    for (const [id, need] of Object.entries(pieceRecipe(0, tier as 0).materials) as [keyof typeof before, number][]) assert.ok(s.materials[id] - before[id] <= need / 4);
  });
  TIERS.slice(1).forEach((made, tier) => assert.ok(made.sell < 3 * TIERS[tier].sell + fuseCost(0, tier as 0)));
  assert.deepEqual(salvage(0, 6, 1), salvage(0, 3, 1));
});

/** Faixa de um material da forja, pelo número no fim do nome. */
const bandOf = (id: string): number => Number(id.at(-1));
const wantedBy = (kind: number, tier: number) => Object.keys(pieceRecipe(kind, tier as 0).materials) as (keyof GameState["materials"])[];

test("each rarity asks for one more material: the main one of the item's band, the rest from lower bands", () => {
  PIECES.forEach((piece, kind) => {
    const families = familiesOf(piece.cls, placeOf(piece.slot));
    assert.deepEqual([...families].sort(), [...FAMILIES].sort(), piece.name);
    PIECE_RECIPES.forEach((_, tier) => {
      const ids = wantedBy(kind, tier);
      const [own, ...lower] = ids.map(bandOf);
      assert.equal(ids.length, tier + 1, piece.name);
      assert.equal(own, rankOf(kind), piece.name);
      assert.ok(lower.every((band, i) => band <= (lower[i - 1] ?? own) && (own === 0 || band < own)), `${piece.name} ${ids}`);
      // De Raro em diante, sempre há material da metade de baixo.
      if (tier >= 2) assert.ok(lower.at(-1)! <= own / 2, `${piece.name} ${ids}`);
      for (const id of ids) {
        assert.ok(MATERIALS[id].use.startsWith(`Peças de nível ${ITEM_LEVELS[bandOf(id)]}`), id);
        const sources = HUNTS.filter((hunt) => hunt.materials.includes(id));
        assert.ok(sources.length > 0 && sources.every((hunt) => rankIn(hunt) === bandOf(id) && hunt.level <= Math.max(1, piece.level)), id);
      }
    });
  });
  assert.ok(!wantedBy(0, 2).includes("cloth0"), "espada rara não leva tecido");
});

test("level 250 pieces keep every lower dungeon useful, and no band is left behind", () => {
  const top = PIECES.map((_, kind) => kind).filter((kind) => PIECES[kind].level === ITEM_LEVELS.at(-1));
  const wanted = new Map<string, number>();
  for (const kind of top) for (const [id, need] of Object.entries(pieceRecipe(kind, 3).materials)) wanted.set(id, (wanted.get(id) ?? 0) + need!);
  // Com nove faixas, quatro materiais por peça não cobrem todas as famílias de cada uma: as Míticas completam.
  const mythic = new Set(top.flatMap((kind) => wantedBy(kind, 4) as string[]));
  for (const id of MATERIAL_IDS.filter((id) => /\d$/.test(id) && bandOf(id) < ITEM_LEVELS.length - 1)) assert.ok(wanted.has(id) || mythic.has(id), id);
  const total = [...wanted.values()].reduce((a, b) => a + b);
  ITEM_LEVELS.forEach((level, band) => {
    const share = [...wanted].filter(([id]) => bandOf(id) === band).reduce((sum, [, need]) => sum + need, 0) / total;
    assert.ok(share >= 0.05, `nível ${level}: ${share}`);
  });
});

test("making a mythic or a divine directly is never cheaper than fusing it from the rarity below", () => {
  for (const tier of [4, 5] as const) {
    let attempts = 0, reach = 1;
    for (let pity = 0; reach > 1e-9; pity += 10) {
      attempts += reach;
      reach *= 1 - Math.min(100, TIERS[tier - 1].fuse + pity) / 100;
    }
    const below = PIECE_RECIPES[tier - 1], made = PIECE_RECIPES[tier];
    const units = (amounts: readonly number[]) => amounts.reduce((a, b) => a + b);
    assert.ok(made.gold >= attempts * (5 * below.gold + TIERS[tier - 1].fuseGold), `ouro ${tier}`);
    assert.ok(units(made.amounts) >= attempts * 5 * units(below.amounts), `material ${tier}`);
    assert.ok(made.seconds >= attempts * 5 * below.seconds, `tempo ${tier}`);
  }
});
