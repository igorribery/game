// Telas Heróis e Inventário. As duas têm o inventário em abas e a peça escolhida; só a Heróis tem os personagens.
import { PIECES, PLACE_IDS, type ClassId, type Place, type Tier, type WandId } from "../../../shared/catalog.js";
import { canMelt, ownedOf } from "../../../shared/items.js";
import type { ClosedChest } from "../../../shared/chests.js";
import type { Worn } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { chosenPiece, clampCount, goldFor, meltLabel, meltYield, sellLabel, type Chosen } from "./bag-piece.js";
import { chestSheet, chestSlots, handleChest, sameChest } from "./boss-loot.js";
import { bagTabs, keySlots, OPEN_WAND, placeFor, stockList, wandSlots, type BagTabId, type Shelf } from "./bag-stock.js";
import { useSupply } from "./supply-use.js";
import { useAbility } from "./abilities.js";
import { CARDS, cardParts, openedHero, openHero, paintSheet, placeCards, showPage } from "./bag-heroes.js";
import { heroIn } from "./classes.js";
import { supplySheet } from "./supply-sheet.js";
import { byId, paintParts } from "./dom.js";
import { emptyScene } from "./empty-scene.js";
import { phaseOf } from "../../../shared/buildings.js";
import { HUNTS, type HuntId } from "../../../shared/dungeons.js";
import { MATERIALS, type MaterialId } from "../../../shared/materials.js";
import { openForgeWith, openRefine, openRefineWith } from "./forge.js";
import { whole } from "./format.js";
import { equipBest, equipPiece, takeOff } from "./gear.js";
import { goTo } from "./nav.js";
import { EVERYTHING, filterRow, PLACE_LABELS } from "./piece-filter.js";
import { stacksOf, type PieceFilter } from "./pieces.js";
import { itemName, stackKey, stackSlot } from "./slots.js";
import type { Store } from "./store.js";
import { changeTeam, teamNote } from "./team.js";
import { openWands, wandChestSheet, wandChestSlots } from "./wand-chest.js";
import { bestButton, say, screenTitle, sendItem, type After, type Tab, emptyState, button, materialIcon } from "./ui.js";

type Where = "heroes" | "inventory";
/** Cada tela guarda o seu filtro: abrir um herói não esconde peças do Inventário. */
const filters: Record<Where, PieceFilter> = { heroes: EVERYTHING, inventory: EVERYTHING };
/** E a sua aba do inventário. */
const openTabs: Record<Where, BagTabId> = { heroes: "items", inventory: "items" };
/** Tela desenhada por último: é nela que os cliques acontecem. */
let at: Where = "heroes";
let chosen: Chosen | null = null;
let count = 1;
/** Baú de boss escolhido. */
let chest: ClosedChest | null = null;
/** Baú de varinhas escolhido, pelo tamanho, e o que já foi marcado nele. */
let wandChest: number | null = null;
let wandPicks: WandId[] = [];
/** Material, elixir, poção, chave ou varinha escolhida: a ficha aparece no painel, com o botão que leva ao lugar. */
let supply: { action: string; data: DOMStringMap } | null = null;

const FILTERS = '<div class="row" role="group" aria-label="Filtros" data-part="filters"></div>';
const TABS = '<div class="rail" role="group" aria-label="Inventário" data-part="tabs"></div>';
const CONTENT = '<div class="in"><div class="fill" data-part="bag"></div></div>';
const CHOSEN = '<section class="box chosen"><header><h2 data-part="chosen-title"></h2></header><div class="in" data-part="chosen"></div></section>';
const FRAME = `<section class="box cast"><header>${screenTitle("Heróis")}<div class="row" data-part="cast-actions"></div></header>
    <div class="stage-area">${CARDS}<div class="sheet-area" data-part="sheet"></div></div><footer data-part="team-note"></footer></section>
  <section class="box stored"><header>${TABS}${FILTERS}</header>${CONTENT}</section>
  ${CHOSEN}`;
const INVENTORY_FRAME = `<section class="box stored"><header>${screenTitle("Inventário")}${TABS}${FILTERS}</header>${CONTENT}</section>
  ${CHOSEN}`;

const castActions = (): string => `${openedHero() ? button("Ver todos", "all-heroes", "all-heroes") : ""}${bestButton()}`;

