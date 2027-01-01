// Loja, modo Vender: as peças e os materiais guardados, e quanto a Loja paga por eles.
import type { ClassId, Place, Tier } from "../../../shared/catalog.js";
import { ownedOf } from "../../../shared/items.js";
import { MATERIALS, type MaterialId } from "../../../shared/materials.js";
import { isPrecious, materialPrice, piecePrice } from "../../../shared/prices.js";
import type { Worn } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { clampCount } from "./bag-piece.js";
import { stockList } from "./bag-stock.js";
import { byId, paintParts } from "./dom.js";
import { whole } from "./format.js";
import { art } from "./icons.js";
import { pieceHead } from "./piece-info.js";
import { EVERYTHING, filterRow } from "./piece-filter.js";
import { stacksOf } from "./pieces.js";
import { itemName, stackKey, stackSlot } from "./slots.js";
import type { Store } from "./store.js";
import { button, confirmed, emptyState, materialIcon, say, screenTitle, send, sendItem, stepper, toggle, type After } from "./ui.js";

type Goods = Worn | { material: MaterialId };
let shelf: "items" | "materials" = "items";
let filter = EVERYTHING;
let chosen: Goods | null = null;
let count = 1;

function choose(next: Goods | null): void {
  chosen = next;
  count = 1;
}
/** Outra conta começa sem escolha. */
export function resetSale(): void {
  shelf = "items";
  filter = EVERYTHING;
  choose(null);
}

const ownedNow = (view: GameView, goods: Goods): number => ("material" in goods ? view.materials[goods.material] : ownedOf(view, goods));
const priceOf = (goods: Goods): number => ("material" in goods ? materialPrice(goods.material) : piecePrice(goods.kind, goods.tier));
const nameOf = (goods: Goods): string => ("material" in goods ? MATERIALS[goods.material].name : itemName(goods.kind, goods.tier, goods.plus));
const keyOf = (goods: Goods): string => ("material" in goods ? `use-${goods.material}` : stackKey("pick", goods.kind, goods.tier, goods.plus));

function pieceGrid(view: GameView): string {
  const stacks = stacksOf(view.bag, filter, view.refined);
  if (!stacks.length) return emptyState(filter.cls || filter.place ? "Nenhuma peça com esse filtro" : "Nenhuma peça guardada");
  return `<div class="grid" data-scroll="sell-${filter.cls}-${filter.place}">${stacks.map(({ kind, tier, owned, plus }) =>
    stackSlot(kind, tier, owned, !!chosen && keyOf(chosen) === stackKey("pick", kind, tier, plus), "pick", plus)).join("")}</div>`;
}

const saleLabel = (goods: Goods, amount: number): string => `Vender por ${whole(priceOf(goods) * amount)} de ouro`;
const price = (label: string, gold: number): string => `<div><small>${label}</small><b>${whole(gold)}</b><small>de ouro</small></div>`;

/** Nada é escolhido sozinho: um clique repetido em "Vender" não pode cair em outra pilha. */
function saleSheet(view: GameView): string {
  if (!chosen) return emptyState("Clique no que quer vender");
  const owned = ownedNow(view, chosen), amount = clampCount(count, owned);
  const head = "material" in chosen ? `<div class="piece-head">${materialIcon(chosen.material)}<div><b>${nameOf(chosen)}</b></div></div>` : pieceHead(chosen.kind, chosen.tier, "", chosen.plus);
  return `${head}<div class="supply-stats">${price("Cada", priceOf(chosen))}${price(`Tudo (${whole(owned)})`, priceOf(chosen) * owned)}</div>
    <div class="row"><label for="count">Quantidade</label>${stepper("count", "count", amount, owned)}${button("Tudo", "all", "all")}</div>
    ${button(`${art("gold", true)}<span id="sale">${saleLabel(chosen, amount)}</span>`, "sell", "sell", { kind: "main", wide: true, attrs: "data-main" })}`;
}

