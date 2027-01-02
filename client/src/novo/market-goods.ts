// Mercado: nome e desenho do que se negocia, e a lista da esquerda com os filtros dela.
import { CLASS_IDS, CLASSES, PIECES, PLACE_IDS, placeOf, TIERS, type ClassId, type Kind, type Place, type Tier } from "../../../shared/catalog.js";
import { goodId, ownedGood, type Good, type GoodId, type MarketResponse } from "../../../shared/market.js";
import { MATERIAL_IDS, MATERIALS } from "../../../shared/materials.js";
import { POTION_IDS, POTIONS } from "../../../shared/potions.js";
import { MAX_PLUS } from "../../../shared/refine.js";
import type { GameView } from "../../../shared/view.js";
import { MAX_GRADE } from "../../../shared/work.js";
import { whole } from "./format.js";
import { flask } from "./icons.js";
import type { Page } from "./market-data.js";
import { PLACE_LABELS } from "./piece-filter.js";
import { potionIcon } from "./potion-info.js";
import { itemIcon, itemName } from "./slots.js";
import { button, emptyState, materialIcon, picker, tags, toggle } from "./ui.js";

/** Com raridade e refino, para avisos, perguntas e listas. */
export function goodName(good: Good): string {
  if (good.type === "piece") return itemName(good.kind, good.tier, good.plus);
  if (good.type === "material") return MATERIALS[good.material].name;
  return good.type === "elixir" ? `Elixir de Proteção ${good.grade}` : POTIONS[good.potion].name;
}
export function goodIcon(good: Good): string {
  if (good.type === "piece") return itemIcon(good.kind, good.tier);
  if (good.type === "material") return materialIcon(good.material);
  return good.type === "elixir" ? flask(null, "elixir", good.grade) : potionIcon(good.potion);
}

// ---------- o que a lista mostra ----------
const SHELVES = { items: "Itens", materials: "Materiais", potions: "Poções" } as const;
type Shelf = keyof typeof SHELVES;
const SHOWN = { all: "Todos", offers: "Com ofertas", owned: "Tenho" } as const;
type Shown = keyof typeof SHOWN;
/** A busca vê as 7 vocações: sem um limite, seriam quase 500 linhas a cada letra. */
const MAX_ROWS = 100;

/** Uma linha da lista. A peça tem uma só para todas as raridades e refinos. `find`: o nome sem acento nem maiúscula. */
interface Row { key: string; good: Good; name: string; find: string }
type Goods = MarketResponse["goods"];

const fold = (text: string): string => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/** A linha a que pertence: "piece:12:3:0" e "piece:12:0:2" são da "piece:12". */
const rowKey = (id: string): string => (id.startsWith("piece:") ? id.split(":", 2).join(":") : id);
const rowOf = (good: Good, name = goodName(good)): Row => ({ key: rowKey(goodId(good)), good, name, find: fold(name) });

const KINDS = PIECES.map((_, kind) => kind).sort((a, b) => PIECES[a].level - PIECES[b].level || PIECES[a].slot - PIECES[b].slot);
const ROWS: Readonly<Record<Shelf, readonly Row[]>> = {
  items: KINDS.map((kind) => rowOf({ type: "piece", kind, tier: 0, plus: 0 }, PIECES[kind].name)),
  materials: MATERIAL_IDS.map((material) => rowOf({ type: "material", material })),
  potions: [...Array.from({ length: MAX_GRADE }, (_, i) => rowOf({ type: "elixir", grade: i + 1 })), ...POTION_IDS.map((potion) => rowOf({ type: "potion", potion }))],
};

let shelf: Shelf = "items";
let shown: Shown = "all";
/** `undefined`: o jogador ainda não escolheu. Nulo: escolheu todas. */
let cls: ClassId | null | undefined;
let place: Place | null = null;
let query = "";

export function resetGoods(): void {
  shelf = "items";
  shown = "all";
  cls = undefined;
  place = null;
  query = "";
}
/** O campo da busca nasce vazio cada vez que a tela abre. */
export function clearQuery(): void {
  query = "";
}

/** Sem escolha, começa no primeiro herói do time; "Com ofertas" e "Tenho" mostram todas as vocações. */
const classShown = ({ team }: GameView): ClassId | null => (cls !== undefined ? cls : shown === "all" ? team[0] : null);

function fits({ good, find }: Row, view: GameView, words: readonly string[]): boolean {
  if (!words.every((word) => find.includes(word))) return false;
  if (good.type !== "piece") return true;
  const piece = PIECES[good.kind], wanted = words.length ? null : classShown(view);
  return (!wanted || piece.cls === wanted) && (!place || placeOf(piece.slot) === place);
}

const ownsKind = ({ bag, refined }: GameView, kind: Kind): boolean => bag[kind].some(Boolean) || refined.some((one) => one.kind === kind);
const owns = (view: GameView, good: Good): boolean => (good.type === "piece" ? ownsKind(view, good.kind) : ownedGood(view, good) > 0);

/** Ofertas abertas de cada linha, com as de todas as raridades e refinos somadas. */
function offersByRow(goods: Goods): Map<string, number> {
  const sums = new Map<string, number>();
  for (const [id, count] of Object.entries(goods)) sums.set(rowKey(id), (sums.get(rowKey(id)) ?? 0) + count!);
  return sums;
}

// ---------- desenho ----------
export const offersText = (count: number): string => `${whole(count)} ${count === 1 ? "oferta" : "ofertas"}`;