function storedGrid(view: GameView): string {
  const filter = filters[at];
  const stacks = stacksOf(view.bag, filter, view.refined);
  // Baús, chaves e varinhas não são peças: os filtros os escondem.
  const picked = supply?.data.key ?? null;
  const others = filter.cls || filter.place ? "" : chestSlots(view, chest) + wandChestSlots(view, wandChest) + keySlots(view, picked) + wandSlots(view, picked);
  if (!stacks.length && !others) {
    return emptyState(filter.cls || filter.place ? "Nenhuma peça com esse filtro" : "Nenhuma peça guardada");
  }
  const isChosen = (kind: number, tier: Tier, plus = 0): boolean => chosen !== null && "kind" in chosen && chosen.kind === kind && chosen.tier === tier && (chosen.plus ?? 0) === plus;
  return `<div class="grid" data-scroll="stored-${filter.cls}-${filter.place}">${others}${stacks.map(({ kind, tier, owned, plus }) => stackSlot(kind, tier, owned, isChosen(kind, tier, plus), "pick", plus, at === "heroes")).join("")}</div>`;
}

/** Outra conta começa sem filtro e sem escolha. */
export function resetBag(): void {
  openHero(null);
  filters.heroes = filters.inventory = EVERYTHING;
  openTabs.heroes = openTabs.inventory = "items";
  choose(null);
}

/** Abre a ficha de um personagem, ou volta aos cards. As peças guardadas passam a ser só as que ele usa. */
export function showHero(cls: ClassId | null): void {
  openHero(cls);
  filters.heroes = { cls, place: null };
  openTabs.heroes = "items";
  choose(null);
}

/** Abre a tela já com esta pilha escolhida e com quem usa a peça. */
export function openBagWith(kind: number, tier: Tier, plus = 0): void {
  showHero(PIECES[kind].cls);
  choose({ kind, tier, plus });
}

/** Abre o Inventário já com este baú escolhido. */
export function openBagWithChest(picked: ClosedChest): void {
  filters.inventory = EVERYTHING;
  openTabs.inventory = "items";
  choose(null);
  chest = picked;
}

/** Abre o Inventário já com o baú de varinhas deste tamanho escolhido. */
export function openBagWithWands(size: number): void {
  filters.inventory = EVERYTHING;
  openTabs.inventory = "items";
  choose(null);
  wandChest = size;
}

/** A escolha e a quantidade não passam para outra peça. */
function choose(next: Chosen | null): void {
  chosen = next;
  supply = null;
  chest = null;
  wandChest = null;
  wandPicks = [];
  count = 1;
}

const PICKED: After = { focus: ["[data-main]", '[data-key="refine"]', '[data-key="all"]'], reveal: ".chosen" };
const toGrid = (key = ""): After => ({ focus: [...(key ? [`[data-key="${key}"]`] : []), ".stored .grid .slot", '[data-key="filter-none"]'] });

/** Ações da pilha escolhida. */
async function handleStack(action: string, { kind, tier, plus = 0 }: Worn, store: Store): Promise<void | After> {
  const owned = ownedOf(store.view!, { kind, tier, plus });
  const amount = clampCount(count, owned);
  const what = `${whole(amount)}× ${itemName(kind, tier, plus)}`;
  if (action === "all") count = owned;
  else if (action === "less" || action === "more") count = clampCount(amount + (action === "more" ? 1 : -1), owned);
  else if (action === "forge") openForgeWith(kind, tier);
  else if (action === "refine") openRefineWith({ kind, tier, plus });
  else if (action === "sell") {
    if (await sendItem(store, "/sell", tier, `Vender ${what} por ${goldFor(kind, tier, amount)}?`, { kind, count: amount, plus })) return finish(`Vendeu ${what}.`, stackKey("pick", kind, tier, plus));
  } else if (action === "melt") {
    if (await sendItem(store, "/melt", tier, `Desmontar ${what} em ${meltYield(store.view!, tier, amount)}?`, { kind, count: amount, plus })) return finish(`Desmontou ${what}.`, stackKey("pick", kind, tier, plus));
  }
}
function finish(text: string, key: string): After {
  count = 1;
  say(text, "good");
  return toGrid(key);
}

/** Para onde o botão da ficha leva. */
function destination({ action, data }: NonNullable<typeof supply>): string {
  if (action === "use-key") return "Ir para a masmorra";
  if (action === "use-wand") return "Ir para o Treino";
  const place = action === "use-material" ? placeFor(data.id as MaterialId).replace("Abre a ", "") : "Alquimia";
  return `Ir para a ${place}`;
}

