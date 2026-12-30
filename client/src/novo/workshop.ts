// O que a Forja e a Alquimia têm em comum: a skill do rei e a receita. E a fila da Alquimia, com o tempo correndo.
import { PIECES } from "../../../shared/catalog.js";
import { extractElement, MATERIALS, type MaterialId } from "../../../shared/materials.js";
import { HUNTS, type HuntDef } from "../../../shared/dungeons.js";
import { POTIONS } from "../../../shared/potions.js";
import { bestLevel, type Order, type PieceOrder, type Workshop } from "../../../shared/state.js";
import { LOT_DOSES, MAX_COUNT, MAX_ORDERS, missingFor, pieceRecipe, recipeOf, workCost, type Recipe } from "../../../shared/work.js";
import type { GameView } from "../../../shared/view.js";
import { duration, percent, whole } from "./format.js";
import { bonusOf } from "../../../shared/buildings.js";
import { art, flask } from "./icons.js";
import { potionIcon } from "./potion-info.js";
import type { Store } from "./store.js";
import { itemName } from "./slots.js";
import { bar, materialIcon, pay, say, send, stepper, emptyState, tags } from "./ui.js";

export const SHOPS: Readonly<Record<Workshop, { name: string; at: string }>> = {
  forge: { name: "Forja", at: "na forja" },
  alchemy: { name: "Alquimia", at: "na alquimia" },
};
type Making = Order | PieceOrder;
const placeOf = (making: Making): Workshop => ("kind" in making ? "forge" : "alchemy");
const recipeFor = (making: Making): Recipe => ("kind" in making ? pieceRecipe(making.kind, making.tier) : recipeOf(making));

const orderName = (making: Making): string => ("potion" in making ? POTIONS[making.potion].name : "grade" in making ? `Elixir de Proteção, grau ${making.grade}` : itemName(making.kind, making.tier));
const orderIcon = (order: Order): string => ("potion" in order ? `<span class="slot" data-potion="${order.potion}">${potionIcon(order.potion)}</span>`
  : `<span class="slot" data-elixir="${order.grade}">${flask(null, "elixir", order.grade)}</span>`);
/** Ex.: "3 peças", "20 doses" ou "2 poções". */
const amountOf = (order: Making): string => ("potion" in order ? `${whole(order.count)} ${order.count === 1 ? "poção" : "poções"}` : "grade" in order ? `${whole(order.count * LOT_DOSES)} doses` : `${whole(order.count)} ${order.count === 1 ? "peça" : "peças"}`);

/** O lugar onde há trabalho correndo agora. Só a Alquimia leva tempo. */
export const busyAt = ({ work }: GameView): Workshop | null => (work.queue.length ? "alchemy" : null);

// ---------- relógio ----------
let seen: GameView | null = null;
let seenAt = 0;
let asked: GameView | null = null;

/** Segundos que faltam na unidade que está sendo feita, contando desde a última resposta do servidor. */
function secondsLeft(view: GameView): number {
  if (seen !== view) [seen, seenAt] = [view, Date.now()];
  const { queue, elapsed } = view.work;
  return Math.max(0, recipeOf(queue[0]).seconds - (elapsed + Date.now() - seenAt) / 1000);
}

const clock = (seconds: number): string => (seconds >= 3600 ? duration(seconds) : `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`);

/** Atualiza só o relógio, sem redesenhar os botões. Quando a unidade termina, pede o resultado ao servidor. */
export function tickWork(store: Store): void {
  const { view, status } = store;
  if (!view || !busyAt(view)) return;
  const left = secondsLeft(view);
  const { seconds } = recipeOf(view.work.queue[0]);
  document.querySelectorAll<HTMLElement>("[data-clock]").forEach((el) => { el.textContent = clock(Math.ceil(left)); });
  document.querySelectorAll<HTMLElement>("[data-progress]").forEach((el) => el.style.setProperty("--v", `${100 * (1 - left / seconds)}%`));
  if (left > 0 || status !== "ready" || asked === view) return;
  asked = view;
  void store.sync();
}

/** O que o rei faz agora, com o relógio. */
export function workLine(view: GameView): string {
  const [current] = view.work.queue;
  if (!current) return "Livre";
  return `${orderName(current)} · <span data-clock>${clock(Math.ceil(secondsLeft(view)))}</span>`;
}

// ---------- quadros ----------
function queueRow(order: Order, index: number): string {
  const { seconds } = recipeOf(order);
  const what = "potion" in order ? `data-id="${order.potion}"` : `data-grade="${order.grade}"`;
  const running = index === 0;
  const time = running ? `<small>Próxima em <b data-clock></b></small>${bar(0, "--gold", "data-progress")}` : `<small class="mut">${duration(seconds * order.count)}</small>`;
  return `<li class="${running ? "running" : ""}">${orderIcon(order)}<div><b>${orderName(order)}</b><small class="mut">${amountOf(order)}</small>${time}</div>
    <button class="btn sm" data-key="cancel-${index}" data-do="cancel" data-index="${index}" ${what} aria-label="Cancelar ${orderName(order)}">Cancelar</button></li>`;
}

export const boardTitle = (view: GameView, place: Workshop): string => `${SHOPS[place].name}, nível ${view.work.skills[place].level}`;

