import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { bagTab } from "../../client/src/novo/bag.js";
import { paint, paintParts } from "../../client/src/novo/dom.js";
import { forgeTab, openForgeWith } from "../../client/src/novo/forge.js";
import { gateTab, resetGate } from "../../client/src/novo/gate.js";
import { forgetHeroes, heroesTab, lookAt } from "../../client/src/novo/heroes.js";
import { orderHunt, typeFloor } from "../../client/src/novo/hunts.js";
import { huntControls, huntDock, huntFrame, wingNotes } from "../../client/src/novo/hunting.js";
import { showCustomer, shopTab } from "../../client/src/novo/shop.js";
import { trainingTab } from "../../client/src/novo/training.js";
import { PLACES } from "../../client/src/novo/places.js";
import type { Store } from "../../client/src/novo/store.js";
import { ABILITIES } from "../../shared/abilities.js";
import { PASSIVES } from "../../shared/passives.js";
import { mob } from "../../shared/balance.js";
import { CLASS_IDS, CLASSES, kindOf, PIECES, slotAt, TIERS, WAND_IDS, type ClassId, type Place } from "../../shared/catalog.js";
import { newGame, type GameState } from "../../shared/state.js";
import { toView } from "../../shared/view.js";

/** O mínimo de página que paint() usa: cada troca de conteúdo cria campos, partes e listas novas, como no navegador. */
class FakeElement {
  scrollTop = 0;
  scrollLeft = 0;
  value = "";
  disabled = false;
  private html = "";
  private children: FakeElement[] = [];
  constructor(readonly tagName = "DIV", readonly dataset: Record<string, string> = {}) {}
  get innerHTML(): string { return this.html; }
  set innerHTML(next: string) {
    this.html = next;
    this.children = [...next.matchAll(/<(\w+)([^>]*\bdata-(?:key|part|scroll)="[^>]*)>/g)].map(([, tag, attributes]) => {
      const child = new FakeElement(tag.toUpperCase(), Object.fromEntries([...attributes.matchAll(/data-([a-z]+)="([^"]*)"/g)].map(([, name, value]) => [name, value])));
      child.disabled = /\sdisabled\b/.test(attributes);
      child.value = /\bvalue="([^"]*)"/.exec(attributes)?.[1] ?? "";
      return child;
    });
  }
  /** Tudo o que a tela mostra, com as partes por dentro. */
  get shown(): string { return this.html + this.children.map((child) => child.shown).join(""); }
  querySelectorAll(selector: string): FakeElement[] {
    if (selector === "button:not(:disabled)") return this.children.flatMap((child) => [...(child.tagName === "BUTTON" && !child.disabled ? [child] : []), ...child.querySelectorAll(selector)]);
    const [, name, value] = /^\[data-([a-z]+)(?:="(.*)")?\]$/.exec(selector)!;
    return this.children.flatMap((child) => [...(name in child.dataset && (value === undefined || child.dataset[name] === value) ? [child] : []), ...child.querySelectorAll(selector)]);
  }
  querySelector(selector: string): FakeElement | null { return this.querySelectorAll(selector)[0] ?? null; }
  contains(other: unknown): boolean { return this.children.some((child) => child === other || child.contains(other)); }
  closest(): null { return null; }
  focus(): void { page.activeElement = this; }
}
const page: { activeElement: unknown; getElementById(): object } = { activeElement: null, getElementById: () => ({}) };
Object.assign(globalThis, { document: page });
// Os avisos somem depois de alguns segundos; aqui o teste não espera por eles.
globalThis.setTimeout = (() => 0) as unknown as typeof setTimeout;
afterEach(() => { page.activeElement = null; });

const newRoot = (): { fake: FakeElement; root: HTMLElement } => {
  const fake = new FakeElement();
  return { fake, root: fake as unknown as HTMLElement };
};
const storeOf = (state: GameState): Store => ({ view: toView(state) }) as Store;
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
    lookAt(cls);
    heroesTab.render(root, storeOf(state));
    return fake.querySelector('[data-part="left"]')!.innerHTML + fake.querySelector('[data-part="right"]')!.innerHTML;
  };
  const placesIn = (html: string): string[] => [...html.matchAll(/data-place="(\w+)"/g)].map(([, place]) => place);
  assert.deepEqual(placesIn(screenOf("warrior")), ["helmet", "armor", "legs", "boots", "weapon", "off", "ring", "charm"]);
  assert.match(screenOf("warrior"), />Escudo</);
  assert.match(screenOf("mage"), />Orbe</);
  const archer = screenOf("archer");
  assert.deepEqual(placesIn(archer), ["helmet", "armor", "legs", "boots", "weapon", "ring", "charm"]);
  assert.match(archer, /<div class="slot two"[\s\S]*>2 mãos</);
  forgetHeroes();
});

