// O que existe dentro de cada prédio da vila.
import { alchemyTab } from "./alchemy.js";
import { bagTab } from "./bag.js";
import { paint } from "./dom.js";
import { gateTab } from "./gate.js";
import { forgeTab } from "./forge.js";
import { heroesTab } from "./heroes.js";
import type { IconId } from "./icons.js";
import type { RoomId } from "./nav.js";
import { shopTab } from "./shop.js";
import { trainingTab } from "./training.js";
import { screenTitle, type Tab } from "./ui.js";
import { PLACE_IDS, type PlaceId } from "./village.js";
import { PHASE_ROWS, PLACE_SPOTS } from "./village-data.js";

interface PlaceDef {
  /** Nome na vila. */
  name: string;
  icon: IconId;
  tab: Tab;
}

const phaseList = (place: PlaceId): string => PLACE_SPOTS[place].phases
  .map((name, phase) => `<li><span class="phase" style="background-position:${phase * 50}% ${PHASE_ROWS.indexOf(place) * 20}%"></span>${name}</li>`).join("");

const templeTab: Tab = {
  layout: "temple",
  render(root) {
    paint(root, `<section class="box"><header>${screenTitle("Templo")}</header><div class="in"><p>Cada prédio vai passar por três fases. As evoluções ainda não estão abertas: falta decidir o benefício de cada uma.</p>
      <div class="phases">${PLACE_IDS.map((id) => `<section><h3>${PLACES[id].name}</h3><ol>${phaseList(id)}</ol></section>`).join("")}</div></div></section>`);
  },
  handle() {},
};

export const PLACES: Readonly<Record<RoomId, PlaceDef>> = {
  gate: { name: "Masmorras", icon: "dungeon", tab: gateTab },
  temple: { name: "Templo central", icon: "temple", tab: templeTab },
  forge: { name: "Forja", icon: "forge", tab: forgeTab },
  training: { name: "Centro de Treinamento", icon: "attack", tab: trainingTab },
  alchemy: { name: "Alquimia", icon: "alchemy", tab: alchemyTab },
  depot: { name: "Depósito", icon: "bag", tab: bagTab },
  heroes: { name: "Heróis", icon: "heroes", tab: heroesTab },
  shop: { name: "Loja", icon: "chest", tab: shopTab },
};
