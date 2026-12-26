// Lista dos últimos acontecimentos. Ausências longas ficam só no baú.
import { CLASSES, KINDS, type ClassId, type Kind, type Tier } from "../../../shared/catalog.js";
import type { Report } from "../../../shared/state.js";
import { paint } from "./dom.js";
import { itemIcon, tierTag } from "./ui.js";

const MAX_LINES = 12;
const MAX_SECONDS = 5 * 60;
let lines: string[] = [];

export function clearFeed(): void {
  lines = [];
}

export function renderFeed(root: HTMLElement, report: Report | null): void {
  if (report && report.seconds <= MAX_SECONDS) lines = [...describe(report), ...lines].slice(0, MAX_LINES);
  paint(root, lines.map((line) => `<li>${line}</li>`).join("") || "<li>O grupo saiu para caçar.</li>");
}

function describe(report: Report): string[] {
  const news: string[] = [];
  report.items.forEach((tiers, kind) => tiers.forEach((count, tier) => {
    for (let i = 0; i < count; i++) news.push(`${itemIcon(kind as Kind, tier as Tier)}<span>Caiu <b>${KINDS[kind]}</b> ${tierTag(tier as Tier)}</span>`);
  }));
  for (const [cls, gained] of Object.entries(report.levels)) news.push(`<span><b>${CLASSES[cls as ClassId].name}</b> subiu ${gained} ${gained === 1 ? "nível" : "níveis"}</span>`);
  if (report.floorTo > report.floorFrom) news.push(`<span>O grupo chegou ao andar <b>${report.floorTo}</b></span>`);
  else if (report.floorTo < report.floorFrom) news.push(`<span>O grupo recuou para o andar <b>${report.floorTo}</b></span>`);
  return news;
}
