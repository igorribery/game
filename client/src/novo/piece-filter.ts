// Os filtros das peças guardadas, iguais no Inventário, em Heróis e na Loja.
import { CLASS_IDS, CLASSES, PLACE_IDS, placeName, type Place } from "../../../shared/catalog.js";
import type { PieceFilter } from "./pieces.js";
import { picker, toggle } from "./ui.js";

export const EVERYTHING: PieceFilter = { cls: null, place: null };
/** Nome do lugar quando ele não é de uma vocação só. */
export const PLACE_LABELS = Object.fromEntries(PLACE_IDS.map((place) => [place, place === "off" ? "Escudo/Orbe" : placeName("warrior", place)])) as Record<Place, string>;

export const filterRow = (filter: PieceFilter): string => toggle(!filter.cls && !filter.place, "Todas", "filter-none", "everything")
  + picker("filter-cls", "Vocação", filter.cls, CLASS_IDS.map((cls) => [cls, CLASSES[cls].name]))
  + picker("filter-place", "Espaço", filter.place, PLACE_IDS.map((place) => [place, PLACE_LABELS[place]]));
