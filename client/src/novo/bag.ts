// Telas Heróis e Inventário. As duas têm as peças guardadas, a peça escolhida e o estoque; só a Heróis tem os personagens.
import { CLASS_IDS, CLASSES, PIECES, PLACE_IDS, placeName, type ClassId, type Place, type Tier } from "../../../shared/catalog.js";
import type { GameView } from "../../../shared/view.js";
import { chosenPiece, clampCount, goldFor, meltLabel, meltYield, sellLabel, type Chosen } from "./bag-piece.js";
import { showShelf, stockBox } from "./bag-stock.js";
import { useAbility } from "./abilities.js";
import { CARDS, cardParts, openedHero, openHero, paintSheet, placeCards, showPage } from "./bag-heroes.js";
import { heroIn } from "./classes.js";
import { byId, paintParts } from "./dom.js";
import { openForgeWith } from "./forge.js";
import { whole } from "./format.js";
import { equipBest, equipPiece, takeOff } from "./gear.js";
import { goTo } from "./nav.js";
import { stacksOf, type PieceFilter } from "./pieces.js";
import { itemName, stackKey, stackSlot } from "./slots.js";
import type { Store } from "./store.js";
import { callHero, changeTeam, teamNote } from "./team.js";
import { bestButton, say, screenTitle, sendItem, toggle, type After, type Tab } from "./ui.js";

const EVERYTHING: PieceFilter = { cls: null, place: null };
type Where = "heroes" | "inventory";
/** Cada tela guarda o seu filtro: abrir um herói não esconde peças do Inventário. */
const filters: Record<Where, PieceFilter> = { heroes: EVERYTHING, inventory: EVERYTHING };
/** Tela desenhada por último: é nela que os cliques acontecem. */
let at: Where = "heroes";
let chosen: Chosen | null = null;
let count = 1;

/** Nome do lugar quando ele não é de uma vocação só. */
const PLACE_LABELS = Object.fromEntries(PLACE_IDS.map((place) => [place, place === "off" ? "Escudo/Orbe" : placeName("warrior", place)])) as Record<Place, string>;

const FILTERS = '<div class="row" role="group" aria-label="Filtros" data-part="filters"></div>';
const CHOSEN = '<section class="box chosen"><header><h2>Peça escolhida</h2></header><div class="in" data-part="chosen"></div></section>';
const FRAME = `<section class="box cast"><header>${screenTitle("Heróis")}<div class="row" data-part="cast-actions"></div></header>
    <div class="stage-area">${CARDS}<div class="sheet-area" data-part="sheet"></div></div><footer data-part="team-note"></footer></section>
  <section class="box stored"><header><h2>Peças guardadas</h2>${FILTERS}</header>
    <div class="in"><div class="fill" data-part="grid"></div><div class="stock" data-part="stock"></div></div></section>
  ${CHOSEN}`;
const INVENTORY_FRAME = `<section class="box stored"><header>${screenTitle("Inventário")}${FILTERS}</header><div class="in"><div class="fill" data-part="grid"></div></div></section>
  ${CHOSEN}
  <section class="box supplies"><header><h2>Materiais e poções</h2></header><div class="in"><div class="stock" data-part="stock"></div></div></section>`;

const castActions = (): string => `${openedHero() ? '<button class="btn sm" data-key="all-heroes" data-do="all-heroes">Ver todos</button>' : ""}${bestButton(true)}`;

/** Lista de escolha com cara de botão. Dourada quando filtra. */
const picker = (key: string, title: string, value: string | null, options: [string, string][]): string =>
  `<select class="btn sm ${value ? "go" : ""}" data-key="${key}" aria-label="Filtrar por ${title.toLowerCase()}"><option value="">${title}</option>${options.map(([id, label]) =>
    `<option value="${id}" ${id === value ? "selected" : ""}>${label}</option>`).join("")}</select>`;
const filterRow = (filter = filters[at]): string => toggle(!filter.cls && !filter.place, "Todas", "filter-none", "everything")
  + picker("filter-cls", "Vocação", filter.cls, CLASS_IDS.map((cls) => [cls, CLASSES[cls].name]))
  + picker("filter-place", "Espaço", filter.place, PLACE_IDS.map((place) => [place, PLACE_LABELS[place]]));

function storedGrid(view: GameView): string {
  const filter = filters[at];
  const stacks = stacksOf(view.bag, filter);
  if (!stacks.length) {
    return `<p class="mut">${filter.cls || filter.place ? "Nenhuma peça com esse filtro." : "Nenhuma peça guardada. Junte material nas masmorras e faça a primeira na Forja."}</p>`;
  }
  const isChosen = (kind: number, tier: Tier): boolean => chosen !== null && "kind" in chosen && chosen.kind === kind && chosen.tier === tier;
  return `<div class="grid" data-scroll="stored-${filter.cls}-${filter.place}">${stacks.map(({ kind, tier, owned }) => stackSlot(kind, tier, owned, isChosen(kind, tier), "pick")).join("")}</div>`;
}

/** Outra conta começa sem filtro e sem escolha. */
export function resetBag(): void {
  openHero(null);
  filters.heroes = filters.inventory = EVERYTHING;
  showShelf("materials");
  choose(null);
}

/** Abre a ficha de um personagem, ou volta aos cards. As peças guardadas passam a ser só as que ele usa. */
export function showHero(cls: ClassId | null): void {
  openHero(cls);
  filters.heroes = { cls, place: null };
  choose(null);
}

