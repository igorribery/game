import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { inventoryTab, openBagWithChest, resetBag } from "../../client/src/novo/bag.js";
import { chestSheet, lootBody } from "../../client/src/novo/boss-loot.js";
import { bossLines } from "../../client/src/novo/chest.js";
import { huntBag } from "../../client/src/novo/hunt-bag.js";
import type { Store } from "../../client/src/novo/store.js";
import { newReport } from "../../shared/advance.js";
import { newGame, type GameState } from "../../shared/state.js";
import { toView } from "../../shared/view.js";
import { newRoot, page } from "./fake-dom.js";

afterEach(() => { page.activeElement = null; resetBag(); });

const withChests = (): GameState => {
  const s = newGame("mage", 0, 1);
  s.bossChests = [{ from: "rats", kind: 0, tier: 2 }, { from: "rats", kind: 9, tier: 3 }, { from: "ignivar:easy", kind: 0, tier: 3 }];
  return s;
};
const storeOf = (state: GameState) => ({ view: toView(state) }) as Store;

test("the chests come first in the inventory and beside the hunt, one slot for each kind", () => {
  const view = toView(withChests());
  const { fake, root } = newRoot();
  inventoryTab.render(root, { view } as Store);
  assert.equal(fake.shown.match(/data-do="pick-chest"/g)!.length, new Set(view.bossChests.map(({ from, level }) => from + level)).size);
  assert.match(fake.shown, /Baú do nível \d+: Ignivar \(Fácil\)/);
  const hunt = newRoot();
  huntBag(hunt.root, view);
  assert.match(hunt.fake.shown, /data-do="pick-chest"/);
});

test("a filter hides the chests, and choosing one shows the odds and both ways to open", async () => {
  const state = withChests();
  const [chest] = toView(state).bossChests;
  openBagWithChest(chest);
  const { fake, root } = newRoot();
  inventoryTab.render(root, storeOf(state));
  assert.match(fake.shown, /Baú escolhido/);
  assert.match(fake.shown, /data-do="open-chest"/);
  assert.match(fake.shown, /Abrir todos \(3\)/);
  inventoryTab.input!("filter-cls", "mage", storeOf(state));
  inventoryTab.render(root, storeOf(state));
  assert.doesNotMatch(fake.shown, /data-do="pick-chest"/);
});

test("with a single chest there is no button for all", () => {
  const state = withChests();
  state.bossChests.length = 1;
  const view = toView(state);
  const html = chestSheet(view, view.bossChests[0]);
  assert.doesNotMatch(html, /Abrir todos/);
  assert.match(html, /Raro.*80%/);
});

test("one piece shows its whole sheet and several become a list", () => {
  const view = toView(withChests());
  assert.match(lootBody(view, [{ kind: 0, tier: 3 }]), /class="piece-head".*class="stats"/s);
  const list = lootBody(view, [{ kind: 0, tier: 3 }, { kind: 9, tier: 2 }]);
  assert.equal(list.match(/<li/g)!.length, 2);
  assert.match(list, /Lendário/);
});

test("coming back tells how many chests wait in the inventory", () => {
  assert.match(bossLines({ ...newReport(1), slain: 2, chests: ["rats", "ignivar:easy"] }).join(), /<b>2<\/b> baús para abrir/);
  assert.doesNotMatch(bossLines(newReport(1)).join(), /baú/);
});

test("keys, wands and wand chests are slots among the pieces, and a filter hides them", () => {
  const state = newGame("mage", 0, 1);
  state.keys = { rats: 2 };
  state.wands.fire = [3, 0, 0];
  state.heroes[0].charges.lightning = 7.5;
  state.wandChests = [1, 0, 0];
  const { fake, root } = newRoot();
  inventoryTab.render(root, storeOf(state));
  for (const [key, count] of [["use-key-rats", "2"], ["use-wand-fire-0", "3"], ["use-wand-lightning-open", "8"], ["wand-chest-0", "1"]]) assert.match(fake.shown, new RegExp(`data-key="${key}"[^]*?<b class="n">${count}</b>`), key);
  inventoryTab.input!("filter-cls", "mage", storeOf(state));
  inventoryTab.render(root, storeOf(state));
  assert.doesNotMatch(fake.shown, /data-do="use-(key|wand)"|pick-wand-chest/);
});

test("choosing a key or a wand shows its sheet and the way to where it is used", async () => {
  const state = newGame("mage", 0, 1);
  state.keys = { rats: 2 };
  state.wands.fire = [3, 0, 0];
  const { fake, root } = newRoot();
  inventoryTab.render(root, storeOf(state));
  await inventoryTab.handle("use-key", { key: "use-key-rats", keyOf: "rats" }, storeOf(state));
  inventoryTab.render(root, storeOf(state));
  assert.match(fake.shown, /Chave escolhida[^]*Vença o andar 10[^]*Ir para a masmorra/);
  await inventoryTab.handle("use-wand", { key: "use-wand-fire-0", wand: "fire:0" }, storeOf(state));
  inventoryTab.render(root, storeOf(state));
  assert.match(fake.shown, /Varinha escolhida[^]*500[^]*Treina Maestria de Fogo|Varinha escolhida[^]*500[^]*Treina Fogo/);
  assert.match(fake.shown, /Ir para o Treino/);
});

test("the wand chest only opens with three picks, and sends them", async () => {
  const state = newGame("mage", 0, 1);
  state.wandChests = [1, 0, 0];
  const sent: [string, object][] = [];
  const store = { ...storeOf(state), act: async (path: string, body: object) => { sent.push([path, body]); } } as unknown as Store;
  const { fake, root } = newRoot();
  inventoryTab.render(root, store);
  await inventoryTab.handle("pick-wand-chest", { size: "0" }, store);
  for (const skill of ["fire", "fire", "lightning"]) {
    inventoryTab.render(root, store);
    assert.match(fake.shown, /data-do="open-wand-chest"[^>]*disabled/);
    await inventoryTab.handle("add-wand", { skill }, store);
  }
  inventoryTab.render(root, store);
  assert.doesNotMatch(fake.shown, /data-do="open-wand-chest"[^>]*disabled/);
  assert.match(fake.shown, /data-key="add-wand-fire"[^>]*disabled/);
  page.getElementById = () => ({ classList: { add() {} }, animate() {} });
  await inventoryTab.handle("open-wand-chest", {}, store);
  assert.deepEqual(sent, [["/open-wands", { size: 0, picks: ["fire", "fire", "lightning"] }]]);
});
