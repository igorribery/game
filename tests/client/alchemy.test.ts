// A tela de Alquimia e as poções na Caçada.
import assert from "node:assert/strict";
import { test } from "node:test";
import { alchemyTab, resetGrade } from "../../client/src/novo/alchemy.js";
import { cardFor } from "../../client/src/novo/item-card.js";
import { huntControls, huntDock } from "../../client/src/novo/hunting.js";
import type { Store } from "../../client/src/novo/store.js";
import { newGame, type GameState } from "../../shared/state.js";
import { toView } from "../../shared/view.js";
import { newRoot } from "./fake-dom.js";

const kingdom = (): GameState => {
  const state = newGame("warrior", 0, 1);
  state.ruler = { look: "king", name: "Teste" };
  return state;
};
const storeOf = (state: GameState, act?: Store["act"]) => ({ view: toView(state), act }) as unknown as Store;
async function screen(state: GameState, shelf: string, brew?: Record<string, string>): Promise<string> {
  const { fake, root } = newRoot();
  resetGrade();
  await alchemyTab.handle("shelf", { shelf }, storeOf(state));
  if (brew) await alchemyTab.handle("brew", brew, storeOf(state));
  alchemyTab.render(root, storeOf(state));
  return fake.shown;
}

test("the potions come in rows by alchemy level, like the dungeons", async () => {
  const html = await screen(kingdom(), "attack");
  assert.deepEqual([...html.matchAll(/role="group" aria-label="(Alquimia \d+)"/g)].map(([, level]) => level), ["Alquimia 10", "Alquimia 30", "Alquimia 45"]);
  assert.equal(html.match(/data-do="brew"/g)!.length, 21);
});

test("a potion above the alchemy level looks off, but opens and shows what it does", async () => {
  const html = await screen(kingdom(), "attack", { potion: "attack_fogo_2" });
  assert.match(html, /class="brew locked" data-key="potion-attack_fogo_2"[^>]*aria-pressed="true"/);
  assert.doesNotMatch(html, /data-key="potion-attack_fogo_2"[^>]*disabled/);
  assert.match(html, /\+12% de dano de Fogo/);
  assert.match(html, /Precisa de nível 45 na alquimia/);
});

test("the XP potion is shown closed, with the reason", async () => {
  const html = await screen(kingdom(), "xp");
  assert.match(html, /\+50% de XP/);
  assert.match(html, /aba Chefes/);
  assert.match(html, /data-do="make" disabled/);
});

test("giving a potion sends the hero and the potion", async () => {
  const state = kingdom(), sent: unknown[] = [];
  state.potions.attack_fisico_0 = 1;
  const html = await screen(state, "attack", { potion: "attack_fisico_0" });
  assert.match(html, /data-key="drink-warrior"[^>]*data-cls="warrior" >/);
  await alchemyTab.handle("drink", { cls: "warrior" }, storeOf(state, (async (path: string, body: object) => { sent.push([path, body]); return null; }) as never));
  assert.deepEqual(sent, [["/drink", { cls: "warrior", potion: "attack_fisico_0" }]]);
  resetGrade();
});

test("each hero of the hunt shows the potions in effect and the automatic switch", () => {
  const state = kingdom();
  state.heroes[0].buffs.attack = { id: "attack_fisico_1", left: 4800 };
  const html = huntDock(toView(state));
  assert.match(html, /<b>\+8%<\/b><small>1h20<\/small>/);
  assert.match(html, /data-do="auto-potions" data-cls="warrior" data-on="true" aria-pressed="false"/);
});

test("the elixir switch appears only where the air is heavy", () => {
  const state = kingdom();
  assert.doesNotMatch(huntControls(toView(state)), /auto-elixir/);
  state.hunt.id = "bugs";
  assert.match(huntControls(toView(state)), /Elixir: auto/);
});

test("the potion window tells the effect and the duration, without repeating the stock", () => {
  const state = kingdom();
  state.potions.guard_gelo_0 = 3;
  const card = cardFor(toView(state), { potion: "guard_gelo_0" })!;
  assert.match(card, /<b>−4%<\/b><small>recebido de Gelo/);
  assert.match(card, /<b>2 h<\/b><small>de caçada/);
  assert.doesNotMatch(card, /Você tem|class="mut"/);
});

test("each elixir grade has its own numbered flask", async () => {
  const html = await screen(kingdom(), "elixir");
  assert.match(html, /data-key="grade-1"[^>]*><span class="flask" style="--x:0;--y:7"/);
  assert.match(html, /data-key="grade-12"[^>]*><span class="flask" style="--x:4;--y:8"/);
  resetGrade();
});

test("each elixir grade shows the dungeons and floors where it works", async () => {
  const html = await screen(kingdom(), "elixir");
  assert.match(html, /data-key="grade-1".*?class="spot"><i style="--i:0;--n:\d;background-image:url\([^)]+\)".*?<small>andares 1 a \d+<\/small>/);
  resetGrade();
});
