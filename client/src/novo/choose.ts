// Escolha do primeiro herói.
import { CLASS_IDS, CLASSES, type ClassId } from "../../../shared/catalog.js";
import { byId, onAction, paint } from "./dom.js";
import type { Store } from "./store.js";

export const ROLES: Record<ClassId, string> = {
  warrior: "Vai na frente e aguenta mais golpes.",
  paladin: "Atira de longe e resiste bem.",
  mage: "Causa o maior dano, com pouca vida.",
  druid: "Cura quem está na frente.",
};

export function setupChoice(store: Store): void {
  paint(byId("choose-list"), CLASS_IDS.map((cls) => `<div class="choice"><img src="/assets/novo/${cls}.jpg" alt="">
    <h3>${CLASSES[cls].name}</h3><p>${ROLES[cls]}</p><button class="btn go" data-do="start" data-cls="${cls}">Começar com ${CLASSES[cls].name}</button></div>`).join(""));
  onAction(byId("choose-list"), async (_action, { cls }) => {
    byId("choose-error").textContent = "";
    try {
      await store.act("/start", { cls });
    } catch (err) {
      byId("choose-error").textContent = (err as Error).message;
    }
  });
}
