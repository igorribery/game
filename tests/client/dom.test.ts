import { dropsBody } from "../../client/src/novo/drops.js";
import { slotsOf } from "../../shared/catalog.js";
import { existsSync } from "node:fs";
import { abilityList, pickAbility } from "../../client/src/novo/abilities.js";
import { cardFor } from "../../client/src/novo/item-card.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { bagTab, inventoryTab, resetBag, showHero } from "../../client/src/novo/bag.js";
import { paint, paintParts } from "../../client/src/novo/dom.js";
import { forgeTab, openForgeWith, openRefine, openRefineWith } from "../../client/src/novo/forge.js";
import { gateTab, resetGate } from "../../client/src/novo/gate.js";
import { orderHunt, pickFloor } from "../../client/src/novo/hunts.js";
import { analyzer } from "../../client/src/novo/analyzer.js";
import { huntControls, huntDock, huntFrame } from "../../client/src/novo/hunting.js";
import { resetShop, showCustomer, shopTab } from "../../client/src/novo/shop.js";
import { trainingTab } from "../../client/src/novo/training.js";
import { gateScene } from "../../client/src/novo/gate-scene.js";
import { PLACES } from "../../client/src/novo/places.js";
import type { Store } from "../../client/src/novo/store.js";
import { ABILITIES } from "../../shared/abilities.js";
import { PASSIVES } from "../../shared/passives.js";
import { mob } from "../../shared/balance.js";
import { CLASS_IDS, CLASSES, ITEM_LEVELS, kindOf, PIECES, slotAt, TIERS, WAND_IDS, type ClassId, type Place } from "../../shared/catalog.js";
import { HUNTS, huntById, powerOn } from "../../shared/dungeons.js";
import { challengeBoss, addHero, emptyItems, newGame, setAbility, type GameState } from "../../shared/state.js";
import { toView } from "../../shared/view.js";
import { FakeElement, newRoot, page } from "./fake-dom.js";

afterEach(() => { page.activeElement = null; });

/** A tela sempre recebe o reino com as sete vocações: completa as que o teste não preparou. */
function viewOf(state: GameState) {
  for (const cls of CLASS_IDS) if (!state.heroes.some((h) => h.cls === cls)) addHero(state, cls);
  return toView(state);
}
const storeOf = (state: GameState): Store => ({ view: viewOf(state) }) as Store;
const piece = (cls: ClassId, place: Place, rank = 0): number => kindOf(slotAt(cls, place)!, rank);

function sheetOf(state: GameState): string {
  const { fake, root } = newRoot();
  gateTab.render(root, storeOf(state));
  return fake.shown;
}

// ---------- redesenho ----------
test("a redraw keeps what the player is typing", () => {
  const { fake, root } = newRoot();
  paint(root, '<input data-key="count" value="1">');
  const field = fake.querySelector('[data-key="count"]')!;
  field.focus();
  field.value = "";
  paint(root, '<p>novo</p><input data-key="count" value="1">');
  const again = fake.querySelector('[data-key="count"]')!;
  assert.notEqual(again, field);
  assert.equal(again.value, "");
  assert.equal(page.activeElement, again);
});

test("a redraw updates a field nobody is typing in", () => {
  const { fake, root } = newRoot();
  paint(root, '<input data-key="floor" value="1">');
  paint(root, '<input data-key="floor" value="2">');
  assert.equal(fake.querySelector('[data-key="floor"]')!.value, "2");
});

test("a list keeps its scroll when the server updates it, and another list starts at the top", () => {
  const { fake, root } = newRoot();
  fake.scrollTop = 40;
  paint(root, '<div data-scroll="mage">a</div>');
  fake.querySelector("[data-scroll]")!.scrollTop = 300;
  paint(root, '<div data-scroll="mage">b</div>');
  assert.deepEqual([fake.scrollTop, fake.querySelector("[data-scroll]")!.scrollTop], [40, 300]);
  paint(root, '<div data-scroll="druid">c</div>');
  assert.equal(fake.querySelector("[data-scroll]")!.scrollTop, 0);
});

test("only the part that changed is painted again", () => {
  const { fake, root } = newRoot();
  const frame = '<div data-part="doll"></div><div data-part="grid"></div>';
  paintParts(root, frame, { doll: '<i data-key="doll"></i>', grid: "1" });
  const doll = fake.querySelector('[data-key="doll"]');
  paintParts(root, frame, { doll: '<i data-key="doll"></i>', grid: "2" });
  assert.equal(fake.querySelector('[data-key="doll"]'), doll);
  assert.equal(fake.querySelector('[data-part="grid"]')!.innerHTML, "2");
});

// ---------- heróis ----------
test("each hero has the right places: shield, orb, or both hands taken by the weapon", () => {
  const state = newGame("warrior", 0, 1);
  state.heroes.push(newGame("mage", 0, 1).heroes[0], newGame("archer", 0, 1).heroes[0]);
  const screenOf = (cls: ClassId): string => {
    const { fake, root } = newRoot();
    showHero(cls);
    bagTab.render(root, storeOf(state));
    return fake.querySelector('[data-part="left"]')!.innerHTML + fake.querySelector('[data-part="right"]')!.innerHTML;
  };
  const placesIn = (html: string): string[] => [...html.matchAll(/data-place="(\w+)"/g)].map(([, place]) => place);
  assert.deepEqual(placesIn(screenOf("warrior")), ["helmet", "armor", "legs", "boots", "weapon", "off", "ring", "charm"]);
  assert.match(screenOf("warrior"), />Escudo</);
  assert.match(screenOf("mage"), />Orbe</);
  const archer = screenOf("archer");
  assert.deepEqual(placesIn(archer), ["helmet", "armor", "legs", "boots", "weapon", "ring", "charm"]);
  assert.match(archer, /<div class="slot two"[\s\S]*>2 mãos</);
  resetBag();
});

test("the seven heroes are all there, and the team cannot be emptied", () => {
  const { fake, root } = newRoot();
  showHero("warrior");
  bagTab.render(root, storeOf(newGame("warrior", 0, 1)));
  resetBag();
  assert.equal(fake.shown.match(/<small>Nível 1</g)!.length, 7);
  assert.match(fake.shown, /data-do="team"[^>]*disabled/);
  assert.match(fake.shown, /O time precisa de 1 herói/);
});

test("each hero shows four abilities and its passive, says which two it takes, and asks the server to change them", async () => {
  const state = newGame("mage", 0, 1);
  const { fake, root } = newRoot();
  showHero("mage");
  bagTab.render(root, storeOf(state));
  const shown = fake.querySelector('[data-part="content"]')!.innerHTML;
  for (const { cls, name } of Object.values(ABILITIES)) assert.equal(shown.includes(`<b>${name}</b>`), cls === "mage", name);
  for (const { cls, name } of Object.values(PASSIVES)) assert.equal(shown.includes(`<b>${name}</b>`), cls === "mage", name);
  assert.equal(shown.match(/<li class="on">/g)!.length, 2);
  assert.equal(shown.match(/data-do="ability"/g)!.length, 10, "a passiva também se escolhe");
  assert.equal(shown.match(/aria-pressed="true"/g)!.length, 2);
  assert.doesNotMatch(fake.shown, /data-do="focus"/, "o treino fica na tela dele");
  const asked: unknown[] = [];
  const store = { view: viewOf(state), act: async (path: string, body: object) => { asked.push([path, body]); } } as unknown as Store;
  await bagTab.handle("ability", { cls: "mage", ability: "meteor", slot: "0" }, store);
  assert.deepEqual(asked, [], "ela já está nesse lugar");
  await bagTab.handle("ability", { cls: "mage", ability: "chain", slot: "1" }, store);
  assert.deepEqual(asked, [["/ability", { cls: "mage", slot: 1, ability: "chain" }]]);
});