/** O nível do rei naquele lugar e quanto falta para o próximo. */
export function skillBar(view: GameView, place: Workshop): string {
  const { level, points } = view.work.skills[place];
  const need = workCost(level);
  return `<div class="tile skill ${busyAt(view) === place ? "running" : ""}"><div class="row apart"><h3 title="Só sobe fazendo itens aqui">Habilidade ${view.ruler!.look === "queen" ? "da rainha" : "do rei"}</h3><b>${level}</b></div>
      <div class="progress">${bar(points / need, "--skill")}<small><b>${Math.floor((100 * points) / need)}%</b> · ${whole(points)} de ${whole(need)}</small></div></div>`;
}

export function queueBoard({ work: { queue } }: GameView): string {
  return `<div class="row apart"><h3>Fila</h3><small>${queue.length} de ${MAX_ORDERS}</small></div>
    ${queue.length ? `<ul class="queue" data-scroll="queue">${queue.map(queueRow).join("")}</ul>` : emptyState("Nada na fila")}`;
}

/** O extrato cai onde há monstros do elemento. Os outros, onde a masmorra diz. */
function gives(hunt: HuntDef, id: MaterialId): boolean {
  const element = extractElement(id);
  return element ? hunt.wings.some(([, one]) => one === element) : hunt.materials.includes(id);
}

export const huntsWith = (id: MaterialId): HuntDef[] => HUNTS.filter((hunt) => gives(hunt, id));

let count = 1;
export const resetCount = (): void => { count = 1; };
export const typeCount = (value: string): void => { count = Math.max(1, Math.min(MAX_COUNT, Math.floor(Number(value)) || 1)); };

function mostOf(view: GameView, order: Making): number {
  const recipe = recipeFor(order);
  const limits = Object.entries(recipe.materials).map(([id, need]) => Math.floor(view.materials[id as MaterialId] / need));
  return Math.max(0, Math.min(MAX_COUNT, Math.floor(view.gold / recipe.gold), ...limits));
}

/** Nível que o item exige e nenhum herói tem ainda. */
function tooHigh(view: GameView, order: Making): string | null {
  const level = "kind" in order ? PIECES[order.kind].level : 1;
  return level > bestLevel(view) ? `Precisa de um herói no nível ${level}.` : null;
}

/** Um quadrado por custo: ícone, nome e "tem / precisa". Vermelho se não der. `card`: atributo que abre a janelinha do item. */
export function costTile(icon: string, name: string, have: number, need: number, card = "", amount = `${whole(have)} / ${whole(need)}`): string {
  return `<li class="${have < need ? "short" : ""}" ${card}>${icon}<span>${name}</span><b>${amount}</b></li>`;
}

/** O ouro mostra só o preço: quanto o jogador tem já aparece no alto da tela. */
export const goldTile = (have: number, need: number): string => costTile(art("gold"), "Ouro", have, need, "", whole(need));

/** Custo, pontos, tempo na Alquimia e o botão de fazer. */
export function recipeSheet(view: GameView, order: Making, label: string, frame = (body: string): string => body): string {
  const recipe = recipeFor(order);
  const place = placeOf(order);
  const time = "kind" in order ? "Dá" : `Leva <b>${duration(recipeOf(order).seconds * count)}</b> e dá`;
  const { level } = view.work.skills[place];
  const closed = "potion" in order ? POTIONS[order.potion].closed : undefined;
  const missing = closed ?? tooHigh(view, order) ?? (level < recipe.level ? `Precisa de nível ${recipe.level} ${SHOPS[place].at}. Você está no nível ${level}.` : missingFor(view, recipe, count));
  const most = closed ? 0 : mostOf(view, order);
  const materials = Object.entries(recipe.materials) as [MaterialId, number][];
  return `${frame(`<ul class="cost">${materials.map(([id, need]) => costTile(materialIcon(id), MATERIALS[id].name, view.materials[id], need * count, `data-material="${id}"`)).join("")}${goldTile(view.gold, recipe.gold * count)}</ul>
    <p>${time} <b>${whole(recipe.points * count)}</b> pontos ${SHOPS[place].at}.</p>
    ${place === "alchemy" ? tags(`Chance de sair em dobro: ${percent(bonusOf(view, "alchemy"))}`) : ""}
    <div class="row"><label for="make-count">${label}</label>${stepper("make-count", "make", count, MAX_COUNT)}
      <button class="btn" data-key="most" data-do="most" data-most="${most}" ${most > 1 ? "" : "disabled"}>Máximo</button></div>`)}
    <div class="row"><button class="btn go" data-key="make-go" data-do="make" ${missing ? "disabled" : ""}>${art(place, true)}Criar</button><span class="missing">${missing ?? ""}</span></div>`;
}

/** Ações da fila e da receita. Devolve se cuidou da ação. */
export async function handleWork(action: string, data: DOMStringMap, order: Making, store: Store): Promise<boolean> {
  if (action === "most") count = Number(data.most);
  else if (action === "less" || action === "more") typeCount(String(count + (action === "more" ? 1 : -1)));
  else if (action === "make") {
    const wanted = { ...order, count };
    const now = placeOf(order) === "forge";
    if (await pay(store, "make", now ? "/forge" : "/brew", wanted)) {
      say(`${now ? "Pronto" : "Na fila"}: ${amountOf(wanted)} de ${orderName(wanted)}.`, "good");
      count = 1;
    }
  } else if (action === "cancel") {
    const { index, grade, id } = data;
    const target = id ? { potion: id } : { grade: Number(grade) };
    if (await send(store, "/cancel", { index: Number(index), ...target })) say("Pedido cancelado. O material e o ouro do que faltava voltaram.", "good");
  } else return false;
  return true;
}
