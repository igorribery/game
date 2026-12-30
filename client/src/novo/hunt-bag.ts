// O inventário ao lado da luta, em abas: peças, materiais, elixires e armas de treino. Clicar em uma peça abre a tela Heróis com ela escolhida.
import type { GameView } from "../../../shared/view.js";
import { bagTabs, stockList, type BagTabId } from "./bag-stock.js";
import { paintParts } from "./dom.js";
import { stacksOf } from "./pieces.js";
import { stackSlot } from "./slots.js";
import { emptyState } from "./ui.js";

let tab: BagTabId = "items";
export function showHuntTab(next: string): void {
  tab = next as BagTabId;
}

const FRAME = `<header><div class="tabs" role="group" aria-label="Inventário" data-part="tabs"></div><button class="btn sm" data-key="open-bag" data-do="open" data-screen="inventory">Abrir</button></header>
  <div class="in" data-part="content"></div>`;

function pieces(view: GameView): string {
  const stacks = stacksOf(view.bag, { cls: null, place: null }, view.refined);
  return stacks.length
    ? `<div class="grid fill" data-scroll="hunt-bag">${stacks.map(({ kind, tier, owned, plus }) => stackSlot(kind, tier, owned, false, "pick", plus)).join("")}</div>`
    : emptyState("Nenhuma peça guardada");
}

export function huntBag(root: HTMLElement, view: GameView): void {
  const { open, tabs } = bagTabs(view, tab, "hunt-tab");
  const content = open === "items" ? pieces(view) : stockList(view, open, `hunt-${open}`);
  paintParts(root, FRAME, { tabs, content });
}
