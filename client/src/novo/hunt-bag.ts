// O inventário ao lado da luta, em abas: peças com baús, chaves e varinhas, materiais e elixires. A janelinha da peça tem o botão Equipar; clicar nela abre a tela Heróis com ela escolhida.
import type { GameView } from "../../../shared/view.js";
import { bagTabs, keySlots, stockList, wandSlots, type BagTabId } from "./bag-stock.js";
import { chestSlots } from "./boss-loot.js";
import { paintParts } from "./dom.js";
import { stacksOf } from "./pieces.js";
import { stackSlot } from "./slots.js";
import { emptyState, button } from "./ui.js";
import { wandChestSlots } from "./wand-chest.js";

let tab: BagTabId = "items";
export function showHuntTab(next: string): void {
  tab = next as BagTabId;
}

const FRAME = `<header><div class="rail" role="group" aria-label="Inventário" data-part="tabs"></div>${button("Abrir", "open-bag", "open", { attrs: 'data-screen="inventory"' })}</header>
  <div class="in" data-part="content"></div>`;

function pieces(view: GameView): string {
  const stacks = stacksOf(view.bag, { cls: null, place: null }, view.refined);
  const others = chestSlots(view, null) + wandChestSlots(view, null) + keySlots(view) + wandSlots(view);
  return stacks.length || others
    ? `<div class="grid fill" data-scroll="hunt-bag" data-equips>${others}${stacks.map(({ kind, tier, owned, plus }) => stackSlot(kind, tier, owned, false, "pick", plus)).join("")}</div>`
    : emptyState("Nenhuma peça guardada");
}

export function huntBag(root: HTMLElement, view: GameView): void {
  const { open, tabs } = bagTabs(view, tab, "hunt-tab");
  const content = open === "items" ? pieces(view) : stockList(view, open, `hunt-${open}`);
  paintParts(root, FRAME, { tabs, content });
}
