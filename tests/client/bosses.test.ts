// A aba Chefes.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { bossTab } from "../../client/src/novo/bosses.js";
import { gateTab, resetGate } from "../../client/src/novo/gate.js";
import { setNavigator } from "../../client/src/novo/nav.js";
import type { Store } from "../../client/src/novo/store.js";
import { cardFor } from "../../client/src/novo/item-card.js";
import { spriteOf } from "../../client/src/novo/icons.js";
import { fileOf } from "../../client/src/novo/sheets.js";
import { creatureSheet } from "../../client/src/novo/creatures.js";
import { huntById } from "../../shared/dungeons.js";
import { bossFoe, BOSS_IDS } from "../../shared/bosses.js";
import { newGame, type GameState } from "../../shared/state.js";
import { toView } from "../../shared/view.js";
import { newRoot } from "./fake-dom.js";

const kingdom = (): GameState => {
  const state = newGame("warrior", 0, 1);
  state.ruler = { look: "king", name: "Teste" };
  return state;
};
const storeOf = (state: GameState, act?: Store["act"]) => ({ view: toView(state), act }) as unknown as Store;
async function screen(state: GameState, boss: string, difficulty = "easy"): Promise<string> {
  const { fake, root } = newRoot();
  await bossTab.handle("view", { id: boss }, storeOf(state));
  await bossTab.handle("difficulty", { difficulty }, storeOf(state));
  bossTab.render(root, storeOf(state));
  return fake.shown;
}

test("the eight bosses show their counters, and the invocation stays off without enough kills", async () => {
  const state = kingdom();
  state.souls.fogo = 1500;
  const html = await screen(state, "ignivar");
  assert.equal(html.match(/data-do="view"/g)!.length, 8);
  assert.match(html, /1\.500 de 2\.000 abates/);
  assert.match(html, /data-do="summon" data-main disabled/);
});

test("with the kills saved up the invocation opens, at the price of the difficulty", async () => {
  const state = kingdom();
  state.souls.fogo = 5200;
  assert.match(await screen(state, "ignivar", "hard"), /data-do="summon" data-main>Invocar \(5\.000 abates\)/);
  assert.match(await screen(state, "ignivar", "inferno"), /data-do="summon" data-main disabled/);
});

test("the Lord asks for the seven", async () => {
  const state = kingdom();
  state.beaten.easy = ["ignivar", "nyxara"];
  assert.match(await screen(state, "ashkaryn"), /2 de 7 chefes/);
});

test("the difficulty is chosen on the boss sheet, with no hero suggestion", async () => {
  const html = await screen(kingdom(), "ignivar");
  assert.ok(html.indexOf('data-do="difficulty"') > html.indexOf('data-key="sheet"'));
  assert.doesNotMatch(html, /Forte contra/);
});

test("the chest card lists the chance of each rarity and the other drops", async () => {
  assert.match(await screen(kingdom(), "ashkaryn", "inferno"), /data-chest="ashkaryn:inferno"/);
  const card = cardFor(toView(kingdom()), { chest: "ashkaryn:inferno" })!;
  assert.match(card, /Divino<\/span><b>90%/);
  assert.match(card, /Celestial<\/span><b>10%/);
  assert.match(card, /Coração Elemental<\/span><b>5/);
  assert.match(card, /Essência<\/span><b>5\.000/);
  assert.doesNotMatch(cardFor(toView(kingdom()), { chest: "ignivar:easy" })!, /Coração|Celestial/);
});

test("in the fight each boss is drawn with a sheet that exists", () => {
  for (const id of BOSS_IDS) for (const chief of [false, true]) {
    const file = fileOf(spriteOf({ monster: id, element: bossFoe(id, "easy").element }), chief);
    assert.ok(existsSync(`public/assets/novo/${file}`), file);
  }
});

test("the first win wand shows until it is claimed, at the size of the difficulty", async () => {
  const state = kingdom();
  assert.match(await screen(state, "ignivar", "hard"), /Baú de varinhas<\/b><small>Escolha 3, Durável/);
  assert.match(cardFor(toView(state), { chest: "ignivar:hard" })!, /escolha 3 varinhas Durável/);
  state.firstWins.hard = ["ignivar"];
  assert.doesNotMatch(await screen(state, "ignivar", "hard"), /varinha/i);
  assert.doesNotMatch(cardFor(toView(state), { chest: "ignivar:hard" })!, /varinha/i);
});

test("the sheet shows the star rarity, the level of the piece and where the kills count", async () => {
  const state = kingdom();
  state.heroes[0].level = 200;
  const hard = await screen(state, "ignivar", "hard");
  assert.match(hard, /1 peça<\/b><small>Mítico 40%/);
  assert.match(cardFor(toView(state), { chest: "ignivar:hard" })!, /1 peça de nível 100/);
  assert.match(hard, /Onde caçar.*Cratera Viva/s);
  assert.doesNotMatch(hard, /Ninho de Brasas/);
});

