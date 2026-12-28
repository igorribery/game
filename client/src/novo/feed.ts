// Lista dos últimos acontecimentos. Ausências longas ficam só no baú.
import { CLASSES, PIECES, type ClassId, type Kind, type Tier } from "../../../shared/catalog.js";
import { MATERIALS, type MaterialId } from "../../../shared/materials.js";
import type { Report } from "../../../shared/state.js";
import { bossLines, skillLines, workLines } from "./chest.js";
import { paint } from "./dom.js";
import { itemIcon } from "./slots.js";
import { materialIcon, tierName } from "./ui.js";

const MAX_LINES = 12;
const MAX_SECONDS = 5 * 60;
let lines: string[] = [];
/** O último relatório já contado: a tela é redesenhada várias vezes com o mesmo. */
let told: Report | null = null;

export function clearFeed(): void {
  lines = [];
}

/** Anota as novidades, qualquer que seja a tela aberta. */
export function tellNews(report: Report | null): void {
  if (!report || report === told) return;
  told = report;
  if (report.seconds <= MAX_SECONDS) lines = [...describe(report), ...lines].slice(0, MAX_LINES);
}

export function renderFeed(root: HTMLElement): void {
  paint(root, lines.map((line) => `<li>${line}</li>`).join("") || "<li>Nada de novo por enquanto.</li>");
}

function describe(report: Report): string[] {
  const news: string[] = [];
  const pieces = (grid: number[][], verb: string) => grid.forEach((tiers, kind) => tiers.forEach((count, tier) => {
    if (count) news.push(`${itemIcon(kind as Kind, tier as Tier)}<span>${verb} <b>${PIECES[kind].name}</b> ${tierName(tier as Tier)}${count > 1 ? ` ×${count}` : ""}</span>`);
  }));
  pieces(report.items, "Caiu");
  pieces(report.made, "Ficou pronto:");
  for (const line of workLines(report)) news.push(`<span>${line}</span>`);
  for (const [id, count] of Object.entries(report.materials) as [MaterialId, number][]) news.push(`${materialIcon(id)}<span>+${count} de <b>${MATERIALS[id].name}</b></span>`);
  for (const [cls, gained] of Object.entries(report.levels)) news.push(`<span><b>${CLASSES[cls as ClassId].name}</b> subiu ${gained} ${gained === 1 ? "nível" : "níveis"}</span>`);
  for (const line of skillLines(report)) news.push(`<span>${line}</span>`);
  if (report.bosses) news.push(`<span><b>${report.bosses}</b> ${report.bosses === 1 ? "capitão derrotado" : "capitães derrotados"}</span>`);
  for (const line of bossLines(report)) news.push(`<span>${line}</span>`);
  if (report.floorTo > report.floorFrom) news.push(`<span>O grupo chegou ao andar <b>${report.floorTo}</b></span>`);
  else if (report.floorTo < report.floorFrom) news.push(`<span>O grupo desceu para o andar <b>${report.floorTo}</b></span>`);
  return news;
}
