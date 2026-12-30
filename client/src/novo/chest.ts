// O baú: resumo do que rendeu a ausência.
import { CLASSES, SKILLS, type ClassId, type Kind, type SkillId, type Tier } from "../../../shared/catalog.js";
import { huntById, type HuntId } from "../../../shared/dungeons.js";
import { MATERIALS, type MaterialId } from "../../../shared/materials.js";
import type { Report, Workshop } from "../../../shared/state.js";
import { byId, paint } from "./dom.js";
import { duration, whole } from "./format.js";
import type { Store } from "./store.js";
import { stillSlot } from "./slots.js";
import { materialIcon, openDialog, send } from "./ui.js";

/** Níveis de maestria ganhos, uma linha por herói. */
export const skillLines = ({ skills }: Report): string[] => Object.entries(skills).map(([cls, gained]) =>
  `${CLASSES[cls as ClassId].name}: ${Object.entries(gained).map(([id, levels]) => `${SKILLS[id as SkillId].name} +${levels}`).join(", ")}`);

/** Cargas de treino gastas, uma linha por herói. */
const wandLines = ({ wands }: Report): string[] => Object.entries(wands).filter(([, used]) => used >= 1).map(([cls, used]) =>
  `${CLASSES[cls as ClassId].name}: ${whole(used)} cargas de treino gastas`);

/** O que o rei fez, menos as peças. */
export const workLines = ({ elixirs, potions, work }: Report): string[] => [
  ...(elixirs ? [`<b>${whole(elixirs)}</b> doses de elixir prontas`] : []),
  ...(potions ? [`<b>${whole(potions)}</b> ${potions === 1 ? "poção pronta" : "poções prontas"}`] : []),
  ...Object.entries(work).map(([place, levels]) => `${place as Workshop === "forge" ? "Forja" : "Alquimia"}: +${levels} ${levels === 1 ? "nível" : "níveis"}`),
];

/** Chaves achadas e bosses vencidos, para o baú e os acontecimentos. */
export const bossLines = ({ keys, slain, essence }: Report): string[] => [
  ...(Object.entries(keys) as [HuntId, number][]).map(([id, count]) => `<b>${count === 1 ? "Chave" : `${count} chaves`}</b> do boss: ${huntById(id).name}`),
  ...(slain ? [`<b>${whole(slain)}</b> ${slain === 1 ? "boss vencido" : "bosses vencidos"}: +${whole(essence)} de essência`] : []),
];

function pieceGrid(grid: number[][]): string {
  const items = grid.flatMap((tiers, kind) => tiers.map((count, tier) => ({ kind: kind as Kind, tier: tier as Tier, count })))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.tier - a.tier || a.kind - b.kind);
  return items.length ? `<div class="grid">${items.map((i) => stillSlot(i.kind, i.tier, i.count)).join("")}</div>` : "";
}

const materialRow = ({ materials }: Report): string => `<div class="row">${(Object.entries(materials) as [MaterialId, number][]).map(([id, count]) =>
  `<span class="row" data-material="${id}">${materialIcon(id)}<span><b>${whole(count)}</b> ${MATERIALS[id].name}</span></span>`).join("")}</div>`;

function dungeonSummary(report: Report): string {
  const levels = Object.entries(report.levels).map(([cls, gained]) => `<li>${CLASSES[cls as ClassId].name}: +${gained} ${gained === 1 ? "nível" : "níveis"}</li>`).join("");
  return `<ul><li>Andar ${report.floorFrom} → <b>${report.floorTo}</b></li><li><b>${whole(report.gold)}</b> de ouro</li><li>${whole(report.kills)} monstros derrotados, ${whole(report.bosses)} ${report.bosses === 1 ? "capitão" : "capitães"}</li>${bossLines(report).map((line) => `<li>${line}</li>`).join("")}${levels}</ul>
    ${materialRow(report)}${pieceGrid(report.items) || "<p>Nenhuma peça pronta caiu desta vez.</p>"}`;
}

function summary(report: Report): string {
  const hunting = report.seconds - report.trainingSeconds;
  const trained = [...skillLines(report), ...wandLines(report)];
  const made = pieceGrid(report.made);
  const worked = workLines(report);
  return `<p>${[hunting >= 60 ? `Na masmorra por <b>${duration(hunting)}</b>.` : "", report.trainingSeconds ? `Treinando por <b>${duration(report.trainingSeconds)}</b>.` : ""].join(" ")}${report.capped ? " O limite é de 12 horas por ausência." : ""}</p>
    ${report.kills || !report.trainingSeconds ? dungeonSummary(report) : ""}
    ${trained.length ? `<h3>Maestrias</h3><ul>${trained.map((line) => `<li>${line}</li>`).join("")}</ul>` : ""}
    ${made || worked.length ? `<h3>Trabalho do reino</h3>${worked.length ? `<ul>${worked.map((line) => `<li>${line}</li>`).join("")}</ul>` : ""}${made}` : ""}`;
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
    if (!dialog.open) openDialog(dialog);
  };
}