test("the training screen shows only the heroes that are training now", () => {
  const state = newGame("warrior", 0, 1);
  state.heroes.push(newGame("druid", 0, 1).heroes[0]);
  const { fake, root } = newRoot();
  trainingTab.render(root, storeOf(state));
  for (const name of ["Gelo", "Terra"]) assert.match(fake.shown, new RegExp(`<b>${name} 10</b>`));
  assert.doesNotMatch(fake.shown, /<b>Ataque 10<\/b>/, "o Guerreiro está na masmorra");
  assert.match(fake.shown, /data-do="focus"/);
  assert.match(fake.shown, /data-do="train"/);
  state.activity = "training";
  trainingTab.render(root, storeOf(state));
  for (const name of ["Ataque", "Defesa", "Defesa Elemental", "Gelo", "Terra"]) assert.match(fake.shown, new RegExp(`<b>${name} 10</b>`));
  state.activity = "idle";
  trainingTab.render(root, storeOf(state));
  assert.match(fake.shown, /class="yard"[\s\S]*Ninguém está treinando[\s\S]*data-do="train"/);
  assert.doesNotMatch(fake.shown, /data-do="focus"/);
});

// ---------- inventário ----------
test("when the chosen stack runs out, no other piece is offered for sale", async () => {
  const { fake, root } = newRoot();
  const state = newGame("warrior", 0, 1);
  state.bag[0][0] = 1;
  state.bag[28][2] = 2;
  await bagTab.handle("pick", { kind: "0", tier: "0" }, storeOf(state));
  bagTab.render(root, storeOf(state));
  assert.match(fake.shown, /data-do="sell"/);
  state.bag[0][0] = 0;
  bagTab.render(root, storeOf(state));
  assert.doesNotMatch(fake.shown, /data-do="(sell|melt)"/);
  assert.match(fake.shown, /Clique em uma peça/);
});

test("the quantity has its own buttons, and changing shelf drops the chosen piece", async () => {
  const { fake, root } = newRoot();
  const state = newGame("warrior", 0, 1);
  state.bag[0][0] = 3;
  state.bag[0][2] = 3;
  const store = storeOf(state);
  await bagTab.handle("shelf", { tab: "items" }, store);
  await bagTab.handle("pick", { kind: "0", tier: "0" }, store);
  bagTab.render(root, store);
  assert.match(fake.shown, /data-do="sell"/);
  assert.doesNotMatch(fake.shown, /data-do="melt"/, "a Comum não dá essência");
  await bagTab.handle("pick", { kind: "0", tier: "2" }, store);
  await bagTab.handle("more", {}, store);
  bagTab.render(root, store);
  assert.match(fake.shown, /value="2"/);
  assert.match(fake.shown, /Desmontar por 2 de essência/);
  await bagTab.handle("less", {}, store);
  await bagTab.handle("less", {}, store);
  bagTab.render(root, store);
  assert.match(fake.shown, /value="1"/);
  await bagTab.handle("shelf", { tab: "materials" }, store);
  bagTab.render(root, store);
  assert.doesNotMatch(fake.shown, /data-do="(sell|melt)"/);
  await bagTab.handle("shelf", { tab: "items" }, store);
});

test("a piece shows its level, its attributes and how it compares with the one in use", async () => {
  const { fake, root } = newRoot();
  const state = newGame("warrior", 0, 1);
  const weapon = piece("warrior", "weapon", 3); // nível 40
  state.bag[weapon][2] = 1;
  await bagTab.handle("pick", { kind: String(weapon), tier: "2" }, storeOf(state));
  bagTab.render(root, storeOf(state));
  assert.match(fake.shown, /Exige nível <b>40<\/b>/);
  assert.doesNotMatch(fake.shown, /data-do="equip"/);
  assert.match(fake.shown, /Dano base<\/span><b>\+[\d,]+ <em class="up">▲ /);
  state.heroes[0].level = 40;
  bagTab.render(root, storeOf(state));
  assert.match(fake.shown, /data-do="equip"/);
});