/** Abre a tela já com esta pilha escolhida e com quem usa a peça. */
export function openBagWith(kind: number, tier: Tier): void {
  showHero(PIECES[kind].cls);
  choose({ kind, tier });
}

/** A escolha e a quantidade não passam para outra peça. */
function choose(next: Chosen | null): void {
  chosen = next;
  count = 1;
}

const PICKED: After = { focus: ["[data-main]", '[data-key="forge"]', '[data-key="all"]'], reveal: ".chosen" };
const toGrid = (key = ""): After => ({ focus: [...(key ? [`[data-key="${key}"]`] : []), ".stored .grid .slot", '[data-key="filter-none"]'] });

/** Ações da pilha escolhida. */
async function handleStack(action: string, { kind, tier }: { kind: number; tier: Tier }, store: Store): Promise<void | After> {
  const owned = store.view!.bag[kind][tier];
  const amount = clampCount(count, owned);
  const what = `${whole(amount)}× ${itemName(kind, tier)}`;
  if (action === "all") count = owned;
  else if (action === "forge") openForgeWith(kind, tier);
  else if (action === "sell") {
    if (await sendItem(store, "/sell", tier, `Vender ${what} por ${goldFor(tier, amount)}?`, { kind, count: amount })) return finish(`Vendeu ${what}.`, stackKey("pick", kind, tier));
  } else if (action === "melt") {
    if (await sendItem(store, "/melt", tier, `Desmontar ${what} em ${meltYield(kind, tier, amount)}?`, { kind, count: amount })) return finish(`Desmontou ${what}.`, stackKey("pick", kind, tier));
  }
}
function finish(text: string, key: string): After {
  count = 1;
  say(text, "good");
  return toGrid(key);
}

/** Partes que as duas telas têm. A peça vendida ou o herói que sumiu deixam de estar escolhidos. */
function shelfParts(view: GameView): Record<string, string> {
  if (chosen && "kind" in chosen && !view.bag[chosen.kind][chosen.tier]) choose(null);
  if (chosen && "cls" in chosen && !heroIn(view, chosen.cls)) choose(null);
  return { filters: filterRow(), grid: storedGrid(view), stock: stockBox(view), chosen: chosenPiece(view, chosen, count) };
}

export const bagTab: Tab = {
  layout: "bag",
  render(root, store) {
    const view = store.view!;
    at = "heroes";
    const shelf = shelfParts(view);
    const cls = openedHero();
    // O CSS usa o personagem aberto para encolher os cards e levar a marca dourada até ele.
    if (cls) root.dataset.open = cls;
    else delete root.dataset.open;
    paintParts(root, FRAME, { "cast-actions": castActions(), "team-note": teamNote(view), ...cardParts(view), ...shelf });
    placeCards(root, view);
    paintSheet(root.querySelector<HTMLElement>('[data-part="sheet"]')!, view, chosen);
  },
  async handle(action, data, store) {
    const cls = data.cls as ClassId, place = data.place as Place;
    if (action === "card") {
      showHero(openedHero() === cls ? null : cls);
      return { reveal: ".sheet-area" };
    }
    if (action === "all-heroes") {
      const from = openedHero();
      showHero(null);
      return { focus: [`[data-key="card-${from}"]`] };
    }
    if (action === "page") return showPage(data.page!);
    if (action === "ability") return useAbility(store, data);
    if (action === "to-training") return goTo("training");
    if (action === "team") return changeTeam(store, cls);
    if (action === "unlock") return callHero(store, cls);
    if (action === "worn") {
      choose({ cls, place });
      return PICKED;
    }
    if (action === "pick") {
      choose({ kind: Number(data.kind), tier: Number(data.tier) as Tier });
      return PICKED;
    }
    if (action === "everything") filters[at] = EVERYTHING;
    else if (action === "see") {
      filters[at] = { cls, place };
      return { ...toGrid(), reveal: ".stored" };
    } else if (action === "shelf") showShelf(data.shelf!);
    else if (action === "best") await equipBest(store);
    else if (action === "equip") {
      if (!(await equipPiece(store, data))) return;
      return toGrid(stackKey("pick", Number(data.kind), Number(data.tier) as Tier));
    } else if (action === "takeoff") {
      if (await takeOff(store, data)) return toGrid();
    } else if (chosen && "kind" in chosen) return handleStack(action, chosen, store);
  },
  input(key, value, store) {
    if (key === "filter-cls") filters[at] = { ...filters[at], cls: (value || null) as ClassId | null };
    else if (key === "filter-place") filters[at] = { ...filters[at], place: (value || null) as Place | null };
    else if (key === "count" && chosen && "kind" in chosen) {
      count = Number(value);
      // Só os rótulos mudam: redesenhar tudo tiraria o cursor do lugar.
      const amount = clampCount(count, store.view!.bag[chosen.kind][chosen.tier]);
      byId("sell").textContent = sellLabel(chosen.tier, amount);
      byId("melt").textContent = meltLabel(chosen.kind, chosen.tier, amount);
      return false;
    }
    return true;
  },
};

/** Só as coisas: peças, materiais e poções. Peça em uso se vê na tela Heróis. */
export const inventoryTab: Tab = {
  ...bagTab,
  layout: "inventory",
  render(root, store) {
    at = "inventory";
    if (chosen && "cls" in chosen) choose(null);
    paintParts(root, INVENTORY_FRAME, shelfParts(store.view!));
  },
};
