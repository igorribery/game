import assert from "node:assert/strict";
import { test } from "node:test";
import { advance } from "../../shared/advance.js";
import { FIRST_CRAFT_RANK, ITEM_LEVELS, kindOf, PIECES, placeOf, rankOf, TIERS } from "../../shared/catalog.js";
import { familiesOf, FAMILIES, MATERIAL_IDS, MATERIALS } from "../../shared/materials.js";
import { HUNTS, rankIn } from "../../shared/dungeons.js";
import { canMelt, fuseCost, melt, PITY_POINTS, sell } from "../../shared/items.js";
import { newGame, RuleError, startTraining, type GameState } from "../../shared/state.js";
import { canCraft, cancelOrder, CRAFT_CAP, elixirRecipe, forge, order, PIECE_RECIPES, pieceRecipe } from "../../shared/work.js";

const MINUTE = 60_000, HOUR = 60 * MINUTE;
/** Tempo de um lote de elixir. */
const LOT = elixirRecipe(1).seconds * 1000;

/** A espada de nível 10, o primeiro que a forja cria. */
const LEVEL10 = 1;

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

test("the forge delivers at once, for the price and the points of each piece", () => {
  const s = rich();
  s.heroes[0].level = 10;
  forge(s, { kind: LEVEL10, tier: 0, count: 23 });
  assert.deepEqual([s.gold, s.materials.metal1, s.bag[LEVEL10][0]], [1e6 - 1380, 9770, 23]);
  assert.deepEqual([s.work.skills.forge, s.work.skills.alchemy.level], [{ level: 2, points: 2 }, 1]);
  s.materials.metal1 = 10 * 999;
  forge(s, { kind: LEVEL10, tier: 0, count: 999 });
  assert.deepEqual([s.materials.metal1, s.bag[LEVEL10][0]], [0, 1022]);
  assert.ok(s.work.skills.forge.level > 10, "um pedido grande sobe vários níveis");
});

test("brewing away yields exactly the same as watching, until the queue ends", () => {
  const games = [rich(), rich()];
  for (const s of games) order(s, { grade: 1, count: 900 });
  advance(games[0], 5 * HOUR);
  for (let t = 13_000; t < 5 * HOUR; t += 13_000) advance(games[1], t);
  advance(games[1], 5 * HOUR);
  assert.deepEqual({ ...games[1], chest: null }, { ...games[0], chest: null });
  assert.equal(games[0].work.queue[0].count, 900 - (5 * HOUR) / LOT);
  const report = advance(games[0], 100 * HOUR);
  assert.deepEqual([games[0].work.queue, games[0].elixirs[1] >= 9000, report.work.alchemy! > 0], [[], true, true]);
});

test("canceling gives back exactly what was not made", () => {
  const s = rich(), { gold, materials } = elixirRecipe(1);
  s.buildings.alchemy = 0;
  order(s, { grade: 1, count: 5 });
  advance(s, LOT * 1.5);
  cancelOrder(s, 0, { grade: 1, count: 1 });
  assert.deepEqual([s.gold, s.materials.slime, s.work.elapsed, s.elixirs[1]], [1e6 - gold, 10_000 - materials.slime!, 0, 10]);
  refusesUnchanged(s, () => cancelOrder(s, 0, { grade: 1, count: 1 }));
  order(s, { grade: 1, count: 1 });
  refusesUnchanged(s, () => cancelOrder(s, 0, { grade: 2, count: 1 }));
  refusesUnchanged(s, () => cancelOrder(s, "__proto__" as never, { grade: 1, count: 1 }));
});

