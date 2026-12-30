// As masmorras em cartões: uma faixa por nível, com quatro em cada.
import { ELEMENTS, type Element } from "../../../shared/catalog.js";
import { HUNT_TYPES, HUNTS, MONSTERS, type HuntDef, type HuntId, type HuntType } from "../../../shared/dungeons.js";
import type { GameView } from "../../../shared/view.js";
import { airNeed } from "./air-warning.js";
import { backdrop } from "./foes.js";
import { isOpen, isThere } from "./hunts.js";
import { elementVariant, figure } from "./icons.js";
import { elementIcon, toggle } from "./ui.js";

const TYPES = Object.keys(HUNT_TYPES) as HuntType[];
const LEVELS = [...new Set(HUNTS.map(({ level }) => level))];

export const typeChip = (type: HuntType): string => `<span class="chip ${type}">${HUNT_TYPES[type].name}</span>`;

export const typeFilters = (filter: HuntType | null): string => [null, ...TYPES].map((type) =>
  toggle(filter === type, type ? HUNT_TYPES[type].name : "Todas", `filter-${type}`, "filter", `data-type="${type ?? ""}"`)).join("");

/** O que o cartão mostra só com desenhos. */
function cardLabel(hunt: HuntDef, open: boolean, here: boolean): string {
  const elements = hunt.wings.map(([, element]) => ELEMENTS[element].name).join(", ");
  return `${hunt.name}, ${HUNT_TYPES[hunt.type].name}, ${MONSTERS[hunt.wings[0][0]]}, alas de ${elements}${open ? "" : `, fechada, exige nível ${hunt.level}`}${here ? ", seu time está aqui" : ""}`;
}

/** Fora do filtro o cartão some, mas guarda o lugar dele. */
function dungeonCard(hunt: HuntDef, view: GameView, selected: HuntId, filter: HuntType | null): string {
  const open = isOpen(hunt, view), here = isThere(hunt, view);
  const [monster, element] = hunt.wings[0] as [string, Element];
  const warning = airNeed(view, hunt);
  return `<button class="card${open ? "" : " locked"}${filter && filter !== hunt.type ? " gone" : ""}" data-key="view-${hunt.id}" data-do="view" data-id="${hunt.id}" aria-pressed="${hunt.id === selected}" aria-label="${cardLabel(hunt, open, here)}${warning && `. ${warning}`}" style="${backdrop(hunt.id)}">
    ${figure(monster, null, hunt.id === selected ? "idle" : "still", elementVariant(element))}<span class="what"><b>${hunt.name}</b><span class="kinds">${typeChip(hunt.type)}${here ? '<em class="here">Aqui</em>' : ""}</span><span>${hunt.wings.map(([, wing]) => elementIcon(wing)).join(" ")}</span></span>${warning && `<i class="air-mark" title="${warning}" aria-hidden="true">!</i>`}</button>`;
}

export const dungeonCards = (view: GameView, selected: HuntId, filter: HuntType | null): string => LEVELS.map((level) =>
  `<div role="group" aria-label="Nível ${level}"><div class="lv" aria-hidden="true"><small>Nível</small>${level}</div>${HUNTS.filter((hunt) => hunt.level === level).map((hunt) => dungeonCard(hunt, view, selected, filter)).join("")}</div>`).join("");