const frame = (modes: string): string => `<section class="box stored"><header>${screenTitle("Loja")}${modes}<div class="rail" role="group" aria-label="O que vender" data-part="tabs"></div><div class="row" role="group" aria-label="Filtros" data-part="filters"></div></header>
    <div class="in"><div class="fill" data-part="goods"></div></div></section>
  <section class="box chosen"><header><h2>Vender</h2></header><div class="in" data-part="sale"></div></section>`;

export function renderSale(root: HTMLElement, view: GameView, modesFrame: string, modes: string): void {
  if (chosen && !ownedNow(view, chosen)) choose(null);
  const items = shelf === "items";
  delete root.dataset.full; // o Inventário usa o mesmo desenho e pode ter escondido o painel
  paintParts(root, frame(modesFrame), {
    modes,
    tabs: toggle(items, "Itens", "shelf-items", "shelf", 'data-tab="items"') + toggle(!items, "Materiais", "shelf-materials", "shelf", 'data-tab="materials"'),
    filters: items ? filterRow(filter) : "",
    goods: items ? pieceGrid(view) : stockList(view, "materials", "sell-materials", chosen && "material" in chosen ? keyOf(chosen) : null),
    sale: saleSheet(view),
  });
}

async function sendSale(store: Store, goods: Goods, amount: number, what: string): Promise<boolean> {
  const question = `Vender ${what} por ${whole(priceOf(goods) * amount)} de ouro?`;
  if (!("material" in goods)) return !!(await sendItem(store, "/sell", goods.tier, question, { kind: goods.kind, plus: goods.plus ?? 0, count: amount }));
  const precious = isPrecious(goods.material);
  if (precious && !(await confirmed(question, "Material valioso"))) return false;
  return !!(await send(store, "/sell-material", { id: goods.material, count: amount, ...(precious && { confirm: true }) }));
}

async function sellChosen(store: Store): Promise<void | After> {
  if (!chosen) return;
  const goods = chosen, amount = clampCount(count, ownedNow(store.view!, goods));
  const what = `${whole(amount)}× ${nameOf(goods)}`;
  if (!(await sendSale(store, goods, amount, what))) return;
  count = 1;
  say(`Vendeu ${what} por ${whole(priceOf(goods) * amount)} de ouro.`, "good");
  return { focus: [`[data-key="${keyOf(goods)}"]`, ".stored .grid .slot", '[data-key="shelf-items"]'] };
}

const PICKED: After = { focus: ["[data-main]"], reveal: ".chosen" };

export async function handleSale(action: string, data: DOMStringMap, store: Store): Promise<void | After> {
  if (action === "shelf") {
    shelf = data.tab as typeof shelf;
    choose(null);
  } else if (action === "everything") filter = EVERYTHING;
  else if (action === "pick") {
    choose({ kind: Number(data.kind), tier: Number(data.tier) as Tier, plus: Number(data.plus ?? 0) });
    return PICKED;
  } else if (action === "use-material") {
    choose({ material: data.id as MaterialId });
    return PICKED;
  } else if (action === "sell") return sellChosen(store);
  else if (chosen) {
    const owned = ownedNow(store.view!, chosen), step = action === "more" ? 1 : action === "less" ? -1 : 0;
    count = action === "all" ? owned : clampCount(clampCount(count, owned) + step, owned);
  }
}

/** Devolve se a tela precisa ser redesenhada. */
export function typeSale(key: string, value: string, view: GameView): boolean {
  if (key === "filter-cls") filter = { ...filter, cls: (value || null) as ClassId | null };
  else if (key === "filter-place") filter = { ...filter, place: (value || null) as Place | null };
  else if (key === "count" && chosen) {
    count = Number(value);
    // Só o rótulo muda: redesenhar tudo tiraria o cursor do lugar.
    byId("sale").textContent = saleLabel(chosen, clampCount(count, ownedNow(view, chosen)));
    return false;
  }
  return true;
}