test("the ruler refuses what cannot be made and changes nothing", () => {
  const s = rich();
  s.heroes[0].level = 10;
  const pieces = [
    { kind: 0, tier: 0, count: 1 },
    { kind: LEVEL10, tier: 1, count: 1 }, { kind: LEVEL10, tier: 6, count: 1 }, { kind: PIECES.length, tier: 0, count: 1 }, { kind: "0", tier: 0, count: 1 }, { kind: "__proto__", tier: 0, count: 1 },
    { kind: LEVEL10, tier: 0, count: 0 }, { kind: LEVEL10, tier: 0, count: -5 }, { kind: LEVEL10, tier: 0, count: 1.5 }, { kind: LEVEL10, tier: 0, count: 1000 }, { kind: LEVEL10, tier: 0 }, { grade: 1, count: 1 },
  ];
  for (const wanted of pieces) refusesUnchanged(s, () => forge(s, wanted as never));
  const brews = [{ grade: 2, count: 1 }, { grade: 0, count: 1 }, { grade: 1.5, count: 1 }, { grade: undefined, count: 1 }, { grade: 1, count: NaN }, { kind: LEVEL10, tier: 0, count: 1 }];
  for (const wanted of brews) refusesUnchanged(s, () => order(s, wanted as never));
  s.materials.metal1 = 9;
  refusesUnchanged(s, () => forge(s, { kind: LEVEL10, tier: 0, count: 1 }));
  s.materials.metal1 = 10;
  s.gold = 59;
  refusesUnchanged(s, () => forge(s, { kind: LEVEL10, tier: 0, count: 1 }));
});

test("a higher item level costs more gold, the main material of its band, and needs a hero of that level", () => {
  const s = rich();
  s.heroes[0].level = 9;
  refusesUnchanged(s, () => forge(s, { kind: LEVEL10, tier: 0, count: 1 }));
  s.heroes[0].level = 10;
  forge(s, { kind: LEVEL10, tier: 0, count: 1 });
  assert.deepEqual([s.gold, s.materials.metal0, s.materials.metal1], [1e6 - 60, 10_000, 9990]);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map((rank) => pieceRecipe(rank, 0).gold), [40, 60, 100, 160, 240, 320, 480]);
});

test("each item level is only made up to its rarity, and the rest is left to drops and fusion", () => {
  const made = ITEM_LEVELS.slice(FIRST_CRAFT_RANK);
  assert.deepEqual(made.map((level, i) => `${level}: ${TIERS[CRAFT_CAP[i + FIRST_CRAFT_RANK]].name}`), [
    "10: Raro", "25: Lendário", "40: Lendário", "55: Mítico", "70: Mítico", "100: Divino", "150: Divino", "250: Divino"]);
  made.forEach((level, i) => {
    const rank = i + FIRST_CRAFT_RANK;
    const s = rich(), kind = kindOf(0, rank);
    s.heroes[0].level = level;
    s.work.skills.forge.level = 99;
    s.gold = 1e9;
    for (const id of Object.keys(s.materials) as (keyof GameState["materials"])[]) s.materials[id] = 1e6;
    forge(s, { kind, tier: CRAFT_CAP[rank], count: 1 });
    assert.equal(s.bag[kind][CRAFT_CAP[rank]], 1);
    refusesUnchanged(s, () => forge(s, { kind, tier: (CRAFT_CAP[rank] + 1) as 0, count: 1 }));
  });
});

test("the elixir gets dearer with the floors and changes material at grade 9", () => {
  assert.deepEqual([elixirRecipe(1).level, elixirRecipe(2).level, elixirRecipe(8).level], [1, 3, 15]);
  assert.equal(elixirRecipe(1).gold, Math.round(120 * 1.04 ** 9));
  assert.deepEqual([elixirRecipe(8).materials, elixirRecipe(9).materials], [{ slime: 11 }, { horn: 12 }]);
});

