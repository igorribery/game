// As abas do inventário: peças, materiais, poções e armas de treino. Valem em Heróis, Inventário e Caçada.
import { ITEM_LEVELS, WAND_IDS } from "../../../shared/catalog.js";
import { extractElement, MATERIAL_IDS, MATERIALS, type MaterialId } from "../../../shared/materials.js";
import { POTION_IDS, POTIONS } from "../../../shared/potions.js";
import type { GameView } from "../../../shared/view.js";
import { WAND_SIZES, wandName } from "../../../shared/wands.js";
import { usedIn } from "./elixir-info.js";
import { whole } from "./format.js";
import { flask, wandIcon } from "./icons.js";
import { effectOf, potionIcon } from "./potion-info.js";
import { materialIcon, toggle } from "./ui.js";

export const SHELVES = { materials: "Materiais", elixirs: "Poções", wands: "Treino" } as const;
export type Shelf = keyof typeof SHELVES;
export type BagTabId = "items" | Shelf;

/** Um espaço como o das peças: o desenho, o nível no canto de cima e a quantidade no de baixo. O nome fica no aviso do mouse. */
const useSlot = (target: string, key: string, icon: string, name: string, use: string, goes: string, level: string, count: number): string =>
  `<button class="slot" ${target} data-key="${key}" data-goes="${goes}" aria-label="${name}: ${whole(count)}. ${use}. ${goes}">${icon}${level && `<b class="l">${level}</b>`}<b class="n">${whole(count)}</b></button>`;

const placeFor = (id: MaterialId): string => (id === "slime" || id === "horn" || extractElement(id) ? "Abre a Alquimia" : id === "scale" ? "Abre a Fusão" : "Abre a Forja");
/** Muco, pó de chifre, escama e extratos não têm nível de item. */
const levelOf = (id: MaterialId): number => ITEM_LEVELS[Number(id.at(-1))] ?? 0;
const materialSlot = (view: GameView, id: MaterialId): string => useSlot(`data-do="use-material" data-id="${id}" data-material="${id}"`, `use-${id}`, materialIcon(id),
  MATERIALS[id].name, MATERIALS[id].use, placeFor(id), levelOf(id) ? String(levelOf(id)) : "", view.materials[id]);

const materialSlots = (view: GameView): string =>
  MATERIAL_IDS.filter((id) => view.materials[id]).sort((a, b) => levelOf(b) - levelOf(a)).map((id) => materialSlot(view, id)).join("");

const potionSlots = ({ potions }: GameView): string => POTION_IDS.filter((id) => potions[id]).map((id) =>
  useSlot(`data-do="use-potion" data-potion="${id}"`, `use-potion-${id}`, potionIcon(id), POTIONS[id].name, effectOf(id), "Abre a Alquimia", "", potions[id]!)).join("");

const elixirSlots = (view: GameView): string => Object.entries(view.elixirs).filter(([, doses]) => doses).map(([grade, doses]) =>
  useSlot(`data-do="use-elixir" data-grade="${grade}" data-elixir="${grade}"`, `use-elixir-${grade}`, flask(null, "elixir", Number(grade)), `Elixir de grau ${grade}, serve em ${usedIn(view, Number(grade))}`,
    "Bebido sozinho nas masmorras de XP", "Abre a Alquimia", `G${grade}`, doses)).join("");

const wandRows = ({ wands }: GameView): string => WAND_IDS.flatMap((id) => wands[id].map((owned, size) => (owned
  ? `<li class="stock-item" data-wand="${id}:${size}">${wandIcon(id, size)}<span>${wandName(id, size)}<small class="use">${whole(WAND_SIZES[size].charges)} cargas. Use em Treino</small></span><em>${whole(owned)}</em></li>` : ""))).join("");

const LISTS: Readonly<Record<Shelf, (view: GameView) => string>> = { materials: materialSlots, elixirs: (view) => elixirSlots(view) + potionSlots(view), wands: wandRows };

/** As abas e qual está aberta. Poções e armas de treino só têm aba quando há estoque. */
export function bagTabs(view: GameView, wanted: BagTabId, action: string): { open: BagTabId; tabs: string } {
  const filled = (Object.keys(SHELVES) as Shelf[]).filter((one) => one === "materials" || LISTS[one](view));
  const open: BagTabId = wanted !== "items" && filled.includes(wanted) ? wanted : "items";
  const tabs = (["items", ...filled] as BagTabId[]).map((one) =>
    toggle(one === open, one === "items" ? "Itens" : SHELVES[one], `${action}-${one}`, action, `data-tab="${one}"`)).join("");
  return { open, tabs };
}

/** Materiais, elixires e poções em grade, como as peças. As varinhas, que se distinguem pelo nome, ficam em lista. */
export function stockList(view: GameView, shelf: Shelf, scroll: string): string {
  const shared = `data-key="${scroll}" tabindex="0" aria-label="${SHELVES[shelf]}" data-scroll="${scroll}"`;
  if (shelf === "wands") return `<ul class="mats wands" ${shared}>${LISTS.wands(view)}</ul>`;
  const slots = LISTS[shelf](view);
  return slots ? `<div class="grid fill stock-grid" role="group" ${shared}>${slots}</div>`
    : '<p class="mut stock-grid">Nenhum material ainda. Eles caem dos monstros nas masmorras.</p>';
}