test("a click on where to hunt opens that dungeon, on a floor and not on its boss", async () => {
  const state = kingdom(), opened: string[] = [];
  state.heroes[0].level = 200;
  setNavigator((to) => { opened.push(to); resetGate(); });
  const html = await screen(state, "ignivar");
  const ids = [...html.matchAll(/<button [^>]*data-do="hunt" data-id="(\w+)"/g)].map(([, id]) => id);
  assert.deepEqual(ids, ["livingCrater"]);
  await bossTab.handle("hunt", { id: ids[0] }, storeOf(state));
  const { fake, root } = newRoot();
  gateTab.render(root, storeOf(state));
  assert.deepEqual(opened, ["gate"]);
  assert.match(fake.shown, /data-scroll="sheet-livingCrater"/);
  assert.match(fake.shown, /data-do="creature"/);
  resetGate();
  setNavigator(() => {});
});

test("the invocation is off while the team fights a dungeon boss", async () => {
  const state = kingdom();
  state.souls.fogo = 5000;
  state.hunt.challenge = true;
  assert.match(await screen(state, "ignivar"), /data-do="summon" data-main disabled/);
});

const faces = (html: string) => [...html.matchAll(/<button class="face( done)?"[^>]*data-id="(\w+)"/g)].map(([, done, id]) => ({ id, done: !!done }));

test("the Lord sheet warns that Celestial only drops in Inferno", async () => {
  for (const difficulty of ["easy", "inferno"]) assert.match(await screen(kingdom(), "ashkaryn", difficulty), /Dropa Celestial<\/b><span class="tag">só no Inferno · 10%/);
  assert.match(await screen(kingdom(), "ashkaryn", "inferno"), /1 peça<\/b><small>Celestial 10%/);
  assert.doesNotMatch(await screen(kingdom(), "ignivar", "inferno"), /Celestial/);
});

test("the Lord sheet shows the seven faces, green on the ones beaten in that difficulty", async () => {
  const state = kingdom();
  state.beaten.inferno = ["ignivar", "nyxara"];
  const html = await screen(state, "ashkaryn", "inferno");
  assert.equal(faces(html).length, 7);
  assert.deepEqual(faces(html).filter((face) => face.done).map((face) => face.id).sort(), ["ignivar", "nyxara"]);
  assert.match(html, /Chefes vencidos no Inferno: 2 de 7/);
  assert.match(html, /<h2>Ashkaryn<\/h2><\/div>/);
  assert.equal(faces(await screen(state, "ashkaryn", "easy")).filter((face) => face.done).length, 0);
  assert.equal(faces(await screen(state, "ignivar", "inferno")).length, 0);
});

test("with the invocation earned the seven faces stay green until a new round starts", async () => {
  const state = kingdom();
  state.lordCalls.easy = 1;
  const html = await screen(state, "ashkaryn");
  assert.equal(faces(html).filter((face) => face.done).length, 7);
  assert.match(html, /1 invocação/);
});

test("after the first win one of the seven shows only essence; the Lord keeps the whole chest", async () => {
  const state = kingdom();
  const before = await screen(state, "ignivar", "hard");
  assert.match(before, /<h3>Primeira vitória · depois, só essência<\/h3>/);
  state.firstWins.hard = ["ignivar", "ashkaryn"];
  const after = await screen(state, "ignivar", "hard");
  assert.match(after, /<h3>Paga a cada vitória<\/h3><ul class="mob-loot"><li>.*?Essência<\/b><small>300<\/small><\/li><\/ul>/s);
  assert.doesNotMatch(after, /data-chest|Coração Elemental<\/b>/);
  const lord = await screen(state, "ashkaryn", "hard");
  assert.match(lord, /<h3>Paga a cada vitória<\/h3>/);
  assert.match(lord, /data-chest="ashkaryn:hard"/);
  assert.match(lord, /Coração Elemental<\/b>/);
});

test("hovering the heart tells what it is for: the XP potion", async () => {
  const state = kingdom();
  assert.match(await screen(state, "ashkaryn", "easy"), /<li data-material="heart" tabindex="0">/);
  const card = cardFor(toView(state), { material: "heart" })!;
  const text = card.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  assert.match(text, /Faz a Poção de XP/);
  assert.match(text, /\+50% de XP/);
  assert.match(text, /Dura 2 ?h.* de caçada/);
  assert.match(text, /Por herói 1 por dia/);
  assert.match(text, /Alquimia 50/);
  assert.match(text, /13\.000|13 mil/);
  assert.match(text, /Onde cai Chefes/);
  assert.doesNotMatch(text, /forja/);
});

test("the sheet says the kills are only spent on a win, and lists no boss skills", async () => {
  for (const id of ["ignivar", "ashkaryn"]) {
    const html = await screen(kingdom(), id);
    assert.match(html, /Só gasta se vencer/);
    assert.doesNotMatch(html, /Habilidades|Rugido Atordoante/);
  }
});

test("only the floor captain and the boss show a chest; the others show the loose piece", () => {
  const view = toView(newGame("mage", 0, 1)), hunt = huntById("rats");
  for (const [kind, closed] of [["common", false], ["golden", false], ["captain", true], ["boss", true]] as const) {
    const button = creatureSheet(hunt, 10, view, kind).match(/<button data-key="loot-chest"[^]*?<\/button>/)![0];
    assert.match(button, closed ? /Baú do nível \d+/ : /class="loose"[^]*Peça de nível \d+/, kind);
    assert.equal(button.includes('class="loose"'), !closed, kind);
  }
});
