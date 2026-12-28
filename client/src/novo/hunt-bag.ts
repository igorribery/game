// O inventário ao lado da luta: peças guardadas e estoque. Clicar em uma peça abre a tela Heróis com ela escolhida; "Abrir" vai ao Inventário.
import type { GameView } from "../../../shared/view.js";
import { stockBox } from "./bag-stock.js";
import { paintParts } from "./dom.js";
import { stacksOf } from "./pieces.js";
import { stackSlot } from "./slots.js";

const FRAME = `<header><h2>Inventário</h2><button class="btn sm" data-key="open-bag" data-do="open" data-screen="inventory">Abrir</button></header>
  <div class="in"><div class="fill" data-part="grid"></div><div class="stock" data-part="stock"></div></div>`;

export function huntBag(root: HTMLElement, view: GameView): void {
  const stacks = stacksOf(view.bag, { cls: null, place: null });
  const grid = stacks.length
    ? `<div class="grid" data-scroll="hunt-bag">${stacks.map(({ kind, tier, owned }) => stackSlot(kind, tier, owned, false, "pick")).join("")}</div>`
    : '<p class="mut">Nenhuma peça guardada.</p>';
  paintParts(root, FRAME, { grid, stock: stockBox(view) });
}
