import assert from "node:assert/strict";
import { test } from "node:test";
import { cardFor } from "../../client/src/novo/item-card.js";
import { pieceStats } from "../../client/src/novo/piece-info.js";
import { ABILITIES } from "../../shared/abilities.js";
import { statSheet } from "../../client/src/novo/hero-stats.js";
import { CLASS_IDS, CLASSES, kindOf, PIECES, SKILLS, slotAt, TIERS, WAND_IDS } from "../../shared/catalog.js";
import { newGame } from "../../shared/state.js";
import { STATS, statsOf, type StatId } from "../../shared/stats.js";
import { toView } from "../../shared/view.js";

const view = () => toView(newGame("warrior", 0, 1));
const sword = kindOf(slotAt("warrior", "weapon")!, 1);

test("a stored piece card shows its stats compared with what the hero wears", () => {
  const card = cardFor(view(), { item: `${sword}:1` })!;

  assert.match(card, new RegExp(PIECES[sword].name));
  assert.match(card, /Dano base/);
  assert.match(card, /Guardadas: 0/);
  assert.match(card, /Comparado com/);
  assert.doesNotMatch(card, /class="mut"/);
});

test("only the hunt's card equips a stored piece, and it says why when the hero cannot wear it", () => {
  const game = view();
  const high = kindOf(slotAt("warrior", "weapon")!, 3), item = { item: `${sword}:1` };
  const equips = (data: DOMStringMap) => cardFor(game, data, true)!;
  game.heroes[0].level = PIECES[sword].level;

  assert.doesNotMatch(equips(item), /data-do="equip"/, "nenhuma guardada");
  game.bag[sword][1] = 1;
  game.bag[high][1] = 1;

  assert.match(equips(item), /data-do="equip"[^>]*data-kind="\d+" data-tier="1"/);
  assert.doesNotMatch(cardFor(game, item)!, /data-do="equip"/);
  assert.doesNotMatch(equips({ item: `${high}:1` }), /data-do="equip"/);
  assert.match(equips({ item: `${high}:1` }), /Exige nível/);
});

test("the worn piece card says who wears it and compares nothing", () => {
  const game = view();
  const worn = Object.values(game.heroes[0].gear).find((one) => one !== undefined)!;

  const card = cardFor(game, { item: `${worn.kind}:${worn.tier}` })!;

  assert.match(card, /Em uso/);
  assert.doesNotMatch(card, /class="(up|down|same)"/);
});

test("a material card shows where it drops and where the click leads, with no small gray text", () => {
  const game = view();
  game.materials.metal0 = 7;

  const card = cardFor(game, { material: "metal0", goes: "Abre a Forja" })!;

  assert.match(card, /Sucata de Cobre/);
  assert.match(card, /Onde cai/);
  assert.doesNotMatch(card, /Você tem|class="mut"|O que você cria/);
  assert.match(card, /Abre a Forja/);
});

test("an elixir card shows the floors it covers, without the recipe", () => {
  const game = view();
  game.elixirs[3] = 20;

  const card = cardFor(game, { elixir: "3" })!;

  assert.match(card, /Elixir de Proteção 3/);
  assert.match(card, /Onde serve/);
  assert.doesNotMatch(card, /Um lote faz/);
});

test("a training weapon card shows its charges and the mastery it trains", () => {
  const card = cardFor(view(), { wand: `${WAND_IDS[0]}:0` })!;

  assert.match(card, /Cargas<\/small><b>500</);
  assert.match(card, /Treina/);
});

test("an element that is not an item has no card", () => {
  assert.equal(cardFor(view(), { tip: "Ouro" }), null);
});

test("every piece names the masteries its own hero trains, and never the word attack", () => {
  for (const [kind, { cls, slot }] of PIECES.entries()) {
    const card = pieceStats({ kind, tier: 0 });
    assert.doesNotMatch(card, /ataque \+|Maestria de ataque/i);
    const shown = /<span>Maestrias?: ([^<]*)<\/span>/.exec(card)?.[1].split(" e ");
    if (!shown) continue;
    const own = CLASSES[cls].skills.map((id) => SKILLS[id].name);
    assert.ok(shown.every((name) => own.includes(name)), `${cls} ${slot}: ${shown}`);
  }
  const skull = PIECES.findIndex(({ name }) => name === "Crânio do Ocultista");
  assert.match(pieceStats({ kind: skull, tier: 4 }), /Maestrias?: [^<]*Escuridão/);
});

test("every attribute of every piece does something for the hero who wears it", () => {
  for (const [kind, { cls, name }] of PIECES.entries()) {
    const own = Object.values(ABILITIES).filter((ability) => ability.cls === cls);
    const useful: Partial<Record<StatId, boolean>> = {
      cast: own.some(({ cast }) => cast > 0),
      heal: own.some(({ healOne, healAll }) => healOne || healAll),
      drain: own.some(({ drain }) => drain),
    };
    for (const id of Object.keys(statsOf(kind, TIERS.length - 1)) as StatId[]) assert.ok(useful[id] ?? true, `${name}: ${id}`);
  }
});

test("no attribute has the name of a mastery: points of a piece are not levels of training", () => {
  const masteries = Object.values(SKILLS).map(({ name }) => name);
  for (const { name } of Object.values(STATS)) assert.ok(!masteries.includes(name), name);
});

test("only the Priest's pieces speak of healing", () => {
  for (const [kind, { cls, name }] of PIECES.entries()) {
    if (cls !== "priest") assert.doesNotMatch(pieceStats({ kind, tier: 6 }), /cura/i, name);
  }
  assert.match(pieceStats({ kind: kindOf(slotAt("priest", "weapon")!, 1), tier: 0 }), /da cura/);
});

test("the attributes tab credits the Defense masteries only to who trains them", () => {
  for (const cls of CLASS_IDS) {
    const sheet = statSheet(newGame(cls, 0, 1).heroes.find((hero) => hero.cls === cls)!);
    assert.equal(/maestria/.test(sheet), cls === "warrior", cls);
  }
});