/** `mixed`: a lista junta vocações, então cada peça diz a sua. */
function rowButton({ key, good, name }: Row, offers: number, chosen: boolean, mixed: boolean): string {
  const level = good.type === "piece" ? `<small>${mixed ? `${CLASSES[PIECES[good.kind].cls].name} · ` : ""}Nível ${PIECES[good.kind].level}</small>` : "";
  return `<li>${toggle(chosen, `${goodIcon(good)}<span class="what"><b>${name}</b>${level}</span>${offers ? `<span class="tag">${offersText(offers)}</span>` : ""}`, `good-${key}`, "good", `data-good="${goodId(good)}"`)}</li>`;
}

/** Ainda sem resposta: espera ou oferece outra tentativa. */
export const waitingState = (page: Page<unknown> | undefined): string => page?.failed
  ? `${emptyState("O mercado não respondeu")}<p class="row again">${button("Tentar de novo", "again", "again")}</p>`
  : emptyState("Carregando…");

/** As linhas antigas continuam na tela quando a atualização falha: aqui fica o aviso. */
export const lateNotice = (page: Page<unknown> | undefined): string => page?.failed && page.data
  ? `<span class="row late"><span class="missing">O mercado não respondeu</span>${button("Tentar de novo", "again", "again", { size: "small" })}</span>` : "";

const nothing = (): string => emptyState(query && shown === "all" && !(shelf === "items" && place) ? "Nada com esse nome" : query ? "Nada com esse filtro" : { all: "Nada com esse filtro", offers: "Nenhuma oferta aberta", owned: "Você não tem nenhum" }[shown]);

export function goodsList(view: GameView, page: Page<MarketResponse> | undefined, current: Good | null): string {
  if (shown === "offers" && !page?.data) return waitingState(page);
  const offers = offersByRow(page?.data?.goods ?? {}), words = fold(query).split(/\s+/).filter(Boolean);
  const rows = ROWS[shelf].filter((row) => fits(row, view, words) && (shown === "all" || (shown === "offers" ? offers.has(row.key) : owns(view, row.good))));
  if (!rows.length) return nothing();
  const open = current && rowKey(goodId(current));
  return `<ul class="goods" data-scroll="goods-${shelf}-${shown}-${classShown(view)}-${place}-${fold(query).replace(/[^a-z0-9]/g, "-")}">${rows.slice(0, MAX_ROWS).map((row) => rowButton(row, offers.get(row.key) ?? 0, row.key === open, !!query || !classShown(view))).join("")}</ul>
    ${rows.length > MAX_ROWS ? tags(`Mostrando ${MAX_ROWS} de ${whole(rows.length)}`) : ""}`;
}

const rail = <T extends string>(label: string, names: Readonly<Record<T, string>>, now: T, action: string, small = false): string =>
  `<div class="rail" role="group" aria-label="${label}">${(Object.keys(names) as T[]).map((id) => toggle(id === now, names[id], `${action}-${id}`, action, `data-id="${id}"`, small ? { size: "small" } : {})).join("")}</div>`;

export const shelfRail = (): string => rail("O que negociar", SHELVES, shelf, "shelf");
/** Na busca a vocação não conta, então o filtro dela some. */
export function goodsFilters(view: GameView): string {
  const pickers = shelf !== "items" ? "" : `<div class="row">${query ? "" : picker("filter-cls", "Vocação", classShown(view), CLASS_IDS.map((id) => [id, CLASSES[id].name]))}${
    picker("filter-place", "Espaço", place, PLACE_IDS.map((id) => [id, PLACE_LABELS[id]]))}</div>`;
  return rail("Mostrar", SHOWN, shown, "shown", true) + pickers;
}

// ---------- ações ----------
/** Devolve se a ação era da lista. */
export function handleGoods(action: string, data: DOMStringMap): boolean {
  if (action === "shelf") shelf = data.id as Shelf;
  else if (action === "shown") shown = data.id as Shown;
  else return false;
  return true;
}
export function typeGoods(key: string, value: string): boolean {
  if (key === "find") query = value.trim();
  else if (key === "filter-cls") cls = (value || null) as ClassId | null;
  else if (key === "filter-place") place = (value || null) as Place | null;
  else return false;
  return true;
}

// ---------- qual raridade e refino abrir ----------
type Piece = Extract<Good, { type: "piece" }>;
const PLUSES = Array.from({ length: MAX_PLUS + 1 }, (_, plus) => plus);
const TIER_IDS = TIERS.map((_, tier) => tier as Tier);
/** Ofertas da peça em uma raridade, somando os refinos. */
export const offersOfTier = (goods: Goods, kind: Kind, tier: Tier): number => PLUSES.reduce((sum, plus) => sum + offersOf(goods, { type: "piece", kind, tier, plus }), 0);
export const offersOf = (goods: Goods, good: Good): number => goods[goodId(good) as GoodId] ?? 0;

/** A raridade mais baixa com ofertas; senão, a mais alta que o jogador tem; senão, a que já estava aberta. Nela, o refino mais baixo que serve.
 * Em "Tenho" o que o jogador tem vem primeiro. */
export function pickStack(view: GameView, goods: Goods, kind: Kind, before: Tier): Piece {
  const stack = (tier: Tier, fitting: (good: Piece) => boolean): Piece | undefined => PLUSES.map((plus): Piece => ({ type: "piece", kind, tier, plus })).find(fitting);
  const first = (tiers: readonly Tier[], fitting: (good: Piece) => boolean): Piece | undefined => tiers.map((tier) => stack(tier, fitting)).find(Boolean);
  const offered = (): Piece | undefined => first(TIER_IDS, (good) => offersOf(goods, good) > 0), owned = (): Piece | undefined => first(TIER_IDS.toReversed(), (good) => ownedGood(view, good) > 0);
  return (shown === "owned" ? owned() ?? offered() : offered() ?? owned()) ?? { type: "piece", kind, tier: before, plus: 0 };
}