test("from grade 3 on each grade asks for one more of its material", () => {
  const needs = Array.from({ length: 12 }, (_, i) => Object.values(elixirRecipe(i + 1).materials)[0]);
  assert.deepEqual(needs, [5, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
});

test("a lot takes 3 minutes, and the mastery climbs at the same pace as when it took 5", () => {
  const { seconds, points } = elixirRecipe(4);
  assert.deepEqual([seconds, points], [180, 24]);
  assert.equal((points * 3600) / seconds, 120 * 4);
});

test("a lot started under the longer time ends at once, and the extra time counts for the next", () => {
  const s = rich();
  order(s, { grade: 1, count: 3 });
  s.work.elapsed = 4 * MINUTE; // passou dos 3 min de agora
  advance(s, 2 * MINUTE);
  assert.deepEqual([s.elixirs[1], s.work.queue[0].count, s.work.elapsed], [20, 1, 0]);
  advance(s, 5 * MINUTE);
  assert.deepEqual([s.elixirs[1], s.work.queue.length], [30, 0]);
});

test("making a piece to sell or melt always loses, and so does fusing it", () => {
  PIECE_RECIPES.forEach((recipe, tier) => {
    const s = rich();
    s.bag[0][tier] = 2;
    assert.ok(sell(s, 0, tier as 0, 1) < recipe.gold);
    if (!canMelt(tier as 0)) return;
    const before = { ...s.materials };
    melt(s, 0, tier as 0, 1);
    assert.deepEqual(s.materials, before);
  });
  TIERS.slice(1).forEach((made, tier) => assert.ok(made.sell < 3 * TIERS[tier].sell + fuseCost(0, tier as 0)));
});

/** Faixa de um material da forja, pelo número no fim do nome. */
const bandOf = (id: string): number => Number(id.at(-1));
const wantedBy = (kind: number, tier: number) => Object.keys(pieceRecipe(kind, tier as 0).materials) as (keyof GameState["materials"])[];

test("each rarity asks for one more material, only of the item's band and of the one just before", () => {
  PIECES.forEach((piece, kind) => {
    const families = familiesOf(piece.cls, placeOf(piece.slot));
    assert.deepEqual([...families].sort(), [...FAMILIES].sort(), piece.name);
    const own = rankOf(kind), before = Math.max(0, own - 1);
    PIECE_RECIPES.forEach((_, tier) => {
      const ids = wantedBy(kind, tier);
      assert.equal(ids.length, tier + 1, piece.name);
      assert.deepEqual(ids.map(bandOf), ids.map((_, i) => (i % 2 ? before : own)), `${piece.name} ${ids}`);
      for (const id of ids) {
        const sources = HUNTS.filter((hunt) => hunt.materials.includes(id));
        assert.ok(sources.length > 0 && sources.every((hunt) => rankIn(hunt) === bandOf(id) && hunt.level <= Math.max(1, piece.level)), id);
      }
    });
  });
  assert.ok(!wantedBy(0, 2).includes("cloth0"), "espada rara não leva tecido");
});

test("each forge material says the two item levels that use it, and every one is used up to legendary", () => {
  assert.equal(MATERIALS.metal0.use, "Peças de nível 10");
  assert.equal(MATERIALS.gem3.use, "Peças de nível 40 e 55");
  assert.equal(MATERIALS.bone8.use, "Peças de nível 250");
  const used = new Set(PIECES.flatMap((_, kind) => [0, 1, 2, 3].filter((tier) => canCraft(kind, tier as 0)).flatMap((tier) => wantedBy(kind, tier) as string[])));
  assert.deepEqual(MATERIAL_IDS.filter((id) => /\d$/.test(id) && !used.has(id)), []);
});

test("making a mythic or a divine directly is never cheaper than fusing it from the rarity below", () => {
  for (const tier of [4, 5] as const) {
    let attempts = 0, reach = 1;
    for (let pity = 0; reach > 1e-9; pity += PITY_POINTS) {
      attempts += reach;
      const chance = pity >= TIERS[tier - 1].guarantee * PITY_POINTS ? 100 : Math.min(95, TIERS[tier - 1].fuse + pity);
      reach *= 1 - chance / 100;
    }
    const below = PIECE_RECIPES[tier - 1], made = PIECE_RECIPES[tier];
    const units = (amounts: readonly number[]) => amounts.reduce((a, b) => a + b);
    assert.ok(made.gold >= attempts * (5 * below.gold + TIERS[tier - 1].fuseGold), `ouro ${tier}`);
    assert.ok(units(made.amounts) >= attempts * 5 * units(below.amounts), `material ${tier}`);
  }
});
