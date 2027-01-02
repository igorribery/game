// O que existe dentro de cada prédio da vila.
import { alchemyTab } from "./alchemy.js";
import { bagTab, inventoryTab } from "./bag.js";
import { bossTab } from "./bosses.js";
import { buildingsTab } from "./buildings.js";
import { gateTab } from "./gate.js";
import { forgeTab } from "./forge.js";
import type { IconId } from "./icons.js";
import { marketTab } from "./market.js";
import type { RoomId } from "./nav.js";
import { rankingTab } from "./ranking.js";
import { shopTab } from "./shop.js";
import { trainingTab } from "./training.js";
import type { Tab } from "./ui.js";

interface PlaceDef {
  /** Nome na vila. */
  name: string;
  icon: IconId;
  tab: Tab;
}

export const PLACES: Readonly<Record<RoomId, PlaceDef>> = {
  gate: { name: "Masmorras", icon: "dungeon", tab: gateTab },
  temple: { name: "Templo central", icon: "temple", tab: buildingsTab },
  forge: { name: "Forja", icon: "forge", tab: forgeTab },
  training: { name: "Centro de Treinamento", icon: "attack", tab: trainingTab },
  alchemy: { name: "Alquimia", icon: "alchemy", tab: alchemyTab },
  depot: { name: "Depósito", icon: "bag", tab: bagTab },
  inventory: { name: "Inventário", icon: "bag", tab: inventoryTab },
  shop: { name: "Loja", icon: "chest", tab: shopTab },
  bosses: { name: "Chefes", icon: "boss", tab: bossTab },
  market: { name: "Mercado", icon: "market", tab: marketTab },
  ranking: { name: "Ranking", icon: "ranking", tab: rankingTab },
};
