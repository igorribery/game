// A tela Construções e os números que já saem com o bônus dos prédios.
import assert from "node:assert/strict";
import { test } from "node:test";
import { meltYield } from "../../client/src/novo/bag-piece.js";
import { buildingsTab } from "../../client/src/novo/buildings.js";
import { pieceChance } from "../../client/src/novo/creatures.js";
import { creatureSheet } from "../../client/src/novo/creatures.js";
import { odds } from "../../client/src/novo/format.js";
import { trainingSkills } from "../../client/src/novo/hero-skills.js";
import { screenAt, pathOf } from "../../client/src/novo/routes.js";
import { shopTab } from "../../client/src/novo/shop.js";
import type { Store } from "../../client/src/novo/store.js";
import { handleWork, recipeSheet } from "../../client/src/novo/workshop.js";
import { bossTab } from "../../client/src/novo/bosses.js";
import { captainPieceChance, materialChance } from "../../shared/advance.js";
import { BUILDING_IDS } from "../../shared/buildings.js";
import { huntById } from "../../shared/dungeons.js";
import { newGame, startTraining, type GameState } from "../../shared/state.js";
import { toView } from "../../shared/view.js";
import { FakeElement, newRoot, page } from "./fake-dom.js";

function kingdom(): GameState {
  const state = newGame("mage", 0, 1);
  state.ruler = { look: "king", name: "Teste" };
  state.heroes[0].level = 250;
  Object.assign(state, { gold: 1e8, essence: 1e5 });
  for (const id of Object.keys(state.materials) as (keyof GameState["materials"])[]) state.materials[id] = 5000;
  return state;
}
const storeOf = (state: GameState, act?: unknown) => ({ view: toView(state), act }) as unknown as Store;
function screen(state: GameState): string {
  const { fake, root } = newRoot();
  buildingsTab.render(root, storeOf(state));
  return fake.shown;
}
/** O quadro de um prédio só. */
const cardOf = (html: string, name: string): string => html.split("<section>").find((part) => part.includes(`<h3>${name}</h3>`))!;

test("each building shows its level, its bonus now and next, and when its look changes", () => {
  const state = kingdom();
  state.buildings.forge = 4;
  const html = screen(state);
  assert.equal(html.match(/data-do="build"/g)!.length, 6);
  const forge = cardOf(html, "Forja");
  for (const text of ["Nível 4 de 10", "+4%", "+5%", "Oficina", "Muda no nível 5", "Nível 40", "200.000"]) assert.ok(forge.includes(text), text);
  assert.doesNotMatch(html, /undefined|NaN|\[object|>null/);
});

test("the last level shows only the bonus, and what is missing turns the button off", () => {
  const state = kingdom();
  for (const id of BUILDING_IDS) state.buildings[id] = 10;
  assert.doesNotMatch(screen(state), /data-do="build"/);
  assert.equal(screen(state).match(/Máximo/g)!.length, 6);
  const poor = kingdom();
  poor.gold = 999;
  const gate = cardOf(screen(poor), "Masmorras");
  assert.match(gate, /class="short"[^>]*>.*Ouro/s);
  assert.match(gate, /data-id="gate"[^>]* disabled/);
  assert.match(gate, /Falta ouro/);
});

test("raising a building sends the level on screen", async () => {
  const state = kingdom();
  const sent: unknown[] = [];
  const store = () => storeOf(state, async (path: string, body: object) => { sent.push([path, body]); return null; });
  page.message = new FakeElement();
  await buildingsTab.handle("build", { id: "temple" }, store());
  assert.deepEqual(sent, [["/build", { id: "temple", from: 0 }]]);
});

test("a dear building asks first: no sends nothing, yes sends the confirmation", async () => {
  const state = kingdom();
  state.buildings.forge = 7;
  const sent: unknown[] = [];
  const store = storeOf(state, async (path: string, body: object) => { sent.push([path, body]); return null; });
  const texts: Record<string, { textContent: string }> = {};
  const answering = (answer: string) => {
    const closing: (() => void)[] = [];
    const dialog = {
      returnValue: "",
      addEventListener: (_name: string, done: () => void) => closing.push(done),
      showModal() { queueMicrotask(() => { this.returnValue = answer; closing.forEach((done) => done()); }); },
      querySelector: () => null,
    };
    return ((id: string) => (id === "confirm" ? dialog : (texts[id] ??= new FakeElement() as never))) as never;
  };
  const before = page.getElementById;
  try {
    page.getElementById = answering("");
    await buildingsTab.handle("build", { id: "forge" }, store);
    assert.deepEqual(sent, []);
    assert.match(texts["confirm-text"].textContent, /nível 8\? Custa 3\.000\.000 de ouro, 2\.500 de metal, 1\.000 de essência/);
    page.getElementById = answering("yes");
    await buildingsTab.handle("build", { id: "forge" }, store);
    assert.deepEqual(sent, [["/build", { id: "forge", from: 7, confirm: true }]]);
  } finally {
    page.getElementById = before;
  }
});

test("a double click pays once, even when the answer comes between the two clicks", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 1_000_000 });
  page.message = new FakeElement();
  const state = kingdom();
  const sent: string[] = [];
  const act = async (path: string) => { sent.push(path); if (path === "/build") state.buildings.depot++; return null; };
  const twice = async (click: () => Promise<unknown>) => {
    await click();
    t.mock.timers.tick(200);
    await click();
  };
  await twice(() => buildingsTab.handle("build", { id: "depot" }, storeOf(state, act)) as Promise<unknown>);
  assert.deepEqual([sent, state.buildings.depot], [["/build"], 1]);
  t.mock.timers.tick(600);
  await buildingsTab.handle("build", { id: "depot" }, storeOf(state, act));
  assert.equal(state.buildings.depot, 2, "um clique depois de uma pausa vale");
  sent.length = 0;
  await twice(() => handleWork("make", {}, { kind: 0, tier: 0, count: 1 } as never, storeOf(state, act)));
  assert.deepEqual(sent, ["/forge"]);
});