/** Cargas que sobraram na varinha aberta, ou quantas fechadas há do tamanho. */
function wandStock({ wands, heroes }: GameView, wand: string): number {
  const [id, size] = wand.split(":") as [WandId, string];
  return size === OPEN_WAND ? heroes.reduce((sum, { charges }) => sum + (charges[id] ?? 0), 0) : wands[id][Number(size)];
}
const inStock = (view: GameView, { data }: NonNullable<typeof supply>): number =>
  (data.keyOf ? view.keys[data.keyOf as HuntId] : data.wand ? wandStock(view, data.wand) : data.material ? view.materials[data.material as MaterialId] : data.potion ? view.potions[data.potion as keyof GameView["potions"]] : view.elixirs[Number(data.elixir)]) ?? 0;

const NOTHING: Partial<Record<BagTabId, [title: string, hint: string]>> = {
  materials: ["Material escolhido", "Clique em um material"],
  elixirs: ["Poção escolhida", "Clique em uma poção"],
};

const SUPPLY_TITLES: Readonly<Record<string, string>> = { "use-material": "Material escolhido", "use-key": "Chave escolhida", "use-wand": "Varinha escolhida" };

/** O painel da direita: a ficha do suprimento ou a da peça. */
function panel(view: GameView, open: BagTabId): { title: string; body: string } {
  if (supply && !inStock(view, supply)) supply = null;
  if (supply) {
    const title = SUPPLY_TITLES[supply.action] ?? "Poção escolhida";
    return { title, body: `${supplySheet(view, supply.data)}${button(destination(supply), "go-supply", "go-supply", { kind: "main", wide: true, attrs: "data-main" })}` };
  }
  if (chest && !view.bossChests.some((one) => sameChest(one, chest!))) chest = null;
  if (chest) return { title: "Baú escolhido", body: chestSheet(view, chest) };
  if (wandChest !== null && !view.wandChests[wandChest]) choose(null);
  if (wandChest !== null) return { title: "Baú escolhido", body: wandChestSheet(view, wandChest, wandPicks) };
  const empty = !chosen && NOTHING[open];
  return empty ? { title: empty[0], body: emptyState(empty[1]) } : { title: "Peça escolhida", body: chosenPiece(view, chosen, count) };
}

/** Partes que as duas telas têm. A peça vendida ou o herói que sumiu deixam de estar escolhidos. */
function shelfParts(view: GameView): Record<string, string> {
  if (chosen && "kind" in chosen && !ownedOf(view, chosen)) choose(null);
  if (chosen && "cls" in chosen && !heroIn(view, chosen.cls)) choose(null);
  const { open, tabs } = bagTabs(view, openTabs[at], "shelf");
  // Os filtros são das peças: nas outras abas eles somem.
  const items = open === "items";
  const { title, body } = panel(view, open);
  const bag = items ? storedGrid(view) : stockList(view, open as Shelf, `stock-${open}`, supply?.data.key ?? null);
  return { tabs, filters: items ? filterRow(filters[at]) : "", bag, "chosen-title": title, chosen: body };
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
    if (action.startsWith("use-")) {
      choose(null);
      supply = { action, data: { ...data } };
      return { focus: ['[data-key="go-supply"]'], reveal: ".chosen" };
    }
    if (action === "go-supply") {
      if (supply) useSupply(store.view!, supply.action, supply.data);
      return;
    }
    if (action === "page") return showPage(data.page!);
    if (action === "ability") return useAbility(store, data);
    if (action === "to-refine") return openRefine(cls, place);
    if (action === "to-training") return goTo("training");
    if (action === "team") return changeTeam(store, cls);
    if (action === "worn") {
      choose({ cls, place });
      return PICKED;
    }
    if (action === "pick-chest") {
      choose(null);
      chest = { from: data.from as ClosedChest["from"], level: Number(data.level) };
      return { focus: ['[data-key="open-chest"]'], reveal: ".chosen" };
    }
    if (action === "pick-wand-chest") {
      choose(null);
      wandChest = Number(data.size);
      return { focus: [".wand-picks .btn:not(:disabled)"], reveal: ".chosen" };
    }
    if (action === "add-wand") {
      wandPicks = [...wandPicks, data.skill as WandId];
      return { focus: [`[data-key="add-wand-${data.skill}"]:not(:disabled)`, '[data-key="open-wand-chest"]:not(:disabled)'] };
    }
    if (action === "drop-wand") {
      wandPicks = wandPicks.toSpliced(wandPicks.indexOf(data.skill as WandId), 1);
      return { focus: [`[data-key="drop-wand-${data.skill}"]:not(:disabled)`, `[data-key="add-wand-${data.skill}"]`] };
    }
    if (action === "open-wand-chest") {
      if (await openWands(store, wandChest!, wandPicks)) wandPicks = [];
      return toGrid();
    }
    if (action === "open-chest" || action === "open-chests") return handleChest(store, action === "open-chests" ? null : chest);
    if (action === "pick") {
      choose({ kind: Number(data.kind), tier: Number(data.tier) as Tier, plus: Number(data.plus ?? 0) });
      return PICKED;
    }
    if (action === "everything") filters[at] = EVERYTHING;
    else if (action === "see") {
      filters[at] = { cls, place };
      openTabs[at] = "items";
      return { ...toGrid(), reveal: ".stored" };
    } else if (action === "shelf") {
      openTabs[at] = data.tab as BagTabId;
      // A escolha não acompanha a troca de aba.
      choose(null);
    }
    else if (action === "best") await equipBest(store);
    else if (action === "equip") {
      if (!(await equipPiece(store, data))) return;
      return toGrid(stackKey("pick", Number(data.kind), Number(data.tier) as Tier, Number(data.plus ?? 0)));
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
      const amount = clampCount(count, ownedOf(store.view!, chosen));
      byId("sell").textContent = sellLabel(chosen.kind, chosen.tier, amount);
      if (canMelt(chosen.tier)) byId("melt").textContent = meltLabel(store.view!, chosen.tier, amount);
      return false;
    }
    return true;
  },
};

