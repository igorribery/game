// O que a Forja e a Alquimia têm em comum: a skill do rei, a fila, a receita e o tempo correndo.
import { PIECES } from "../../../shared/catalog.js";
import { extractElement, MATERIALS, type MaterialId } from "../../../shared/materials.js";
import { HUNTS, type HuntDef } from "../../../shared/dungeons.js";
import { POTIONS } from "../../../shared/potions.js";
import { bestLevel, type Order, type Workshop } from "../../../shared/state.js";
import { LOT_DOSES, MAX_COUNT, MAX_ORDERS, missingFor, recipeOf, workCost, workshopOf } from "../../../shared/work.js";
import type { GameView } from "../../../shared/view.js";
import { duration, whole } from "./format.js";
import { art, flask } from "./icons.js";
import { potionIcon } from "./potion-info.js";
import type { Store } from "./store.js";
import { itemName, stillSlot } from "./slots.js";
import { bar, materialIcon, say, send } from "./ui.js";

export const SHOPS: Readonly<Record<Workshop, { name: string; at: string; to: string }>> = {
  forge: { name: "Forja", at: "na forja", to: "para a forja" },
  alchemy: { name: "Alquimia", at: "na alquimia", to: "para a alquimia" },
};

export const orderName = (order: Order): string => ("potion" in order ? POTIONS[order.potion].name : "grade" in order ? `Elixir de Proteção, grau ${order.grade}` : itemName(order.kind, order.tier));
const orderIcon = (order: Order): string => ("potion" in order ? `<span class="slot" data-potion="${order.potion}">${potionIcon(order.potion)}</span>`
  : "grade" in order ? `<span class="slot" data-elixir="${order.grade}">${flask(null, "elixir", order.grade)}</span>` : stillSlot(order.kind, order.tier));
/** Ex.: "3 peças", "20 doses" ou "2 poções". */
const amountOf = (order: Order): string => ("potion" in order ? `${whole(order.count)} ${order.count === 1 ? "poção" : "poções"}` : "grade" in order ? `${whole(order.count * LOT_DOSES)} doses` : `${whole(order.count)} ${order.count === 1 ? "peça" : "peças"}`);

const rulerTitle = (view: GameView): string => (view.ruler!.look === "queen" ? "A rainha" : "O rei");
/** O lugar onde há trabalho sendo feito agora. */
export const busyAt = ({ work }: GameView): Workshop | null => (work.queues[work.place].length ? work.place : null);

// ---------- relógio ----------
let seen: GameView | null = null;
let seenAt = 0;
let asked: GameView | null = null;

/** Segundos que faltam na unidade que está sendo feita, contando desde a última resposta do servidor. */
function secondsLeft(view: GameView): number {
  if (seen !== view) [seen, seenAt] = [view, Date.now()];
  const { place, queues, elapsed } = view.work;
  return Math.max(0, recipeOf(queues[place][0]).seconds - (elapsed[place] + Date.now() - seenAt) / 1000);
}

const clock = (seconds: number): string => (seconds >= 3600 ? duration(seconds) : `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`);

/** Atualiza só o relógio, sem redesenhar os botões. Quando a unidade termina, pede o resultado ao servidor. */
export function tickWork(store: Store): void {
  const { view, status } = store;
  if (!view || !busyAt(view)) return;
  const left = secondsLeft(view);
  const { seconds } = recipeOf(view.work.queues[view.work.place][0]);
  document.querySelectorAll<HTMLElement>("[data-clock]").forEach((el) => { el.textContent = clock(Math.ceil(left)); });
  document.querySelectorAll<HTMLElement>("[data-progress]").forEach((el) => el.style.setProperty("--v", `${100 * (1 - left / seconds)}%`));
  if (left > 0 || status !== "ready" || asked === view) return;
  asked = view;
  void store.sync();
}

/** O que o rei faz agora, com o relógio. */
export function workLine(view: GameView): string {
  const place = busyAt(view);
  if (!place) return "Sem trabalho";
  const [current] = view.work.queues[place];
  return `${orderName(current)} · <span data-clock>${clock(Math.ceil(secondsLeft(view)))}</span>`;
}