test("creature XP and the alchemy recipe carry the bonus", () => {
  const plain = kingdom(), built = kingdom();
  for (const id of BUILDING_IDS) [plain.buildings[id], built.buildings[id]] = [0, 10];
  const xp = (state: GameState) => Number(/data-label="XP">([\d.,]+)/.exec(creatureSheet(huntById("rats"), 10, toView(state), "boss" as never))![1].replace(/\./g, "").replace(",", "."));
  assert.ok(Math.abs(xp(built) / xp(plain) - 1.1) < 0.01);
  assert.match(recipeSheet(toView(built), { grade: 1, count: 1 }, "Lotes"), /Chance de sair em dobro: 20%/);
  assert.doesNotMatch(recipeSheet(toView(built), { kind: 0, tier: 0, count: 1 } as never, "Peças"), /em dobro/);
});

test("the old address of the temple still opens the buildings", () => {
  assert.deepEqual([screenAt("/templo"), screenAt("/construcoes"), pathOf("temple")], ["temple", "temple", "/construcoes"]);
});

test("the numbers on the other screens already carry the bonus", () => {
  const plain = kingdom(), built = kingdom();
  for (const state of [plain, built]) {
    startTraining(state, 0);
    Object.assign(state.heroes[0].skills.fire!, { level: 60, points: 0 });
  }
  for (const id of BUILDING_IDS) built.buildings[id] = 10;
  const [small, big] = [toView(plain), toView(built)];
  assert.deepEqual([meltYield(small, 3, 100), meltYield(big, 3, 100)], ["400 de essência", "480 de essência"]);
  const rats = huntById("rats");
  assert.equal(pieceChance(rats, "captain", 1, big), captainPieceChance(rats, 0.1));
  assert.match(creatureSheet(rats, 1, big, "common" as never), new RegExp(odds(materialChance(rats, 0.1)).replace(",", ",")));
  assert.notEqual(trainingSkills(small, small.heroes[0]), trainingSkills(big, big.heroes[0]));
  const shop = (state: GameState) => { const { fake, root } = newRoot(); shopTab.render(root, storeOf(state)); return fake.shown; };
  assert.notEqual(shop(plain), shop(built));
});

test("kills with a fraction show rounded down", async () => {
  const state = kingdom();
  state.souls.fogo = 1999.98;
  const { fake, root } = newRoot();
  await bossTab.handle("view", { id: "ignivar" }, storeOf(state));
  bossTab.render(root, storeOf(state));
  assert.match(fake.shown, /1\.999 de 2\.000 abates/);
  assert.match(fake.shown, /data-do="summon" data-main disabled/);
});

test("the training center shows the XP of whoever is out of the team, and how far it goes", () => {
  const state = kingdom();
  state.heroes[0].level = 50;
  const card = cardOf(screen(state), "Centro de Treinamento");
  for (const text of ["XP para quem está fora do time", "+20%", "+24%", "Banco até o nível 35"]) assert.ok(card.includes(text), text);
  state.buildings.training = 10;
  assert.ok(cardOf(screen(state), "Centro de Treinamento").includes("+60%"));
  assert.doesNotMatch(cardOf(screen(state), "Forja"), /fora do time/);
});