/** Os materiais das primeiras masmorras: o que aparece antes de tudo. */
const FIRST_MATERIALS = [...new Set(HUNTS.filter((hunt) => hunt.level === 1).flatMap((hunt) => hunt.materials))];
const blank = (label: string, icon = ""): string => `<li>${icon}<span>${label}</span></li>`;
const toPlaces = (forge: boolean): string => button("Ir para a masmorra", "to-hunt", "open", { kind: "main", attrs: 'data-screen="battle"' })
  + (forge ? button("Abrir a Forja", "to-forge", "open", { attrs: 'data-screen="forge"' }) : "");

/** Há baú, chave ou varinha guardada. */
const storedOthers = (view: GameView): boolean => (chestSlots(view, null) + wandChestSlots(view, null) + keySlots(view) + wandSlots(view)) !== "";

/** No Inventário sem nada na aba, a cena do depósito toma o lugar da grade. Vazio quando há o que mostrar. */
function emptyDepot(view: GameView, open: BagTabId): string {
  const { cls, place } = filters.inventory;
  const phase = phaseOf(view.buildings.depot);
  if (open === "items" && !cls && !place && !storedOthers(view) && !stacksOf(view.bag, EVERYTHING, view.refined).length) {
    return emptyScene("depot", phase, "O depósito está vazio", `<ul class="blanks">${PLACE_IDS.map((id) => blank(PLACE_LABELS[id])).join("")}</ul>`, toPlaces(true));
  }
  if (open === "materials" && !Object.values(view.materials).some((count) => count > 0)) {
    return emptyScene("depot", phase, "Nenhum material ainda", `<ul class="blanks">${FIRST_MATERIALS.map((id) => blank(MATERIALS[id].name, materialIcon(id))).join("")}</ul>`, toPlaces(false));
  }
  return "";
}

/** Só as coisas: peças, baús, chaves, varinhas, materiais e poções. Peça em uso se vê na tela Heróis. */
export const inventoryTab: Tab = {
  ...bagTab,
  layout: "inventory",
  render(root, store) {
    at = "inventory";
    if (chosen && "cls" in chosen) choose(null);
    const parts = shelfParts(store.view!);
    const scene = emptyDepot(store.view!, bagTabs(store.view!, openTabs.inventory, "shelf").open);
    if (scene) Object.assign(parts, { bag: scene, filters: "" });
    // Na aba vazia não há o que escolher: o painel some e a largura toda fica para a lista.
    if (scene) root.dataset.full = "";
    else delete root.dataset.full;
    paintParts(root, INVENTORY_FRAME, parts);
  },
};