// ---------- quadros ----------
function queueRow(order: Order, index: number, place: Workshop, running: boolean): string {
  const { seconds } = recipeOf(order);
  const what = "potion" in order ? `data-id="${order.potion}"` : "grade" in order ? `data-grade="${order.grade}"` : `data-kind="${order.kind}" data-tier="${order.tier}"`;
  const time = running && index === 0 ? `<small>Próxima em <b data-clock></b></small>${bar(0, "--gold", "data-progress")}` : `<small class="mut">${duration(seconds * order.count)}</small>`;
  return `<li class="${running && index === 0 ? "running" : ""}">${orderIcon(order)}<div><b>${orderName(order)}</b><small class="mut">${amountOf(order)}</small>${time}</div>
    <button class="btn sm" data-key="cancel-${index}" data-do="cancel" data-place="${place}" data-index="${index}" ${what} aria-label="Cancelar ${orderName(order)}">Cancelar</button></li>`;
}

/** Onde o rei está. */
function placeNote(view: GameView, place: Workshop): string {
  const busy = busyAt(view);
  if (!busy) return `${rulerTitle(view)} está sem trabalho.`;
  return busy === place ? `${rulerTitle(view)} está trabalhando aqui.` : `${rulerTitle(view)} está ${SHOPS[busy].at}. Esta fila espera.`;
}

export const boardTitle = (view: GameView, place: Workshop): string => `${SHOPS[place].name}, nível ${view.work.skills[place].level}`;

/** O nível do rei naquele lugar e quanto falta para o próximo. */
export function skillBar(view: GameView, place: Workshop): string {
  const { level, points } = view.work.skills[place];
  const need = workCost(level);
  const busy = busyAt(view);
  return `<div class="tile skill ${busy === place ? "running" : ""}"><div class="row apart"><h3 title="Só sobe fazendo itens aqui">Habilidade ${view.ruler!.look === "queen" ? "da rainha" : "do rei"}</h3><b>${level}</b></div>
      <div class="progress">${bar(points / need, "--skill")}<small><b>${Math.floor((100 * points) / need)}%</b> · ${whole(points)} de ${whole(need)}</small></div></div>`;
}

/** A skill do lugar, onde o rei está e a fila. */
export const workBoard = (view: GameView, place: Workshop): string => skillBar(view, place) + queueBoard(view, place);

export function queueBoard(view: GameView, place: Workshop): string {
  const queue = view.work.queues[place];
  const busy = busyAt(view);
  return `<div class="row apart"><h3>Fila</h3><small>${queue.length} de ${MAX_ORDERS}</small></div><p>${placeNote(view, place)}</p>
    ${busy && busy !== place && queue.length ? `<button class="btn go wide" data-key="work-here" data-do="work" data-place="${place}">Trabalhar aqui agora</button>` : ""}
    ${queue.length ? `<ul class="queue" data-scroll="queue">${queue.map((order, i) => queueRow(order, i, place, busy === place)).join("")}</ul>` : '<p class="mut" title="O material e o ouro saem quando você manda fazer">Nada na fila.</p>'}`;
}

/** O extrato cai onde há monstros do elemento. Os outros, onde a masmorra diz. */
function gives(hunt: HuntDef, id: MaterialId): boolean {
  const element = extractElement(id);
  return element ? hunt.wings.some(([, one]) => one === element) : hunt.materials.includes(id);
}

/** Masmorras abertas que soltam o material. */
export function sourcesOf(view: GameView, id: MaterialId): string {
  const open = HUNTS.filter((hunt) => gives(hunt, id) && hunt.level <= bestLevel(view));
  if (open.length) return `Cai em: ${open.map((hunt) => hunt.name).join(", ")}.`;
  const next = HUNTS.find((hunt) => gives(hunt, id))!;
  return `Cai em ${next.name}, a partir do nível ${next.level}.`;
}

let count = 1;
export const resetCount = (): void => { count = 1; };
export const typeCount = (value: string): void => { count = Math.max(1, Math.min(MAX_COUNT, Math.floor(Number(value)) || 1)); };