test("with a single hero the other six say when they arrive, and the team cannot be emptied", () => {
  const { fake, root } = newRoot();
  heroesTab.render(root, storeOf(newGame("warrior", 0, 1)));
  assert.equal(fake.shown.match(/Chega no nível 8</g)!.length, 6);
  assert.match(fake.shown, /data-do="team"[^>]*disabled/);
  assert.match(fake.shown, /O time precisa de 1 herói/);
});

test("each hero shows four abilities, says which two it takes, and asks the server to change them", async () => {
  const state = newGame("mage", 0, 1);
  const { fake, root } = newRoot();
  heroesTab.render(root, storeOf(state));
  const shown = fake.querySelector('[data-part="abilities"]')!.innerHTML;
  for (const { cls, name } of Object.values(ABILITIES)) assert.equal(shown.includes(`<b>${name}</b>`), cls === "mage", name);
  for (const { name } of Object.values(PASSIVES)) assert.equal(shown.includes(`<b>${name}</b>`), name === PASSIVES.mage.name, name);
  assert.equal(shown.match(/<li class="on">/g)!.length, 2);
  assert.equal(shown.match(/data-do="ability"/g)!.length, 8);
  assert.equal(shown.match(/aria-pressed="true"/g)!.length, 2);
  assert.doesNotMatch(fake.shown, /data-do="focus"/, "o treino fica na tela dele");
  const asked: unknown[] = [];
  const store = { view: toView(state), act: async (path: string, body: object) => { asked.push([path, body]); } } as unknown as Store;
  await heroesTab.handle("ability", { cls: "mage", ability: "meteor", slot: "0" }, store);
  assert.deepEqual(asked, [], "ela já está nesse lugar");
  await heroesTab.handle("ability", { cls: "mage", ability: "chain", slot: "1" }, store);
  assert.deepEqual(asked, [["/ability", { cls: "mage", slot: 1, ability: "chain" }]]);
});

test("the training screen shows what every hero trains", () => {
  const state = newGame("warrior", 0, 1);
  state.heroes.push(newGame("druid", 0, 1).heroes[0]);
  const { fake, root } = newRoot();
  trainingTab.render(root, storeOf(state));
  for (const name of ["Ataque", "Defesa", "Defesa Elemental", "Gelo", "Terra"]) assert.match(fake.shown, new RegExp(`<b>${name} 10</b>`));
  assert.match(fake.shown, /data-do="focus"/);
  assert.match(fake.shown, /data-do="train"/);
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
  assert.match(fake.shown, /Escolha uma peça/);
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
  assert.match(fake.shown, /Dano<\/span><b>×[\d,]+ <small>\([\d,]+% do dano\)<\/small> <em class="up">▲ /);
  state.heroes[0].level = 40;
  bagTab.render(root, storeOf(state));
  assert.match(fake.shown, /data-do="equip"/);
});

// ---------- caçada ----------
test("a locked group that fell shows where it returns to", () => {
  const state = newGame("warrior", 0, 1);
  state.record = 20;
  Object.assign(state.hunt, { floor: 11, home: 12, locked: true, wins: 3, need: 10, falls: 1 });
  assert.match(huntControls(toView(state)), /title="Travado no andar 12"/);
  assert.match(huntFrame(toView(state)), /3 de 10 chefes para subir\. Caiu 1 de 3 vezes seguidas\. Recorde: andar 20/);
});

