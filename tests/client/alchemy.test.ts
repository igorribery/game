import { stockList } from "../../client/src/novo/bag-stock.js";
// A tela de Alquimia e as poções na Caçada.
import { gradeFor as gradeOn } from "../../client/src/novo/air-warning.js";
import { floorsOf, spotsOf } from "../../client/src/novo/elixir-info.js";
import { FLOORS, HUNT_TYPES, huntById, HUNTS } from "../../shared/dungeons.js";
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

test("the XP potion asks for the Elemental Heart of the bosses", async () => {
  const html = await screen(kingdom(), "xp");
  assert.match(html, /\+50% de XP/);
  assert.match(html, /Coração Elemental/);
  assert.match(html, /data-do="make" disabled/);
});

test("giving a potion sends the hero and the potion", async () => {
  const state = kingdom(), sent: unknown[] = [];
  state.potions.attack_fisico_0 = 1;
  const html = await screen(state, "attack", { potion: "attack_fisico_0" });
  assert.match(html, /data-key="drink-warrior"[^>]*data-cls="warrior">/);
  await alchemyTab.handle("drink", { cls: "warrior" }, storeOf(state, (async (path: string, body: object) => { sent.push([path, body]); return null; }) as never));
  assert.deepEqual(sent, [["/drink", { cls: "warrior", potion: "attack_fisico_0" }]]);
  resetGrade();
});

test("each hero of the hunt shows the potions in effect and the automatic switch", () => {
  const state = kingdom();
  state.heroes[0].buffs.attack = { id: "attack_fisico_1", left: 4800 };
  const html = huntDock(toView(state));
  assert.match(html, /<b>\+8%<\/b><small>1h20<\/small>/);
  assert.match(html, /data-do="auto-potions" data-cls="warrior" data-on="true"[^>]*aria-pressed="false"/);
});

test("the elixir switch appears only where the air is heavy", () => {
  const state = kingdom();
  assert.doesNotMatch(huntControls(toView(state)), /auto-elixir/);
  state.hunt.id = "bugs";
  assert.match(huntControls(toView(state)), /data-key="auto-elixir"/);
  // Cada ordem do mapa tem o seu ícone: o elixir mostra o frasco e a troca, a masmorra.
  assert.match(huntControls(toView(state)), /data-key="auto-elixir"[^>]*><span class="flask"/);
  assert.match(huntControls(toView(state)), /data-key="change"[^>]*><span class="art"/);
  for (const key of ["widen", "lock", "train"]) assert.match(huntControls(toView(state)), new RegExp(`data-key="${key}"[^>]*><svg class="order"`), key);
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

test("every grade a dungeon asks for shows that dungeon, closed ones with the level they need", () => {
  const view = toView(kingdom());
  for (const hunt of HUNTS.filter((one) => HUNT_TYPES[one.type].heavyAir)) {
    for (let floor = 1; floor <= FLOORS; floor++) {
      const grade = gradeOn(hunt, floor);
      const spot = floorsOf(view, grade).find((one) => one.hunt.id === hunt.id);
      assert.ok(spot?.floors.includes(floor), `${hunt.name} ${floor}`);
      assert.ok(spotsOf(view, grade).includes(`<em>${hunt.name}</em>`));
    }
  }
  const grade = gradeOn(huntById("bugs"), FLOORS);
  view.heroes.forEach((hero) => { hero.level = 1; });
  assert.match(spotsOf(view, grade), /class="spot shut".*?<small class="needs">Nível \d+</);
});

test("the elixir button tells the doses left and the damage lost without it", () => {
  const state = kingdom();
  state.hunt.id = "bugs";
  const text = () => /data-key="auto-elixir"[^>]*>(.*?)<\/button>/s.exec(huntControls(toView(state)))![1].replace(/<[^>]+>/g, "");
  assert.equal(text(), "Sem elixir · −20%");
  state.elixirs[10] = 34;
  state.hunt.shielded = true;
  assert.equal(text(), "Elixir: 34 doses");
  state.autoElixir = false;
  assert.equal(text(), "Elixir: desligado"); // a dose já bebida vale até o fim do andar
  state.hunt.shielded = false;
  assert.equal(text(), "Desligado · −20%");
});

test("the potion tab marks in green the elixir being drunk", () => {
  const state = kingdom();
  state.elixirs[10] = 5;
  state.elixirs[20] = 5;
  const inUse = () => [...stockList(toView(state), "elixirs", "x").matchAll(/<button class="slot in-use"[^>]*data-grade="(\d+)"/g)].map(([, grade]) => grade);
  state.activity = "dungeon";
  assert.deepEqual(inUse(), []); // o ar daqui não é pesado
  state.hunt.id = "bugs";
  assert.deepEqual(inUse(), ["10"]);
  state.autoElixir = false;
  assert.deepEqual(inUse(), []);
});

test("with no dose to drink, the elixir button cannot be switched", () => {
  const state = kingdom();
  state.hunt.id = "bugs";
  const button = () => /<button[^>]*data-key="auto-elixir"[^>]*>(.*?)<\/button>/s.exec(huntControls(toView(state)))!;
  for (const auto of [true, false]) {
    state.autoElixir = auto;
    assert.match(button()[0], /^<button[^>]* disabled[ >]/);
    assert.equal(button()[1].replace(/<[^>]+>/g, ""), "Sem elixir · −20%");
  }
  state.elixirs[10] = 1;
  assert.doesNotMatch(button()[0], /^<button[^>]* disabled[ >]/);
});
