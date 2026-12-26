import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { bagTab } from "../../client/src/novo/bag.js";
import { paint } from "../../client/src/novo/dom.js";
import { handleHunt, renderHunts, typeFloor } from "../../client/src/novo/hunts.js";
import type { Store } from "../../client/src/novo/store.js";
import { newGame, type GameState } from "../../shared/state.js";
import { toView } from "../../shared/view.js";

/** O mínimo de página que paint() usa: cada troca de conteúdo cria campos novos, como no navegador. */
function fakeRoot() {
  let html = "";
  let field: any = null;
  const root = {
    scrollTop: 0,
    contains: (el: unknown) => el !== null && el === field,
    querySelector: () => field,
    get innerHTML() { return html; },
    set innerHTML(next: string) {
      html = next;
      const [tag, key] = /<input[^>]*data-key="(\w+)"[^>]*>/.exec(next) ?? [];
      field = tag ? { tagName: "INPUT", dataset: { key }, value: /value="([^"]*)"/.exec(tag)?.[1] ?? "", focus() { (globalThis as any).document.activeElement = this; } } : null;
    },
  };
  return { root: root as unknown as HTMLElement, field: () => field };
}

(globalThis as any).document = { activeElement: null, getElementById: () => ({}) };
afterEach(() => { (globalThis as any).document.activeElement = null; });

const storeOf = (state: GameState): Store => ({ view: toView(state) }) as Store;

test("a redraw keeps what the player is typing", () => {
  const { root, field } = fakeRoot();
  paint(root, '<input data-key="count" value="1">');
  field().focus();
  field().value = "";
  paint(root, '<p>novo</p><input data-key="count" value="1">');
  assert.equal(field().value, "");
  assert.equal((globalThis as any).document.activeElement, field());
});

test("a redraw updates a field nobody is typing in", () => {
  const { root, field } = fakeRoot();
  paint(root, '<input data-key="floor" value="1">');
  paint(root, '<input data-key="floor" value="2">');
  assert.equal(field().value, "2");
});

test("when the chosen stack runs out, no other piece is offered for sale", async () => {
  const { root } = fakeRoot();
  const state = newGame("warrior", 0, 1);
  state.bag[0][0] = 1;
  state.bag[4][2] = 2;
  await bagTab.handle("pick", { kind: "0", tier: "0" }, storeOf(state));
  bagTab.render(root, storeOf(state));
  assert.match(root.innerHTML, /data-do="sell"/);
  state.bag[0][0] = 0;
  bagTab.render(root, storeOf(state));
  assert.doesNotMatch(root.innerHTML, /data-do="(sell|melt)"/);
  assert.match(root.innerHTML, /Escolha uma peça/);
});

test("a locked group that fell shows where it returns to", () => {
  const { root } = fakeRoot();
  const state = newGame("warrior", 0, 1);
  state.record = 20;
  Object.assign(state.hunt, { floor: 11, home: 12, locked: true, wins: 3, need: 10 });
  renderHunts(fakeRoot().root, root, storeOf(state));
  assert.match(root.innerHTML, /Travado no andar 12/);
  assert.match(root.innerHTML, /3 de 10 vitórias para voltar/);
});

test("a refused floor stays typed, so the button still asks for what the field shows", async () => {
  const { root } = fakeRoot();
  const sent: any[] = [];
  const store = { view: toView(newGame("warrior", 0, 1)), act: async (_path: string, body: object) => { sent.push(body); throw new Error("Escolha um andar de 1 a 1."); } } as unknown as Store;
  typeFloor("9");
  await handleHunt("go", {}, store);
  renderHunts(fakeRoot().root, root, store);
  assert.match(root.innerHTML, /data-key="floor"[^>]*value="9"/);
  await handleHunt("go", {}, store);
  assert.deepEqual(sent.map((s) => s.floor), [9, 9]);
  typeFloor("");
});
