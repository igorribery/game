// Ranking: a lista de maestrias de um lado e, do outro, quem está na frente na escolhida.
import { CLASSES, CLASS_IDS, SKILLS, type ClassId, type SkillId } from "../../../shared/catalog.js";
import { RANKING_ROWS, type BoardId, type RankingResponse, type RankingRow } from "../../../shared/ranking.js";
import { paintParts } from "./dom.js";
import { whole } from "./format.js";
import { skillIcon } from "./hero-skills.js";
import { art } from "./icons.js";
import { bar, button, emptyState, portrait, screenTitle, toggle, type Tab } from "./ui.js";

type Reader = (board: BoardId, cls: ClassId | null) => Promise<RankingResponse>;
/** O servidor refaz as listas a cada 15 minutos. Perguntar de minuto em minuto é leve e mostra as novas logo que saem. */
const FRESH_MS = 60_000;

/** Uma lista já pedida. Sem `data`, ainda não chegou ou falhou. */
interface Page { data?: RankingResponse; waiting: boolean; failed: boolean; askedAt: number }

let read: Reader;
/** Quem fala com o servidor (main.ts) diz como ler uma lista. */
export function setRankingReader(reader: Reader): void {
  read = reader;
}

let board: BoardId = "level";
/** Só no Nível: mostra uma vocação. */
let cls: ClassId | null = null;
let pages = new Map<string, Page>();

/** Outra conta começa do zero: as linhas guardadas marcam quem era o dono. */
export function resetRanking(): void {
  board = "level";
  cls = null;
  pages = new Map();
}

const keyOf = (): string => `${board}-${cls ?? "all"}`;

/** Pede a lista aberta quando ela não existe ou passou de um minuto. Cada resposta fica na sua lista, mesmo que o jogador já tenha trocado. */
async function load(root: HTMLElement): Promise<void> {
  const key = keyOf(), before = pages.get(key), now = performance.now();
  if (before && (before.waiting || now - before.askedAt < FRESH_MS)) return;
  const page: Page = { data: before?.data, waiting: true, failed: false, askedAt: now };
  const mine = pages.set(key, page);
  try {
    page.data = await read(board, cls);
  } catch {
    page.failed = true;
  }
  page.waiting = false;
  if (mine === pages && key === keyOf() && root.querySelector('[data-part="ranks"]')) draw(root);
}

// ---------- listas ----------
const WORK = { forge: { name: "Forja", icon: "forge" }, alchemy: { name: "Alquimia", icon: "alchemy" } } as const;
const isWork = (id: BoardId): id is keyof typeof WORK => id in WORK;
const nameOf = (id: BoardId): string => (id === "level" ? "Nível" : isWork(id) ? WORK[id].name : SKILLS[id].name);
const iconOf = (id: BoardId): string => (id === "level" ? art("heroes", true) : isWork(id) ? art(WORK[id].icon, true) : skillIcon(id));
const ownerOf = (id: SkillId): ClassId => CLASS_IDS.find((one) => CLASSES[one].skills.includes(id))!;

/** Duas maestrias se chamam Luz: o nome da vocação diz qual é. */
const choice = (id: BoardId, owner: string): string =>
  toggle(id === board, `${iconOf(id)}${nameOf(id)}`, `board-${id}`, "board", `data-board="${id}" aria-label="${nameOf(id)}, ${owner}"`);
const group = (picture: string, name: string, ids: readonly BoardId[]): string =>
  `<li>${picture}<b>${name}</b><div class="row">${ids.map((id) => choice(id, name)).join("")}</div></li>`;

const index = (look: "king" | "queen"): string => `<ul class="boards">${group(art("heroes"), "Heróis", ["level"])}${
  CLASS_IDS.map((id) => group(portrait(id), CLASSES[id].name, CLASSES[id].skills)).join("")}${
  group(portrait(look), look === "king" ? "Rei" : "Rainha", ["forge", "alchemy"])}</ul>`;

const filters = (): string => board !== "level" ? "" : `<div class="rail" role="group" aria-label="Filtrar por vocação">${[null, ...CLASS_IDS].map((id) =>
  toggle(id === cls, id ? CLASSES[id].name : "Todas", `class-${id ?? "all"}`, "class", id ? `data-cls="${id}"` : "", { size: "small" })).join("")}</div>`;

// ---------- classificação ----------
function line({ place, name, look, cls: hero, level, part, mine }: RankingRow): string {
  const what = hero ? CLASSES[hero].name : look === "king" ? "Rei" : "Rainha";
  return `<li${mine ? ' class="mine"' : ""}><b class="rank-place"${place <= 3 ? ` data-medal="${place}"` : ""}>${whole(place)}º</b>${portrait(hero ?? look)}
    <span class="who"><b>${name}</b><small>${what}</small></span>${mine ? '<span class="tag">Você</span>' : ""}
    ${bar(part, "--skill", `title="${Math.floor(part * 100)}% do caminho até o nível ${whole(level + 1)}"`)}<b class="level"><span class="unseen">nível </span>${whole(level)}</b></li>`;
}

/** Quem está além das linhas mostradas vê a sua no fim, separada. */
function ranks(page: Page | undefined): string {
  if (!page?.data) return page?.failed
    ? `${emptyState("O ranking não respondeu")}<p class="row again">${button("Tentar de novo", "again", "again")}</p>`
    : emptyState("Carregando…");
  const { rows, best } = page.data;
  if (!rows.length) return emptyState("Ninguém aqui ainda");
  return `<ol class="ranks">${rows.map(line).join("")}</ol>${best && best.place > RANKING_ROWS ? `<ol class="ranks far" aria-label="Você">${line(best)}</ol>` : ""}`;
}

function heading(page: Page | undefined): string {
  const best = page?.data?.best, owner = board === "level" || isWork(board) ? "" : ` · ${CLASSES[ownerOf(board)].name}`;
  return `<h2>${iconOf(board)} ${nameOf(board)}${owner}</h2>${best ? `<span class="tag">Você: ${whole(best.place)}º</span>` : ""}`;
}

const FRAME = `<section class="box">${screenTitle("Ranking")}<div class="in" data-part="index" data-scroll="boards"></div></section>
  <section class="box sheet"><header data-part="heading"></header><div class="filters" data-part="filters"></div><div class="fill" data-part="ranks"></div></section>`;

let look: "king" | "queen" = "king";
function draw(root: HTMLElement): void {
  const page = pages.get(keyOf());
  paintParts(root, FRAME, {
    index: index(look),
    heading: heading(page),
    filters: filters(),
    ranks: `<div class="in" tabindex="0" role="group" aria-label="Classificação" data-key="ranks" data-scroll="ranks-${keyOf()}">${ranks(page)}</div>`,
  });
}

export const rankingTab: Tab = {
  layout: "ranking",
  render(root, store) {
    ({ look } = store.view!.ruler!);
    void load(root);
    draw(root);
  },
  handle(action, data) {
    if (action === "again") pages.delete(keyOf());
    if (action === "class") cls = (data.cls as ClassId | undefined) ?? null;
    if (action !== "board") return;
    board = data.board as BoardId;
    cls = null;
    return { reveal: ".sheet" };
  },
};