test("each hero is a card, and clicking it opens its pieces, abilities, masteries and stats", async () => {
  const state = newGame("warrior", 0, 1);
  state.heroes.push(newGame("mage", 0, 1).heroes[0]);
  state.bag[piece("warrior", "ring", 0)][0] = 1;
  state.bag[piece("mage", "ring", 0)][0] = 1;
  const { fake, root } = newRoot();
  const store = storeOf(state);
  const click = async (action: string, data: Record<string, string> = {}): Promise<string> => {
    await bagTab.handle(action, data, store);
    bagTab.render(root, store);
    return fake.shown;
  };
  const stored = (html: string): number => html.match(/data-do="pick"/g)?.length ?? 0;
  resetBag();
  bagTab.render(root, store);
  assert.equal(fake.shown.match(/data-do="card"/g)!.length, CLASS_IDS.length);
  assert.doesNotMatch(fake.shown, /data-do="worn"/);
  assert.equal(stored(fake.shown), 2);

  const mage = await click("card", { cls: "mage" });
  assert.equal(mage.match(/data-do="worn"/g)!.length, 8);
  assert.equal(mage.match(/data-do="ability"/g)!.length, 10);
  assert.equal(stored(mage), 1, "só as peças que o Mago usa");
  assert.match(await click("page", { page: "masteries" }), /<b>Fogo 10<\/b>/);
  assert.match(await click("page", { page: "stats" }), /Golpes por segundo/);

  const closed = await click("card", { cls: "mage" });
  assert.doesNotMatch(closed, /class="open-sheet/);
  assert.equal(stored(closed), 2);
  resetBag();
});

// ---------- caçada ----------
test("a locked group that fell shows where it returns to", () => {
  const state = newGame("warrior", 0, 1);
  state.cleared = { rats: 8 };
  Object.assign(state.hunt, { floor: 8, home: 9, locked: true, wins: 3, need: 10, falls: 1 });
  assert.match(huntControls(toView(state)), /title="Travado no andar 9"/);
  assert.match(huntFrame(toView(state)), /3 de 10 chefes para subir\. Caiu 1 de 3 vezes seguidas\. Aberto até o andar 9/);
});

test("the dock has three places: the team and the free ones", () => {
  const html = huntDock(toView(newGame("warrior", 0, 1)));
  assert.equal(html.match(/data-hero=/g)!.length, 1);
  assert.equal(html.match(/Espaço livre/g)!.length, 2);
  assert.equal(html.match(/<li class="on"/g)!.length, 2);
  assert.equal(html.match(/<li class="off"/g)!.length, 3);
  const calm = newGame("warrior", 0, 1);
  calm.heroes[0].abilities = ["lastStand", "whirl"];
  assert.doesNotMatch(huntDock(toView(calm)), /data-ability="lastStand"[^>]*data-note/, "a passiva não recarrega");
  setAbility(calm, "warrior", 1, "bulwark");
  const pending = huntDock(toView(calm));
  assert.match(pending, /<li class="on leaving"><button[^>]*data-ability="whirl"/);
  assert.match(pending, /<li class="off coming"><button[^>]*data-ability="bulwark"/);
});

test("two clicks on the hunt swap two abilities, and the tip shows the same sheet as the Heroes tab", async () => {
  const state = newGame("mage", 0, 1);
  const asked: unknown[] = [];
  const store = { view: toView(state), act: async (path: string, body: object) => { asked.push([path, body]); } } as unknown as Store;
  const click = (ability: string) => pickAbility(store, { cls: "mage", ability });
  await click("chain");
  assert.match(huntDock(toView(state)), /data-ability="chain" aria-pressed="true"/);
  await click("combustion"); // as duas estão de fora: só muda a escolhida
  await click("meteor");
  await click("meteor");
  await click("meteor"); // clicar de novo na mesma desfaz a escolha
  await click("thunderbolt");
  await click("chain");
  assert.deepEqual(asked, [["/ability", { cls: "mage", slot: 0, ability: "combustion" }], ["/ability", { cls: "mage", slot: 1, ability: "chain" }]]);
  const card = cardFor(toView(state), { kit: "mage:meteor" })!;
  const facts = /<small class="facts-line">.*?<\/small>/.exec(card)![0];
  assert.match(facts, /de dano.*Recarga.*Lança em/);
  assert.ok(abilityList("mage", state.heroes[0]).includes(facts));
  const locked = abilityList("mage", state.heroes[0], "never");
  assert.match(locked, /Na luta com chefe não dá para trocar/);
  assert.equal(locked.match(/data-do="ability"[^>]* disabled/g)?.length, locked.match(/data-do="ability"/g)!.length);
  assert.doesNotMatch(abilityList("mage", state.heroes[0], "wave"), /data-do="ability"[^>]* disabled/);
});

test("the analyzer shows each hero's own xp per hour and time to the next level", () => {
  const state = newGame("warrior", 0, 1);
  state.heroes[0].level = 24;
  state.tally = { seconds: 1800, kills: 0, gold: 0, xp: 12_800, damage: { warrior: 4200 }, items: emptyItems(), materials: {}, keys: 0 };
  // nível 24 pede 25.400 de XP; a 25.600 por hora, faltam 59 min
  assert.match(analyzer(toView(state)), /<img src="\/assets\/novo\/warrior\.jpg" alt="">Guerreiro <small>24<\/small><\/th><td>4\.200 <small>100%<\/small><\/td><td>12\.800<\/td><td>25\.600<\/td><td><small>falta 25\.400<\/small> 59 min</);
});

test("a hero who left the team stays in the analyzer, and the xp shows only in the table of heroes", () => {
  const state = newGame("warrior", 0, 1);
  state.heroes.push(newGame("mage", 0, 1).heroes[0]);
  state.tally = { seconds: 3600, kills: 0, gold: 0, xp: 0, damage: { warrior: 100, mage: 300 }, heroes: { warrior: { seconds: 3600, xp: 1000 }, mage: { seconds: 1800, xp: 2000 } }, items: emptyItems(), materials: {}, keys: 0 };
  const html = analyzer(toView(state));
  assert.match(html, /Mago <small>1<\/small><\/th><td>300 <small>75%<\/small><\/td><td>2\.000<\/td><td>4\.000<\/td><td><small>Fora do time<\/small>/);
  assert.doesNotMatch(html, /<dt>XP<\/dt>/);
});

test("the loot list opens with the gold and draws the boss key in the dungeon's color", () => {
  const state = newGame("warrior", 0, 1);
  state.tally = { seconds: 60, kills: 1, gold: 1234.7, xp: 0, damage: {}, items: emptyItems(), materials: {}, keys: 2 };
  const list = analyzer(toView(state)).split('class="tally-loot"')[1];
  assert.match(list, /^[^>]*><li><span class="art"[^>]*><\/span><span>Ouro<\/span><b>1\.234<\/b>/);
  assert.match(list, /<li><svg class="key-art" data-element="fisico".*<\/svg><span>Chave de boss<\/span><b>2<\/b>/);
});

test("the dungeon map has ten floors, opens them one by one and only offers the boss with floor 10 and a key", () => {
  const state = newGame("warrior", 0, 1);
  state.cleared = { rats: 2 };
  const trail = () => huntControls(toView(state));
  assert.equal(trail().match(/data-do="floor"/g)!.length, 10);
  assert.match(trail(), /data-floor="2"[^>]*aria-label="Andar 2, vencido"[^>]*><svg class="check"/);
  assert.match(trail(), /data-floor="3"[^>]*aria-pressed="false" >/, "o seguinte ao último vencido abre");
  assert.match(trail(), /data-floor="4"[^>]*aria-label="Andar 4, fechado"[^>]*disabled><svg class="padlock"/);
  assert.match(trail(), /data-do="boss" data-id="rats" disabled><b>Boss<\/b><small>Vença o andar 10</);
  state.cleared = { rats: 10 };
  assert.match(trail(), /disabled><b>Boss<\/b><small>Falta a chave</);
  state.keys = { rats: 2 };
  assert.match(trail(), /data-do="boss" data-id="rats" ><b>Enfrentar o boss<\/b><small>Gasta 1 chave \(tem 2\)</);
  state.hunt.challenge = true;
  assert.equal(trail().match(/data-do="floor"[^>]*disabled/g)!.length, 10, "um clique não desiste do boss");
  assert.match(trail(), /data-do="repeat"/);
});

test("the map marks where the team is, and draws the dungeon's monsters only on the sheet", async () => {
  const state = newGame("warrior", 0, 1);
  state.activity = "dungeon";
  const hunting = huntControls(toView(state));
  assert.match(hunting, /data-floor="1"[^>]*o time está aqui[^>]*>(<svg[^>]*>.*?<\/svg>)?<span class="pin"><img src="\/assets\/novo\/warrior\.jpg"/);
  assert.equal(hunting.match(/class="pin"/g)!.length, 1);
  assert.doesNotMatch(hunting, /class="den"/);
  const sheet = sheetOf(state);
  assert.equal(sheet.match(/class="den"/g)!.length, 3);
  await gateTab.handle("view", { id: "bugs" }, storeOf(state));
  assert.doesNotMatch(sheetOf(state), /class="pin"/, "o time não está nesta masmorra");
  resetGate();
});

test("the hunt buttons send the floor clicked and the boss order", async () => {
  const sent: unknown[] = [];
  const store = { view: toView(newGame("warrior", 0, 1)), act: async (path: string, body: object) => { sent.push([path, body]); } } as unknown as Store;
  await orderHunt("floor", { floor: "1" }, store);
  await orderHunt("boss", { id: "rats" }, store);
  assert.deepEqual(sent, [["/hunt", { id: "rats", floor: 1, locked: false }], ["/boss", { id: "rats", repeat: true }]]);
});

test("on the boss fight the lock gives place to Repeat, which comes on and can be turned off", async () => {
  const state = newGame("warrior", 0, 1);
  state.cleared = { rats: 10 };
  state.keys = { rats: 3 };
  challengeBoss(state, "rats", 0, true);
  const on = huntControls(toView(state));
  assert.match(on, /data-do="repeat"[^>]*aria-pressed="true"[^>]*>(?:<svg[^]*?<\/svg>)Repetir: 2 chaves/);
  assert.doesNotMatch(on, /data-do="lock"|data-do="repeat"[^>]*disabled/);
  assert.match(huntFrame(toView(state)), /O time repete até acabarem as chaves/);
  const sent: unknown[] = [];
  const store = { view: toView(state), act: async (path: string, body: object) => { sent.push([path, body]); } } as unknown as Store;
  await orderHunt("repeat", {}, store);
  assert.deepEqual(sent, [["/repeat", { on: false }]]);
  state.hunt.repeat = false;
  state.keys = { rats: 1 };
  assert.match(huntControls(toView(state)), /data-do="repeat"[^>]*aria-pressed="false"[^]*Repetir: 1 chave</);
  assert.match(huntFrame(toView(state)), /Depois dela, o time volta ao andar 10/);
});

test("a refused floor stays picked, so the button still asks for what the trail shows", async () => {
  const sent: any[] = [];
  const store = { view: toView(newGame("warrior", 0, 1)), act: async (_path: string, body: object) => { sent.push(body); throw new Error("Escolha um andar de 1 a 1."); } } as unknown as Store;
  pickFloor(9);
  await orderHunt("enter", {}, store);
  await orderHunt("enter", {}, store);
  assert.deepEqual(sent.map((s) => s.floor), [9, 9]);
  pickFloor(null);
});

// ---------- masmorras ----------
test("a dungeon above the hero's level shows its monsters but cannot be entered", async () => {
  const state = newGame("warrior", 0, 1);
  await gateTab.handle("view", { id: "eternalPeak" }, storeOf(state));
  const closed = sheetOf(state);
  assert.match(closed, /disabled>Exige nível 80<\/button>/);
  assert.match(closed, /data-label="Vida">[\d.]+</);
  assert.match(closed, /data-label="Defesa">40%/);
  assert.match(closed, /fechada, exige nível 80/);
  assert.match(closed, /data-do="enter" data-main data-id="eternalPeak" disabled>/);
  await gateTab.handle("view", { id: "rats" }, storeOf(state));
  assert.match(sheetOf(state), /data-do="watch"/);
});

test("a filter hides the other cards without moving the ones that stay", async () => {
  const state = newGame("warrior", 0, 1);
  const order = (html: string): string[] => [...html.matchAll(/data-key="view-(\w+)"/g)].map(([, id]) => id);
  const all = sheetOf(state);
  await gateTab.handle("filter", { type: "xp" }, storeOf(state));
  const some = sheetOf(state);
  assert.deepEqual(order(some), order(all));
  assert.ok(some.includes(" gone") && !all.includes(" gone"));
  resetGate();
});

test("picking a floor on the map shows the monsters of that floor", async () => {
  const state = newGame("warrior", 0, 1);
  state.cleared = { rats: 1 };
  await gateTab.handle("floor", { floor: "2" }, storeOf(state));
  const html = sheetOf(state);
  assert.match(html, /Andar 2 de 10: \d ondas e o chefe/);
  assert.match(html, new RegExp(`data-label="Vida">${Math.floor(mob(powerOn(huntById("rats"), 2), 0.1).hp)}<`));
  assert.match(html, /data-do="enter"/);
  resetGate();
});

test("the boss sheet shows what it asks and what it pays, and the order needs a key", async () => {
  const state = newGame("warrior", 0, 1);
  state.cleared = { rats: 10 };
  await gateTab.handle("boss", { id: "rats" }, storeOf(state));
  assert.match(sheetOf(state), /<b>Essência<\/b><small>20</);
  assert.match(sheetOf(state), /data-do="challenge" data-main data-id="rats" disabled>Enfrentar o boss \(1 chave\)/);
  state.keys = { rats: 1 };
  assert.match(sheetOf(state), /data-do="challenge" data-main data-id="rats">/);
  resetGate();
});

test("each dungeon shows every element", async () => {
  const state = newGame("warrior", 0, 1);
  const first = sheetOf(state);
  assert.equal(first.match(/<li class="(weak|resist|immune|plain)"/g)!.length, 7);
  assert.match(first, /class="resist"[^>]*><img[^>]*><span>Físico<\/span><b>95%/);
  assert.match(first, /class="weak"[^>]*><img[^>]*><span>Raio<\/span><b>115%/);
  await gateTab.handle("view", { id: "emberNest" }, storeOf(state));
  assert.match(sheetOf(state), /class="immune"[^>]*><img[^>]*><span>Fogo<\/span><b>0%/);
  resetGate();
});

test("picking a creature shows its chances in percent, and a closed floor cannot be entered", async () => {
  const state = newGame("warrior", 0, 1);
  assert.match(sheetOf(state), /<b>Chave do boss<\/b><small>0,13%</);
  // Uma chave por masmorra, na cor da primeira ala: não muda no andar 7.
  const porao = /class="key-art" data-element="fisico"/;
  assert.match(sheetOf(state), porao);
  await gateTab.handle("creature", { kind: "captain" }, storeOf(state));
  assert.match(sheetOf(state), /<b>Chave do boss<\/b><small>0,75%</);
  assert.match(sheetOf(state), /<b>Trapo<\/b><small>62%</);
  assert.match(sheetOf(state), /data-do="chest"[^>]*>.*<small>10%</);
  await gateTab.handle("floor", { floor: "7" }, storeOf(state));
  assert.doesNotMatch(sheetOf(state), /está fechado/);
  assert.match(sheetOf(state), porao);
  assert.match(sheetOf(state), /data-do="enter" data-main data-id="rats" disabled/);
  resetGate();
});

test("the chest lists every piece of the account's heroes, with its chance", () => {
  const view = toView(newGame("warrior", 0, 1));
  const html = dropsBody(huntById("rats"), 1, view, "captain");
  const slots = slotsOf("warrior").length;
  assert.equal(html.match(/<li data-item="\d+:0"><span class="ic"/g)!.length, slots);
  assert.match(html, /chefe soltar 1 baú, com 1 peça: <b>10%/);
  assert.match(html, /Comum<\/span><b>80%.*Incomum<\/span><b>18%.*Raro<\/span><b>1,6%.*Divino<\/span><b>0,004%/);
  assert.match(dropsBody(huntById("rats"), 10, view, "boss"), /1 baú a cada vitória, com 1 peça.*Raro<\/span><b>80%.*Lendário<\/span><b>17%.*Mítico<\/span><b>2,8%.*Divino<\/span><b>0,2%/);
});

test("without elixir an XP dungeon warns, on the sheet and during the hunt", async () => {
  const state = newGame("warrior", 0, 1);
  await gateTab.handle("view", { id: "bugs" }, storeOf(state));
  assert.match(sheetOf(state), /class="air-mark"[^>]*aria-label="Ar pesado [^:]+: o time causa 20% menos dano\. Falta o Elixir de Proteção de grau \d/);
  assert.match(sheetOf(state), /data-do="use-elixir" data-grade="\d+">Criar na Alquimia/);
  state.elixirs[1] = 40;
  // Só os últimos andares ficam sem elixir: o cartão e o botão de entrar avisam assim mesmo.
  assert.match(sheetOf(state), /<i class="air-mark" title="Ar pesado nos andares \d+ a 10:/);
  assert.match(sheetOf(state), /class="go-wrap">.*data-key="air-enter"/s);
  state.autoElixir = false;
  assert.match(sheetOf(state), /data-do="auto-elixir" data-on="true">Usar elixir/);
  state.autoElixir = true;
  assert.match(sheetOf(state), /class="air-label ok"[^>]*><span class="flask"[^>]*><\/span>40 doses<\/button>/);
  // O balão dá a média dos andares da aba marcada, não de um andar só.
  assert.match(sheetOf(state), /Nos andares 1 a 3 o time gasta em média cerca de [\d.]+ doses por hora\./);
  await gateTab.handle("floor", { floor: "7" }, storeOf(state));
  assert.match(sheetOf(state), /class="air-label bad"[^>]*>Falta elixir grau \d/);
  await gateTab.handle("floor", { floor: "1" }, storeOf(state));
  // Com elixir para todos os andares, o cartão continua dizendo que a masmorra precisa dele.
  state.elixirs[2] = 10;
  assert.match(sheetOf(state), /data-id="bugs"[^]*?<i class="air-mark" title="Precisa do Elixir de Proteção de graus 1 e 2\./);
  assert.doesNotMatch(sheetOf(state), /air-label bad|data-key="air-enter"/);
  state.hunt.id = "bugs";
  assert.match(huntFrame(toView(state)), /20% menos dano/);
  state.hunt.shielded = true;
  assert.doesNotMatch(huntFrame(toView(state)), /menos dano/);
  resetGate();
});

// ---------- forja ----------
test("the forge says what is missing and sends the chosen piece", async () => {
  const { fake, root } = newRoot();
  const state = newGame("warrior", 0, 1);
  state.ruler = { look: "king", name: "Teste" };
  state.heroes[0].level = 10;
  const kind = piece("warrior", "helmet", 1);
  await forgeTab.handle("kind", { kind: String(kind) }, storeOf(state));
  forgeTab.render(root, storeOf(state));
  assert.match(fake.shown, /class="missing">Falta /);
  assert.match(fake.shown, /data-do="make" disabled/);
  Object.assign(state, { gold: 1e6, materials: Object.fromEntries(Object.keys(state.materials).map((id) => [id, 1000])) });
  forgeTab.render(root, storeOf(state));
  assert.doesNotMatch(fake.shown, /data-do="make" disabled/);
  const sent: any[] = [];
  const store = { view: viewOf(state), act: async (path: string, body: object) => { sent.push([path, body]); return null; } } as unknown as Store;
  await forgeTab.handle("make", {}, store);
  assert.deepEqual(sent, [["/forge", { kind, tier: 0, count: 1 }]]);
  openForgeWith(1, 5);
  forgeTab.render(root, storeOf(state));
  assert.match(fake.shown, new RegExp(`Escamas</span><b>1\\.000 / ${TIERS[5].fuseScales}<`));
});

test("the refine shows the next level, its price and its risk, and sends the worn piece", async () => {
  const { fake, root } = newRoot();
  const state = newGame("warrior", 0, 1);
  state.ruler = { look: "king", name: "Teste" };
  const slot = slotAt("warrior", "weapon")!;
  state.heroes[0].gear[slot] = { kind: piece("warrior", "weapon"), tier: 2, plus: 5 };
  openRefine("warrior", "weapon");
  forgeTab.render(root, storeOf(state));
  assert.match(fake.shown, /<b>Espada Curta \+5<\/b>/, "a ficha mostra a peça como está");
  assert.doesNotMatch(fake.shown, /▲ 0</, "o ganho de 1% aparece");
  assert.match(fake.shown, /class="refine-gain"[^>]*>\(\+[\d,]+\)/, "mostra o que veio do refino");
  assert.match(fake.shown, /45%<\/span> de chegar ao \+6/);
  assert.match(fake.shown, /desce para \+4<\/span>.*A peça nunca se perde/s);
  assert.match(fake.shown, /data-do="refine" disabled/);
  Object.assign(state, { gold: 1e6, essence: 1e6 });
  forgeTab.render(root, storeOf(state));
  assert.doesNotMatch(fake.shown, /data-do="refine" disabled/);
  const sent: any[] = [];
  const store = { view: viewOf(state), act: async (path: string, body: object) => { sent.push([path, body]); return null; } } as unknown as Store;
  await forgeTab.handle("refine", {}, store);
  assert.deepEqual(sent, [["/refine", { cls: "warrior", slot }]]);
  state.heroes[0].gear[slot]!.plus = 7;
  forgeTab.render(root, storeOf(state));
  assert.match(fake.shown, /chegou ao refino máximo/);
  assert.doesNotMatch(fake.shown, /data-do="refine"/);
});

test("a stored refined piece has its own place in the bag, with its level", async () => {
  const { fake, root } = newRoot();
  const state = newGame("warrior", 0, 1);
  const kind = piece("warrior", "weapon");
  state.bag[kind][2] = 3;
  state.refined = [{ kind, tier: 2, plus: 4 }];
  inventoryTab.render(root, storeOf(state));
  assert.match(fake.shown, new RegExp(`data-item="${kind}:2:4"[^>]*data-plus="4"`, "s"));
  await inventoryTab.handle("pick", { kind: String(kind), tier: "2", plus: "4" }, storeOf(state));
  inventoryTab.render(root, storeOf(state));
  assert.match(fake.shown, /Espada Curta \+4<\/b>.*Guardadas: 1</s);
  assert.doesNotMatch(fake.shown, /Levar à forja/);
  resetBag();
});

test("Celestial is only shown as a goal of the fusion, which warns that failing loses the pieces", async () => {
  const { fake, root } = newRoot();
  const state = newGame("warrior", 0, 1);
  state.ruler = { look: "king", name: "Teste" };
  await forgeTab.handle("mode", { mode: "make" }, storeOf(state));
  await forgeTab.handle("tier", { tier: "6" }, storeOf(state));
  forgeTab.render(root, storeOf(state));
  assert.match(fake.shown, /<b[^>]*>Celestial<\/b> de nível \d+: <b>só fundindo<\/b>/);
  assert.doesNotMatch(fake.shown, /data-do="(make|fuse)"/);
  await forgeTab.handle("mode", { mode: "fuse" }, storeOf(state));
  forgeTab.render(root, storeOf(state));
  assert.doesNotMatch(fake.shown, /só fundindo/, "na aba Fusão a frase é outra");
  assert.match(fake.shown, /funda <b>3 peças iguais de raridade Divino<\/b>/);
  await forgeTab.handle("to-fuse", {}, storeOf(state));
  forgeTab.render(root, storeOf(state));
  assert.match(fake.shown, /class="alert"[^>]*>.*Se falhar, você perde as 3 peças.*<h3>Custo/s);
  assert.match(fake.shown, /class="pity".*Garantia.*<output>0\/25<\/output>/s);
  assert.match(fake.shown, /Mais 25 erros e vem <b[^>]*>CELESTIAL<\/b> garantido/);
  await forgeTab.handle("tier", { tier: "0" }, storeOf(state));
});

test("the random fusion is filled with pieces of several vocations, and sends exactly them", async () => {
  const { fake, root } = newRoot();
  const state = newGame("warrior", 0, 1);
  state.ruler = { look: "king", name: "Teste" };
  state.gold = state.essence = 1e6;
  const sword = piece("warrior", "weapon", 2), staff = piece("mage", "weapon", 2), low = piece("warrior", "weapon", 1);
  state.bag[sword][0] = 4;
  state.bag[staff][0] = 4;
  state.bag[low][0] = 3;
  const sent: any[] = [];
  const store = { view: viewOf(state), act: async (path: string, body: object) => { sent.push([path, body]); return { made: [], failed: 1, spent: 100 }; } } as unknown as Store;
  const act = async (action: string, data: Record<string, string> = {}): Promise<void> => { await forgeTab.handle(action, data, store); forgeTab.render(root, store); };
  await act("mode", { mode: "fuse" });
  await act("fusion", { mix: "" });
  assert.match(fake.shown, /data-rank="2"[^>]*aria-pressed="true"/, "abre no nível que já dá para fundir");
  assert.doesNotMatch(fake.shown, new RegExp(`mix-add-${low}-0`), "só as peças do nível");
  assert.deepEqual([...fake.shown.matchAll(/data-do="mix-tier"[^>]*data-tier="(\d)"|data-tier="(\d)"[^>]*data-do="mix-tier"/g)].map(([, a, b]) => a ?? b), ["0", "1", "2", "3", "4", "5"]);
  assert.match(fake.shown, /data-do="fuse" disabled/);
  await act("mix-fill");
  assert.match(fake.shown, />5\/5<\/output>/);
  assert.doesNotMatch(fake.shown, /data-do="fuse" disabled/);
  await act("mix-out", { kind: String(sword) });
  assert.match(fake.shown, />4\/5<\/output>/);
  for (let i = 0; i < 3; i++) await act("mix-add", { kind: String(sword), tier: "0" });
  assert.match(fake.shown, />5\/5<\/output>/, "não passa de cinco");
  await act("boost", { boost: "1" });
  assert.match(fake.shown, />5\/5<\/output>/, "a essência não mexe na escolha");
  await act("fuse");
  const [path, body] = sent[0];
  assert.deepEqual([path, body.tier, body.boost, body.all, body.picks.reduce((sum: number, one: any) => sum + one.count, 0)], ["/mix", 0, 1, false, 5]);
  assert.match(fake.shown, />0\/5<\/output>/);
  await act("mix-rank", { rank: "1" });
  assert.match(fake.shown, />0\/3<\/output>.*perde as 3 peças/s, "nos níveis 1 e 10 são três, como na outra");
  await act("mix-tier", { tier: "5" });
  assert.match(fake.shown, /CELESTIAL.*Escamas/s);
  await act("fusion");
  assert.match(fake.shown, /data-do="fuse"/);
  await act("mode", { mode: "make" });
});

test("a rarity the level does not make is dimmed and shows the way through fusion", async () => {
  const { fake, root } = newRoot();
  const state = newGame("warrior", 0, 1);
  state.ruler = { look: "king", name: "Teste" };
  await forgeTab.handle("mode", { mode: "make" }, storeOf(state));
  await forgeTab.handle("kind", { kind: String(piece("warrior", "weapon", 1)) }, storeOf(state));
  await forgeTab.handle("tier", { tier: "3" }, storeOf(state));
  forgeTab.render(root, storeOf(state));
  const dimmed = [...fake.shown.matchAll(/data-tier="(\d)" data-far/g)].map(([, one]) => one);
  assert.deepEqual(dimmed, ["3", "4", "5", "6"]);
  assert.match(fake.shown, /Nível 10 cria até Raro/);
  assert.doesNotMatch(fake.shown, /data-do="make"/);
  await forgeTab.handle("to-fuse", {}, storeOf(state));
  forgeTab.render(root, storeOf(state));
  assert.match(fake.shown, /vem <b[^>]*>LENDÁRIO<\/b> garantido/);
  assert.doesNotMatch(fake.shown, /data-far[^>]*data-do="tier"|data-tier="\d" data-far/);
  await forgeTab.handle("mode", { mode: "make" }, storeOf(state));
  await forgeTab.handle("tier", { tier: "0" }, storeOf(state));
});

test("the forge offers every item level it makes and blocks those no hero can use", async () => {
  const { fake, root } = newRoot();
  const state = newGame("warrior", 0, 1);
  state.ruler = { look: "king", name: "Teste" };
  Object.assign(state, { gold: 1e6, materials: { ...state.materials, metal6: 1000 } });
  await forgeTab.handle("mode", { mode: "make" }, storeOf(state));
  await forgeTab.handle("tier", { tier: "0" }, storeOf(state));
  await forgeTab.handle("kind", { kind: String(piece("warrior", "weapon", 6)) }, storeOf(state));
  forgeTab.render(root, storeOf(state));
  assert.equal(fake.shown.match(/data-key="level-/g)!.length, ITEM_LEVELS.length - 1, "a de nível 1 não se cria");
  assert.match(fake.shown, /Precisa de um herói no nível 100/);
  assert.match(fake.shown, /data-do="make" disabled/);
});

// ---------- todas as telas ----------
test("every screen draws a full account without holes, and no two controls share a key", async () => {
  const state = newGame("warrior", 0, 1);
  state.ruler = { look: "queen", name: "Teste" };
  state.heroes = CLASS_IDS.map((cls) => ({ ...newGame(cls, 0, 1).heroes[0], level: 60 }));
  state.team = ["warrior", "mage", "archer"];
  state.gold = 9_999_999;
  state.elixirs[1] = 12;
  for (const id of WAND_IDS) state.wands[id][1] = 3;
  state.keys = { rats: 2, sewer: 1 };
  state.wandChests = [1, 0, 2];
  state.bossChests = [{ from: "rats:captain", kind: 0, tier: 1 }];
  state.heroes[0].charges.attack = 12;
  for (let kind = 0; kind < PIECES.length; kind += 5) state.bag[kind][kind % 7] = 4;
  for (const hero of state.heroes) for (const place of ["weapon", "helmet", "legs", "ring"] as const) hero.gear[slotAt(hero.cls, place)!] = { kind: piece(hero.cls, place, 1), tier: 3 };
  state.work.queue = Array.from({ length: 10 }, (_, i) => ({ grade: i + 1, count: 2 }));
  const screens: [string, string][] = [["hunt", huntFrame(toView(state)) + huntControls(toView(state)) + huntDock(toView(state))]];
  const draw = (name: string, tab: (typeof PLACES)["gate"]["tab"]): void => {
    const { fake, root } = newRoot();
    tab.render(root, storeOf(state));
    screens.push([name, fake.shown]);
  };
  for (const [name, { tab }] of Object.entries(PLACES)) draw(name, tab);
  for (const cls of CLASS_IDS) {
    showCustomer(cls);
    draw(`shop ${cls}`, shopTab);
    for (const id of WAND_IDS.filter((one) => CLASSES[cls].skills.includes(one))) assert.match(screens.at(-1)![1], new RegExp(`data-key="buy-${id}-2"`));
  }
  for (const cls of CLASS_IDS) {
    await bagTab.handle("card", { cls }, storeOf(state));
    for (const page of ["abilities", "masteries", "stats"]) {
      await bagTab.handle("page", { page }, storeOf(state));
      draw(`bag ${cls} ${page}`, bagTab);
    }
  }
  resetBag();
  for (const shelf of ["elixirs", "items"]) {
    await bagTab.handle("shelf", { tab: shelf }, storeOf(state));
    draw(`bag ${shelf}`, bagTab);
  }
  for (const [name, html] of screens) {
    assert.doesNotMatch(html, /undefined|NaN|\[object|>null|Infinity/, name);
    const keys = [...html.matchAll(/data-key="([^"]+)"/g)].map(([, key]) => key);
    assert.deepEqual(keys.filter((key, i) => keys.indexOf(key) !== i), [], name);
  }
  resetBag();
});

test("when the used button goes away, the focus stays in the same part", () => {
  const { fake, root } = newRoot();
  paint(root, '<button data-key="cancel-0">Cancelar</button><button data-key="other">Outro</button>');
  fake.querySelector('[data-key="cancel-0"]')!.focus();
  paint(root, '<button data-key="off" disabled>Fazer</button><button data-key="other">Outro</button>');
  assert.equal((page.activeElement as FakeElement).dataset.key, "other");
});

test("the dungeon screen only opens the small menu figures, and all of them exist", () => {
  const state = newGame("warrior", 0, 1);
  const files = new Set<string>();
  for (const { id } of HUNTS) {
    const { fake, root } = newRoot();
    void PLACES.gate.tab.handle("view", { id }, storeOf(state));
    PLACES.gate.tab.render(root, storeOf(state));
    for (const [, file] of fake.shown.matchAll(/novo\/(luta\/[^)]+)\)/g)) files.add(file);
  }
  assert.ok(files.size > 36);
  for (const file of files) {
    assert.match(file, /^luta\/menu\//, "a folha inteira da luta trava a tela");
    assert.ok(existsSync(`public/assets/novo/${file}`), file);
  }
});

test("the team comes first among the hero cards", () => {
  resetBag();
  const state = newGame("warrior", 0, 1);
  state.heroes.push(newGame("druid", 0, 1).heroes[0]);
  state.team = ["warrior", "druid"];
  const { fake, root } = newRoot();
  bagTab.render(root, storeOf(state));
  const orderOf = (cls: ClassId): string => fake.querySelector(`[data-part="card-${cls}"]`)!.style.order;
  assert.deepEqual([orderOf("warrior"), orderOf("druid"), orderOf("priest")], ["0", "1", "2"]);
});

test("the inventory has pieces and supply tabs, no heroes, and keeps its own filter", () => {
  resetBag();
  const state = newGame("warrior", 0, 1);
  state.bag[piece("mage", "weapon")][1] = 1;
  showHero("warrior"); // filtra só a tela Heróis
  const { fake, root } = newRoot();
  inventoryTab.render(root, storeOf(state));
  assert.match(fake.shown, /Inventário/);
  assert.match(fake.shown, /data-do="pick"/);
  assert.match(fake.shown, /data-tab="materials"/);
  assert.doesNotMatch(fake.shown, /stock-grid/);
  assert.doesNotMatch(fake.shown, /data-do="card"/);
});

test("opening the materials tab swaps the pieces and their filters for the list, and each screen keeps its own tab", async () => {
  resetBag();
  const state = newGame("warrior", 0, 1);
  state.bag[piece("warrior", "weapon")][1] = 1;
  state.materials.metal2 = 18;
  const { fake, root } = newRoot();
  inventoryTab.render(root, storeOf(state));

  await inventoryTab.handle("shelf", { tab: "materials" }, storeOf(state));
  inventoryTab.render(root, storeOf(state));

  assert.match(fake.shown, /class="grid fill stock-grid"/);
  assert.doesNotMatch(fake.shown, /data-do="pick"|data-key="filter-cls"/);

  const heroes = newRoot();
  bagTab.render(heroes.root, storeOf(state));
  assert.match(heroes.fake.shown, /data-do="pick"/);
  resetBag();
});

test("a material is shown in the side panel, and only its button leaves the screen", async () => {
  resetBag();
  const state = newGame("warrior", 0, 1);
  state.materials.metal2 = 18;
  const store = storeOf(state);
  const { fake, root } = newRoot();
  await bagTab.handle("shelf", { tab: "materials" }, store);
  bagTab.render(root, store);
  assert.match(fake.shown, /Material escolhido/);
  assert.doesNotMatch(fake.shown, /data-goes|go-supply/);

  await bagTab.handle("use-material", { id: "metal2", material: "metal2", key: "use-metal2" }, store);
  bagTab.render(root, store);
  assert.match(fake.shown, /Onde cai/);
  assert.match(fake.shown, /O que você cria com ele/);
  assert.doesNotMatch(fake.shown, /Você tem/);
  assert.match(fake.shown, /data-do="go-supply" data-main>Ir para a Forja</);

  await bagTab.handle("shelf", { tab: "items" }, store);
  bagTab.render(root, store);
  assert.doesNotMatch(fake.shown, /go-supply/);
  resetBag();
});

test("an elixir shows where it serves and a potion shows its effect", async () => {
  resetBag();
  const state = newGame("warrior", 0, 1);
  state.elixirs[2] = 20;
  state.potions.attack_fogo_0 = 3;
  const store = storeOf(state);
  const { fake, root } = newRoot();
  await bagTab.handle("shelf", { tab: "elixirs" }, store);
  await bagTab.handle("use-elixir", { grade: "2", elixir: "2", key: "use-elixir-2" }, store);
  bagTab.render(root, store);
  assert.match(fake.shown, /Onde serve/);
  assert.match(fake.shown, /Um lote faz 10 doses/);

  await bagTab.handle("use-potion", { potion: "attack_fogo_0", key: "use-potion-attack_fogo_0" }, store);
  bagTab.render(root, store);
  assert.match(fake.shown, /de dano de Fogo/);
  assert.match(fake.shown, /Quem do time aproveita/);
  assert.doesNotMatch(fake.shown, /Você tem/);
  resetBag();
});

test("asking for the pieces of an empty slot goes back to the items tab", async () => {
  resetBag();
  const state = newGame("warrior", 0, 1);
  const { fake, root } = newRoot();
  bagTab.render(root, storeOf(state));
  await bagTab.handle("shelf", { tab: "materials" }, storeOf(state));

  await bagTab.handle("see", { cls: "warrior", place: "weapon" }, storeOf(state));
  bagTab.render(root, storeOf(state));

  assert.doesNotMatch(fake.shown, /stock-grid/);
  assert.match(fake.shown, /data-key="filter-cls"/);
  resetBag();
});

test("with the team in the village the hunt shows the dungeon entrance instead of the loose buttons", () => {
  const state = newGame("warrior", 0, 1);
  state.activity = "idle";
  const view = toView(state);
  assert.equal(huntControls(view), "");
  assert.match(gateScene(view), /Porão[\s\S]*Andar 1 de 10[\s\S]*data-do="return"[\s\S]*data-do="change"[\s\S]*data-do="train"/);
  assert.match(gateScene(view), /luta\/menu\/rat\.webp/);
});

test("an empty inventory draws the depot, on the pieces tab and on the materials tab", async () => {
  const { fake, root } = newRoot();
  const state = newGame("warrior", 0, 1);
  inventoryTab.render(root, storeOf(state));
  assert.match(fake.shown, /O depósito está vazio[\s\S]*data-screen="forge"/);
  await inventoryTab.handle("shelf", { tab: "materials" }, storeOf(state));
  inventoryTab.render(root, storeOf(state));
  if (/data-tab="materials"/.test(fake.shown)) assert.match(fake.shown, /Nenhum material ainda[\s\S]*data-screen="battle"/);
  state.bag[0][0] = 1;
  await inventoryTab.handle("shelf", { tab: "items" }, storeOf(state));
  inventoryTab.render(root, storeOf(state));
  assert.doesNotMatch(fake.shown, /O depósito está vazio/);
});

test("the dungeon list uses the small scenery, the open one keeps the full card, and every picture exists", () => {
  const { fake, root } = newRoot();
  PLACES.gate.tab.render(root, storeOf(newGame("warrior", 0, 1)));
  const files = [...fake.shown.matchAll(/novo\/(fase\/[^)]+)\)/g)].map(([, file]) => file);
  assert.equal(files.filter((file) => file.endsWith("-mini.webp")).length, HUNTS.length);
  assert.equal(new Set(files.filter((file) => file.endsWith("-cartao.webp"))).size, 1);
  for (const file of files) assert.ok(existsSync(`public/assets/novo/${file}`), file);
});

test("the refine lists the stored pieces of the class, above the hero's level too, and follows the piece", async () => {
  const { fake, root } = newRoot();
  const state = newGame("warrior", 0, 1);
  state.ruler = { look: "king", name: "Teste" };
  const high = piece("warrior", "weapon", 3);
  state.bag[high][1] = 2;
  state.bag[piece("mage", "weapon")][1] = 1;
  Object.assign(state, { gold: 1e6, essence: 1e6 });
  const sent: any[] = [];
  const store = { view: viewOf(state), act: async (path: string, body: object) => { sent.push([path, body]); return { success: true, plus: 1 }; } } as unknown as Store;
  openRefineWith({ kind: high, tier: 1 });
  forgeTab.render(root, store);
  assert.match(fake.shown, new RegExp(`data-item="${high}:1" aria-pressed="true"`));
  assert.equal(fake.shown.match(/data-do="spare"/g)!.length, 1, "só as da vocação");
  for (const tag of ["Guardadas: 2", "Exige nível 40", "Refinada não entra na fusão"]) assert.ok(fake.shown.includes(tag), tag);
  await forgeTab.handle("refine", {}, store);
  assert.deepEqual(sent, [["/refine", { kind: high, tier: 1, plus: 0 }]]);
  state.bag[high][1] = 1;
  state.refined = [{ kind: high, tier: 1, plus: 1 }];
  forgeTab.render(root, storeOf(state));
  assert.match(fake.shown, new RegExp(`data-item="${high}:1:1" aria-pressed="true"`));
  state.refined = [];
  forgeTab.render(root, storeOf(state));
  assert.match(fake.shown, /Guerreiro não usa nada aqui|Em uso: Guerreiro/, "vendida a peça, volta à que está em uso");
  openRefine("warrior", "weapon");
});

test("the inventory sends a stored piece to the refine or to the fusion", async () => {
  const { fake, root } = newRoot();
  const state = newGame("warrior", 0, 1);
  const kind = piece("warrior", "weapon");
  state.bag[kind][2] = 3;
  state.refined = [{ kind, tier: 2, plus: 7 }];
  const pick = async (plus: string) => {
    await inventoryTab.handle("pick", { kind: String(kind), tier: "2", plus }, storeOf(state));
    inventoryTab.render(root, storeOf(state));
    return [/data-do="refine"/.test(fake.shown), /data-do="forge"/.test(fake.shown)];
  };
  assert.deepEqual(await pick("0"), [true, true]);
  assert.deepEqual(await pick("7"), [false, false], "no máximo não refina, e refinada não funde");
  resetBag();
});

test("the shop buys pieces and materials for the price on the button", async () => {
  const { fake, root } = newRoot();
  const state = newGame("warrior", 0, 1);
  const kind = piece("warrior", "weapon", 6);
  state.bag[kind][0] = 4;
  state.materials.horn = 30;
  const sent: any[] = [];
  const store = { view: viewOf(state), act: async (path: string, body: object) => { sent.push([path, body]); return 1; } } as unknown as Store;
  const act = async (action: string, data: DOMStringMap = {}) => { await shopTab.handle(action, data, store); shopTab.render(root, store); };
  resetShop();
  await act("mode", { sell: "1" });
  assert.equal(shopTab.layout, "inventory");
  assert.match(fake.shown, /Clique no que quer vender/);
  await act("pick", { kind: String(kind), tier: "0" });
  assert.match(fake.shown, /Vender por 12 de ouro/);
  await act("all");
  assert.match(fake.shown, /Tudo \(4\)<\/small><b>48<.*Vender por 48 de ouro/s);
  await act("sell");
  await act("shelf", { tab: "materials" });
  assert.match(fake.shown, /Clique no que quer vender/, "a escolha não passa de uma aba para outra");
  await act("use-material", { id: "horn" });
  await act("more");
  assert.match(fake.shown, /Vender por 10 de ouro/);
  await act("sell");
  assert.deepEqual(sent, [["/sell", { kind, plus: 0, count: 4, tier: 0 }], ["/sell-material", { id: "horn", count: 2 }]]);
  await act("mode", {});
  assert.equal(shopTab.layout, "shop");
});

test("with a wand in use only it is marked, and the other choices are off until it ends", () => {
  const state = newGame("warrior", 0, 1);
  state.activity = "training";
  const button = (key: string): string => {
    const { fake, root } = newRoot();
    trainingTab.render(root, storeOf(state));
    return fake.shown.match(new RegExp(`<button[^>]*data-key="${key}"[^>]*>`))?.[0] ?? "";
  };
  assert.match(button("all-warrior"), /aria-pressed="true"/);
  assert.equal(button("next-warrior"), "");
  state.wands.attack = [1, 0, 0];
  state.wands.resistance = [1, 0, 0];
  state.heroes[0].wand = "resistance";
  for (const key of ["all-warrior", "focus-attack", "focus-defense", "focus-resistance", "wand-attack", "wand-defense"]) assert.match(button(key), /aria-pressed="false"[^>]* disabled/, key);
  assert.match(button("wand-resistance"), /aria-pressed="true"(?![^>]* disabled)/);
  assert.match(button("next-warrior"), /data-on="true"/);
  const { fake, root } = newRoot();
  trainingTab.render(root, storeOf(state));
  assert.equal(fake.shown.match(/ · parada/g)?.length, 2, "das três do Guerreiro, só a da varinha sobe");
  state.heroes[0].wand = "attack";
  for (const key of ["wand-attack", "wand-defense"]) assert.match(button(key), /data-skill="attack"[^>]*aria-pressed="true"|aria-pressed="true"[^>]*data-skill="attack"/, `${key}: a espada sobe as duas`);
});

test("the analyzer adds the sale value of the loot to the gold of the hunt", () => {
  const state = newGame("warrior", 0, 1);
  const items = emptyItems();
  items[0][1] = 2;
  state.tally = { seconds: 1800, kills: 10, gold: 500, xp: 0, damage: {}, items, materials: { horn: 10 }, keys: 0 };
  const html = analyzer(toView(state));
  for (const [label, value] of [["Abates", "10 <small>20/h</small>"], ["Ouro", "500 <small>1.000/h</small>"], ["Loot", "56 <small>112/h</small>"], ["Total", "556 <small>1.112/h</small>"]]) assert.ok(html.includes(`<dt>${label}</dt><dd>${value}</dd>`), label);
  assert.match(html, /Pó de chifre<\/span><b>10<\/b><span class="worth"[^>]*>.*?50<\/span>/);
});
