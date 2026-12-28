// O que não é peça na tela Heróis: materiais, elixires e armas de treino, em abas.
import { WAND_IDS } from "../../../shared/catalog.js";
import { MATERIAL_IDS, MATERIALS } from "../../../shared/materials.js";
import type { GameView } from "../../../shared/view.js";
import { WAND_SIZES, wandName } from "../../../shared/wands.js";
import { FLOORS_PER_GRADE } from "../../../shared/work.js";
import { whole } from "./format.js";
import { art, wandIcon } from "./icons.js";
import { materialIcon, toggle } from "./ui.js";

const SHELVES = { materials: "Materiais", elixirs: "Elixires", wands: "Treino" } as const;
type Shelf = keyof typeof SHELVES;
let shelf: Shelf = "materials";
export function showShelf(next: string): void {
  shelf = next as Shelf;
}

/** O uso fica no aviso do mouse e no leitor de tela; no celular aparece por escrito. */
const stockItem = (icon: string, name: string, use: string, count: number): string =>
  `<li class="${count ? "" : "none"}" title="${use}">${icon}<span>${name}<small class="use">${use}</small></span><em>${whole(count)}</em></li>`;

const LISTS: Readonly<Record<Shelf, (view: GameView) => string>> = {
  materials: ({ materials }) => MATERIAL_IDS.filter((id) => materials[id]).map((id) => stockItem(materialIcon(id), MATERIALS[id].name, MATERIALS[id].use, materials[id])).join("")
    || '<li class="wide-note">Nenhum material ainda. Eles caem dos monstros nas masmorras.</li>',
  elixirs: ({ elixirs }) => Object.entries(elixirs).filter(([, doses]) => doses).map(([grade, doses]) =>
    stockItem(art("alchemy"), `Grau ${grade}<br>até o andar ${Number(grade) * FLOORS_PER_GRADE}`, "Doses de Elixir de Proteção, bebidas sozinhas nas masmorras de XP", doses)).join(""),
  wands: ({ wands }) => WAND_IDS.flatMap((id) => wands[id].map((owned, size) => (owned
    ? stockItem(wandIcon(id, size), wandName(id, size), `${whole(WAND_SIZES[size].charges)} cargas. Use em Treino`, owned) : ""))).join(""),
};

/** Elixires e armas de treino só têm aba quando há estoque. */
export function stockBox(view: GameView): string {
  const filled = (Object.keys(SHELVES) as Shelf[]).filter((one) => one === "materials" || LISTS[one](view));
  const open = filled.includes(shelf) ? shelf : "materials";
  return `<div class="tabs" role="group" aria-label="Estoque">${filled.map((one) => toggle(one === open, SHELVES[one], `shelf-${one}`, "shelf", `data-shelf="${one}"`)).join("")}</div>
    <ul class="mats ${open}" tabindex="0" aria-label="${SHELVES[open]}" data-scroll="stock-${open}">${LISTS[open](view)}</ul>`;
}
