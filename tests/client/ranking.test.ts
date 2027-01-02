// A tela do Ranking.
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { rankingTab, resetRanking, setRankingReader } from "../../client/src/novo/ranking.js";
import type { Store } from "../../client/src/novo/store.js";
import type { RankingResponse, RankingRow } from "../../shared/ranking.js";
import { newKingdom } from "../../shared/state.js";
import { toView } from "../../shared/view.js";
import { newRoot } from "./fake-dom.js";

const store = { view: toView(newKingdom(0, 1, { look: "queen", name: "Ana" })) } as unknown as Store;
const row = (place: number, more: Partial<RankingRow> = {}): RankingRow => ({ place, name: `R${place}`, look: "king", cls: "mage", level: 20, part: 0.5, mine: false, ...more });
const answer = (rows: RankingRow[], best: RankingRow | null = null): RankingResponse => ({ ok: true, rows, best });
const settle = () => new Promise((resolve) => setImmediate(resolve));
beforeEach(resetRanking);

test("it lists the 18 boards, and a row names the ruler and the vocation", async () => {
  const { fake, root } = newRoot(), mine = row(2, { name: "Ana", cls: "archer", mine: true });
  setRankingReader(async () => answer([row(1), mine], mine));
  rankingTab.render(root, store);
  assert.match(fake.shown, /Carregando/);
  await settle();
  assert.equal(fake.shown.match(/data-do="board"/g)!.length, 18);
  assert.match(fake.shown, /<b>Ana<\/b><small>Arqueiro<\/small>/);
  assert.match(fake.shown, /Você: 2º/);
  assert.equal(fake.shown.match(/class="mine"/g)!.length, 1);
});

test("a late answer stays in its own board, and a fresh one is not asked again", async () => {
  const { fake, root } = newRoot(), asked: string[] = [];
  let late!: (data: RankingResponse) => void;
  setRankingReader((board) => { asked.push(board); return board === "level" ? new Promise((resolve) => { late = resolve; }) : Promise.resolve(answer([row(1, { name: "Forjador", cls: null })])); });
  rankingTab.render(root, store);
  await rankingTab.handle("board", { board: "forge" }, store);
  rankingTab.render(root, store);
  await settle();
  late(answer([row(1, { name: "Atrasado" })]));
  await settle();
  assert.match(fake.shown, /Forjador/);
  assert.doesNotMatch(fake.shown, /Atrasado/);
  await rankingTab.handle("board", { board: "level" }, store);
  rankingTab.render(root, store);
  assert.match(fake.shown, /Atrasado/);
  assert.deepEqual(asked, ["level", "forge"]);
});

test("a failure offers another try", async () => {
  const { fake, root } = newRoot();
  setRankingReader(async () => { throw new Error("fora"); });
  rankingTab.render(root, store);
  await settle();
  assert.match(fake.shown, /não respondeu[\s\S]*Tentar de novo/);
  setRankingReader(async () => answer([]));
  await rankingTab.handle("again", {}, store);
  rankingTab.render(root, store);
  await settle();
  assert.match(fake.shown, /Ninguém aqui ainda/);
});

test("who is beyond the 50 rows sees the own row at the end, and the filter is only for the level", async () => {
  const { fake, root } = newRoot(), asked: unknown[] = [];
  setRankingReader(async (board, cls) => { asked.push([board, cls]); return answer([row(1)], row(212, { name: "Ana", mine: true })); });
  await rankingTab.handle("class", { cls: "archer" }, store);
  rankingTab.render(root, store);
  await settle();
  assert.match(fake.shown, /ranks far[\s\S]*212º/);
  await rankingTab.handle("board", { board: "holy" }, store);
  rankingTab.render(root, store);
  assert.doesNotMatch(fake.shown, /data-do="class"/);
  assert.match(fake.shown, /Luz · Arqueiro/);
  assert.deepEqual(asked, [["level", "archer"], ["holy", null]]);
});
