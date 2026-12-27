// Inventário: o que cada herói usa, as peças guardadas com filtros, a peça escolhida e o estoque.
import { CLASS_IDS, CLASSES, PLACE_IDS, placeName, type ClassId, type Place, type Tier } from "../../../shared/catalog.js";
import type { GameView } from "../../../shared/view.js";
import { chosenPiece, clampCount, goldFor, meltLabel, meltYield, sellLabel, type Chosen } from "./bag-piece.js";
import { showShelf, stockBox } from "./bag-stock.js";
import { arrivalNote, heroIn } from "./classes.js";
import { byId, paintParts } from "./dom.js";
import { openForgeWith } from "./forge.js";
import { whole } from "./format.js";
import { equipBest, equipPiece, takeOff } from "./gear.js";
import { stacksOf, type PieceFilter } from "./pieces.js";
import { itemName, stackKey, stackSlot, wornSlot } from "./slots.js";
import type { Store } from "./store.js";
import { bestButton, portrait, say, screenTitle, sendItem, toggle, type After, type Tab } from "./ui.js";

const EVERYTHING: PieceFilter = { cls: null, place: null };
let filter = EVERYTHING;
let chosen: Chosen | null = null;
let count = 1;

/** Nome do lugar quando ele não é de uma vocação só. */
const PLACE_LABELS = Object.fromEntries(PLACE_IDS.map((place) => [place, place === "off" ? "Escudo/Orbe" : placeName("warrior", place)])) as Record<Place, string>;

const FRAME = `<section class="box equipped"><header>${screenTitle("Equipado", "Inventário: equipado")}${bestButton(true)}</header><div class="wear" data-part="wear"></div></section>
  <section class="box stored"><header><h2>Peças guardadas</h2><div class="row" role="group" aria-label="Filtros" data-part="filters"></div></header>
    <div class="in"><div class="fill" data-part="grid"></div><div class="stock" data-part="stock"></div></div></section>
  <section class="box chosen"><header><h2>Peça escolhida</h2></header><div class="in" data-part="chosen"></div></section>`;

function wornRow(view: GameView, cls: ClassId): string {
  const hero = heroIn(view, cls);
  const { name } = CLASSES[cls];
  const head = `<span class="h">${portrait(cls)}<span><b>${name}</b>${hero ? `<small class="mut">Nível ${hero.level}</small>` : ""}</span></span>`;
  if (!hero) return `<div class="absent">${head}<span class="far mut">${arrivalNote(view)}</span></div>`;
  const isChosen = (place: Place): boolean => chosen !== null && "cls" in chosen && chosen.cls === cls && chosen.place === place;
  return `<div role="group" aria-label="${name}, nível ${hero.level}">${head}${PLACE_IDS.map((place) => wornSlot(hero, place, isChosen(place), true)).join("")}</div>`;
}
const wornTable = (view: GameView): string =>
  `<div class="names" aria-hidden="true"><span></span>${PLACE_IDS.map((place) => `<span>${PLACE_LABELS[place].replace("/", "/<wbr>")}</span>`).join("")}</div>${CLASS_IDS.map((cls) => wornRow(view, cls)).join("")}`;

/** Lista de escolha com cara de botão. Dourada quando filtra. */
const picker = (key: string, title: string, value: string | null, options: [string, string][]): string =>
  `<select class="btn sm ${value ? "go" : ""}" data-key="${key}" aria-label="Filtrar por ${title.toLowerCase()}"><option value="">${title}</option>${options.map(([id, label]) =>
    `<option value="${id}" ${id === value ? "selected" : ""}>${label}</option>`).join("")}</select>`;
const filterRow = (): string => toggle(!filter.cls && !filter.place, "Todas", "filter-none", "everything")
  + picker("filter-cls", "Vocação", filter.cls, CLASS_IDS.map((cls) => [cls, CLASSES[cls].name]))
  + picker("filter-place", "Espaço", filter.place, PLACE_IDS.map((place) => [place, PLACE_LABELS[place]]));

function storedGrid(view: GameView): string {
  const stacks = stacksOf(view.bag, filter);
  if (!stacks.length) {
    return `<p class="mut">${filter.cls || filter.place ? "Nenhuma peça com esse filtro." : "Nenhuma peça guardada. Junte material nas masmorras e faça a primeira na Forja."}</p>`;
  }
  const isChosen = (kind: number, tier: Tier): boolean => chosen !== null && "kind" in chosen && chosen.kind === kind && chosen.tier === tier;
  return `<div class="grid" data-scroll="stored-${filter.cls}-${filter.place}">${stacks.map(({ kind, tier, owned }) => stackSlot(kind, tier, owned, isChosen(kind, tier), "pick")).join("")}</div>`;
}

/** Outra conta começa sem filtro e sem escolha. */
export function resetBag(): void {
  filter = EVERYTHING;
  showShelf("materials");
  choose(null);
}

/** Abre a tela já com esta pilha escolhida. */
export function openBagWith(kind: number, tier: Tier): void {
  filter = EVERYTHING;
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
    if (await sendItem(store, "/melt", tier, `Desmontar ${what} em ${meltYield(tier, amount)}?`, { kind, count: amount })) return finish(`Desmontou ${what}.`, stackKey("pick", kind, tier));
  }
}
function finish(text: string, key: string): After {
  count = 1;
  say(text, "good");
  return toGrid(key);
}

export const bagTab: Tab = {
  layout: "bag",
  render(root, store) {
    const view = store.view!;
    if (chosen && "kind" in chosen && !view.bag[chosen.kind][chosen.tier]) choose(null);
    if (chosen && "cls" in chosen && !heroIn(view, chosen.cls)) choose(null);
    paintParts(root, FRAME, { wear: wornTable(view), filters: filterRow(), grid: storedGrid(view), stock: stockBox(view), chosen: chosenPiece(view, chosen, count) });
  },
  async handle(action, data, store) {
    const cls = data.cls as ClassId, place = data.place as Place;
    if (action === "worn") {
      choose({ cls, place });
      return PICKED;
    }
    if (action === "pick") {
      choose({ kind: Number(data.kind), tier: Number(data.tier) as Tier });
      return PICKED;
    }
    if (action === "everything") filter = EVERYTHING;
    else if (action === "see") {
      filter = { cls, place };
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
    if (key === "filter-cls") filter = { ...filter, cls: (value || null) as ClassId | null };
    else if (key === "filter-place") filter = { ...filter, place: (value || null) as Place | null };
    else if (key === "count" && chosen && "kind" in chosen) {
      count = Number(value);
      // Só os rótulos mudam: redesenhar tudo tiraria o cursor do lugar.
      const amount = clampCount(count, store.view!.bag[chosen.kind][chosen.tier]);
      byId("sell").textContent = sellLabel(chosen.tier, amount);
      byId("melt").textContent = meltLabel(chosen.tier, amount);
      return false;
    }
    return true;
  },
};