function mostOf(view: GameView, order: Order): number {
  const recipe = recipeOf(order);
  const limits = Object.entries(recipe.materials).map(([id, need]) => Math.floor(view.materials[id as MaterialId] / need));
  return Math.max(0, Math.min(MAX_COUNT, Math.floor(view.gold / recipe.gold), ...limits));
}

/** Nível que o item exige e nenhum herói tem ainda. */
function tooHigh(view: GameView, order: Order): string | null {
  const level = "kind" in order ? PIECES[order.kind].level : 1;
  return level > bestLevel(view) ? `Precisa de um herói no nível ${level}.` : null;
}

/** Um quadrado por custo: ícone, nome e "tem / precisa". Vermelho se não der. `card`: atributo que abre a janelinha do item. */
export function costTile(icon: string, name: string, have: number, need: number, card = "", amount = `${whole(have)} / ${whole(need)}`): string {
  return `<li class="${have < need ? "short" : ""}" ${card}>${icon}<span>${name}</span><b>${amount}</b></li>`;
}

/** O ouro mostra só o preço: quanto o jogador tem já aparece no alto da tela. */
export const goldTile = (have: number, need: number): string => costTile(art("gold"), "Ouro", have, need, "", whole(need));

/** Custo, onde o material cai, tempo e o botão de fazer. */
export function recipeSheet(view: GameView, order: Order, label: string, frame = (body: string): string => body): string {
  const recipe = recipeOf(order);
  const place = workshopOf(order);
  const { level } = view.work.skills[place];
  const closed = "potion" in order ? POTIONS[order.potion].closed : undefined;
  const missing = closed ?? tooHigh(view, order) ?? (level < recipe.level ? `Precisa de nível ${recipe.level} ${SHOPS[place].at}. Você está no nível ${level}.` : missingFor(view, recipe, count));
  const most = closed ? 0 : mostOf(view, order);
  const materials = Object.entries(recipe.materials) as [MaterialId, number][];
  return `${frame(`<ul class="cost">${materials.map(([id, need]) => costTile(materialIcon(id), MATERIALS[id].name, view.materials[id], need * count, `data-material="${id}"`)).join("")}${goldTile(view.gold, recipe.gold * count)}</ul>
    <p>Leva <b>${duration(recipe.seconds * count)}</b> e dá <b>${whole(recipe.points * count)}</b> pontos ${SHOPS[place].at}.</p>
    <div class="row"><label for="make-count">${label}</label><input id="make-count" class="count" data-key="make" type="number" inputmode="numeric" min="1" max="${MAX_COUNT}" value="${count}">
      <button class="btn" data-key="most" data-do="most" data-most="${most}" ${most > 1 ? "" : "disabled"}>Máximo</button></div>`)}
    <div class="row"><button class="btn go" data-key="make-go" data-do="make" ${missing ? "disabled" : ""}>${art(place, true)}Fazer</button><span class="missing">${missing ?? ""}</span></div>`;
}

/** Ações da fila e da receita. Devolve se cuidou da ação. */
export async function handleWork(action: string, data: DOMStringMap, order: Order, store: Store): Promise<boolean> {
  if (action === "most") count = Number(data.most);
  else if (action === "make") {
    const place = workshopOf(order);
    const away = busyAt(store.view!);
    const wanted = { ...order, count };
    if (await send(store, place === "forge" ? "/forge" : "/brew", wanted)) {
      say(`Na fila: ${amountOf(wanted)} de ${orderName(wanted)}.${away && away !== place ? ` O trabalho ${SHOPS[away].at} vem primeiro.` : ""}`, "good");
      count = 1;
    }
  } else if (action === "cancel") {
    const { place, index, kind, tier, grade, id } = data;
    const target = place === "forge" ? { kind: Number(kind), tier: Number(tier) } : id ? { potion: id } : { grade: Number(grade) };
    if (await send(store, "/cancel", { place, index: Number(index), ...target })) say("Pedido cancelado. O material e o ouro do que faltava voltaram.", "good");
  } else if (action === "work") {
    const place = data.place as Workshop;
    if (await send(store, "/work", { place })) say(`${rulerTitle(store.view!)} foi ${SHOPS[place].to}.`, "good");
  } else return false;
  return true;
}
