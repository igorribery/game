// O baú: resumo do que rendeu a ausência.
import { CLASSES, type ClassId, type Kind, type Tier } from "../../../shared/catalog.js";
import type { Report } from "../../../shared/state.js";
import { byId, paint } from "./dom.js";
import { duration, whole } from "./format.js";
import type { Store } from "./store.js";
import { send, slotButton } from "./ui.js";

function summary(report: Report): string {
  const levels = Object.entries(report.levels).map(([cls, gained]) => `<li>${CLASSES[cls as ClassId].name}: +${gained} ${gained === 1 ? "nível" : "níveis"}</li>`).join("");
  const items = report.items.flatMap((tiers, kind) => tiers.map((count, tier) => ({ kind: kind as Kind, tier: tier as Tier, count })))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.tier - a.tier || a.kind - b.kind);
  return `<p>Seu grupo caçou por <b>${duration(report.seconds)}</b>.${report.capped ? " O limite é de 12 horas por ausência." : ""}</p>
    <ul><li>Andar ${report.floorFrom} → <b>${report.floorTo}</b></li><li><b>${whole(report.gold)}</b> de ouro</li><li>${whole(report.kills)} monstros derrotados</li>${levels}</ul>
    ${items.length ? `<div class="grid" inert>${items.map((i) => slotButton(i.kind, i.tier, i.count, false, "chest")).join("")}</div>` : "<p>Nenhum item desta vez.</p>"}`;
}

export function setupChest(store: Store): () => void {
  const dialog = byId<HTMLDialogElement>("chest");
  let closing = false;
  dialog.addEventListener("close", async () => {
    if (!store.view?.chest) return;
    closing = true;
    await send(store, "/chest", {});
    closing = false;
  });
  return () => {
    const report = store.view?.chest;
    if (!report || closing) {
      if (!report && dialog.open) dialog.close();
      return;
    }
    paint(byId("chest-body"), summary(report));
    if (!dialog.open) dialog.showModal();
  };
}
