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
  assert.match(fake.shown, /Baú: Ignivar \(Fácil\)/);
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
  assert.match(bossLines({ ...newReport(1), slain: 2, chests: ["rats", "ignivar:easy"] }).join(), /<b>2<\/b> baús de boss para abrir/);
  assert.doesNotMatch(bossLines(newReport(1)).join(), /baú/);
});
