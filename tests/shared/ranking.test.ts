// O ranking: quem entra em cada lista e em que ordem.
import assert from "node:assert/strict";
import { test } from "node:test";
import { CLASSES, CLASS_IDS } from "../../shared/catalog.js";
import { BOARD_IDS, buildBoards, RANKING_ROWS, readBoard } from "../../shared/ranking.js";
import { newKingdom, type GameState } from "../../shared/state.js";

const kingdom = (name: string, change: (state: GameState) => void = () => {}): GameState => {
  const state = newKingdom(0, 1, { look: "king", name });
  change(state);
  return state;
};
const boardsOf = (...states: GameState[]) => buildBoards(states.map((state, i) => ({ userId: i + 1, state })));
const hero = (state: GameState, cls: string) => state.heroes.find((one) => one.cls === cls)!;

test("there is a board for the level, each mastery and the two crafts, and every hero is in the right ones", () => {
  const boards = boardsOf(kingdom("Ana"));
  assert.equal(BOARD_IDS.length, 18);
  assert.equal(boards.level.length, CLASS_IDS.length);
  for (const cls of CLASS_IDS) for (const id of CLASSES[cls].skills) assert.deepEqual(boards[id].map((entry) => entry.cls), [cls]);
  assert.deepEqual([boards.forge[0].cls, boards.alchemy[0].name], [null, "Ana"]);
});

test("the higher level leads, then who is closer to the next one, then the older account", () => {
  const at = (name: string, level: number, points: number) => kingdom(name, (s) => { hero(s, "mage").skills.fire = { level, points }; });
  const { rows } = readBoard(boardsOf(at("Velha", 20, 0), at("Nova", 20, 0), at("Perto", 20, 5), at("Forte", 21, 0)), "fire", 2);
  assert.deepEqual(rows.map(({ place, name, mine }) => [place, name, mine]), [[1, "Forte", false], [2, "Perto", false], [3, "Velha", false], [4, "Nova", true]]);
  assert.equal("userId" in rows[0], false);
});

test("the vocation filter counts from the first inside it", () => {
  const boards = boardsOf(kingdom("Ana", (s) => { hero(s, "warrior").level = 50; }), kingdom("Bia", (s) => { hero(s, "archer").level = 30; }));
  const { rows, best } = readBoard(boards, "level", 1, "archer");
  assert.deepEqual(rows.map(({ place, name, cls }) => [place, name, cls]), [[1, "Bia", "archer"], [2, "Ana", "archer"]]);
  assert.equal(best!.place, 2);
});

test("who is beyond the shown rows still learns the place, and an account without a ruler stays out", () => {
  const strong = Array.from({ length: RANKING_ROWS + 9 }, (_, i) => kingdom(`R${i}`, (s) => { s.work.skills.forge.level = 9; }));
  const boards = boardsOf(...strong, kingdom("Ana"), kingdom("Sem", (s) => { s.ruler = null; }));
  const mine = readBoard(boards, "forge", RANKING_ROWS + 10);
  assert.deepEqual([mine.rows.length, mine.best!.place, mine.best!.name], [RANKING_ROWS, RANKING_ROWS + 10, "Ana"]);
  assert.equal(readBoard(boards, "forge", RANKING_ROWS + 11).best, null);
});