test("the dock has three places: the team and the free ones", () => {
  const html = huntDock(toView(newGame("warrior", 0, 1)));
  assert.equal(html.match(/data-hero=/g)!.length, 1);
  assert.equal(html.match(/Espaço livre/g)!.length, 2);
  assert.equal(html.match(/<li class="on"/g)!.length, 2);
  assert.equal(html.match(/<li class="off"/g)!.length, 2);
  assert.doesNotMatch(html, /data-do="ability"/, "na masmorra não se troca habilidade");
  assert.match(wingNotes(toView(newGame("warrior", 0, 1))), /Agora:.*Guerreiro protege|Agora:.*sem /);
});

test("a refused floor stays typed, so the button still asks for what the field shows", async () => {
  const sent: any[] = [];
  const store = { view: toView(newGame("warrior", 0, 1)), act: async (_path: string, body: object) => { sent.push(body); throw new Error("Escolha um andar de 1 a 1."); } } as unknown as Store;
  typeFloor("9");
  await orderHunt("go", {}, store);
  assert.match(huntControls(store.view!), /data-key="floor"[^>]*value="9"/);
  await orderHunt("go", {}, store);
  assert.deepEqual(sent.map((s) => s.floor), [9, 9]);
  typeFloor("");
});

// ---------- masmorras ----------
test("a dungeon above the hero's level shows its monsters but cannot be entered", async () => {
  const state = newGame("warrior", 0, 1);
  await gateTab.handle("view", { id: "eternalPeak" }, storeOf(state));
  const closed = sheetOf(state);
  assert.match(closed, /Exige um herói no nível <b>80<\/b>/);
  assert.match(closed, /data-label="Vida">[\d.]+</);
  assert.match(closed, /data-label="Defesa">40%/);
  assert.match(closed, /fechada, exige nível 80/);
  assert.doesNotMatch(closed, /data-do="enter"/);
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

test("typing a floor shows the monsters of that floor", () => {
  const state = newGame("warrior", 0, 1);
  state.record = 10;
  typeFloor("2");
  const html = sheetOf(state);
  assert.match(html, /Andar 2: \d ondas e o chefe/);
  assert.match(html, new RegExp(`data-label="Vida">${Math.floor(mob(2, 0.1).hp)}<`));
  assert.match(html, /data-do="enter"/);
  typeFloor("");
});

test("each wing says who protects against it and whether that hero is in the team", () => {
  const html = sheetOf(newGame("warrior", 0, 1));
  assert.match(html, /Guerreiro<small class="up">No time: recebe ×0,7/);
  assert.match(html, /Mago das Trevas<small class="down">Não recrutado: recebe ×1,5/);
  assert.match(html, /data-label="Imune a">.*Trevas/);
  assert.match(html, /data-label="Resiste a">.*Físico/);
  assert.doesNotMatch(html, /Não causa dano aqui/);
});

test("a wing names the heroes whose only element it is immune to", async () => {
  const state = newGame("priest", 0, 1);
  await gateTab.handle("view", { id: "crypt" }, storeOf(state));
  assert.match(sheetOf(state), /Não causa dano aqui: Sacerdote</);
  resetGate();
});

test("without elixir an XP dungeon warns, on the sheet and during the hunt", async () => {
  const state = newGame("warrior", 0, 1);
  await gateTab.handle("view", { id: "bugs" }, storeOf(state));
  assert.match(sheetOf(state), /Sem elixir para o andar 1: metade do dano\. Faça o grau 1/);
  state.elixirs[1] = 40;
  assert.match(sheetOf(state), /Elixir de grau 1: <b>40<\/b> doses, cerca de/);
  state.hunt.id = "bugs";
  assert.match(huntFrame(toView(state)), /metade do dano/);
  state.hunt.shielded = true;
  assert.doesNotMatch(huntFrame(toView(state)), /metade do dano/);
  resetGate();
});

// ---------- forja ----------
test("the forge says what is missing and sends the chosen piece", async () => {
  const { fake, root } = newRoot();
  const state = newGame("warrior", 0, 1);
  state.ruler = { look: "king", name: "Teste" };
  const kind = piece("warrior", "helmet");
  await forgeTab.handle("kind", { kind: String(kind) }, storeOf(state));
  forgeTab.render(root, storeOf(state));
  assert.match(fake.shown, /class="missing">Falta /);
  assert.match(fake.shown, /data-do="make" disabled/);
  Object.assign(state, { gold: 1e6, materials: Object.fromEntries(Object.keys(state.materials).map((id) => [id, 1000])) });
  forgeTab.render(root, storeOf(state));
  assert.doesNotMatch(fake.shown, /data-do="make" disabled/);
  const sent: any[] = [];
  const store = { view: toView(state), act: async (path: string, body: object) => { sent.push([path, body]); return null; } } as unknown as Store;
  await forgeTab.handle("make", {}, store);
  assert.deepEqual(sent, [["/forge", { kind, tier: 0, count: 1 }]]);
  openForgeWith(1, 5);
  forgeTab.render(root, storeOf(state));
  assert.match(fake.shown, new RegExp(`Escamas</span><b>1\\.000 / ${TIERS[5].fuseScales}<`));
});

test("the forge offers the seven levels and blocks those no hero can use", async () => {
  const { fake, root } = newRoot();
  const state = newGame("warrior", 0, 1);
  state.ruler = { look: "king", name: "Teste" };
  Object.assign(state, { gold: 1e6, materials: { ...state.materials, hide: 1000 } });
  await forgeTab.handle("mode", { mode: "make" }, storeOf(state));
  await forgeTab.handle("tier", { tier: "0" }, storeOf(state));
  await forgeTab.handle("kind", { kind: String(piece("warrior", "weapon", 6)) }, storeOf(state));
  forgeTab.render(root, storeOf(state));
  assert.equal(fake.shown.match(/data-key="level-/g)!.length, 7);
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
  for (let kind = 0; kind < PIECES.length; kind += 5) state.bag[kind][kind % 7] = 4;
  for (const hero of state.heroes) for (const place of ["weapon", "helmet", "legs", "ring"] as const) hero.gear[slotAt(hero.cls, place)!] = { kind: piece(hero.cls, place, 1), tier: 3 };
  state.work.queues.forge = Array.from({ length: 10 }, (_, i) => ({ kind: i * 9, tier: 1 as const, count: 2 }));
  state.work.queues.alchemy = [{ grade: 1, count: 2 }];
  const screens: [string, string][] = [["hunt", huntFrame(toView(state)) + huntControls(toView(state)) + huntDock(toView(state)) + wingNotes(toView(state))]];
  const draw = (name: string, tab: (typeof PLACES)["gate"]["tab"]): void => {
    const { fake, root } = newRoot();
    tab.render(root, storeOf(state));
    screens.push([name, fake.shown]);
  };
  for (const cls of CLASS_IDS) {
    lookAt(cls);
    draw(`heroes ${cls}`, heroesTab);
  }
  for (const [name, { tab }] of Object.entries(PLACES)) draw(name, tab);
  for (const cls of CLASS_IDS) {
    showCustomer(cls);
    draw(`shop ${cls}`, shopTab);
    for (const id of WAND_IDS.filter((one) => CLASSES[cls].skills.includes(one))) assert.match(screens.at(-1)![1], new RegExp(`data-key="buy-${id}-2"`));
  }
  for (const shelf of ["elixirs", "wands"]) {
    await bagTab.handle("shelf", { shelf }, storeOf(state));
    draw(`bag ${shelf}`, bagTab);
  }
  for (const [name, html] of screens) {
    assert.doesNotMatch(html, /undefined|NaN|\[object|>null|Infinity/, name);
    const keys = [...html.matchAll(/data-key="([^"]+)"/g)].map(([, key]) => key);
    assert.deepEqual(keys.filter((key, i) => keys.indexOf(key) !== i), [], name);
  }
  forgetHeroes();
});

test("when the used button goes away, the focus stays in the same part", () => {
  const { fake, root } = newRoot();
  paint(root, '<button data-key="cancel-0">Cancelar</button><button data-key="other">Outro</button>');
  fake.querySelector('[data-key="cancel-0"]')!.focus();
  paint(root, '<button data-key="off" disabled>Fazer</button><button data-key="other">Outro</button>');
  assert.equal((page.activeElement as FakeElement).dataset.key, "other");
});
