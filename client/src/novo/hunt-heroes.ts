// Quadro de cada herói na Caçada: vida, XP, as habilidades com a recarga delas e as poções em efeito.
import { choiceInfo, choicesOf, isPassive, type ChoiceId } from "../../../shared/abilities.js";
import { life, xpToNext } from "../../../shared/balance.js";
import { CLASSES, type ClassId } from "../../../shared/catalog.js";
import { toFighter, type Activity, type Hero } from "../../../shared/state.js";
import type { Lives, Shown } from "./battle.js";
import { whole } from "./format.js";
import { abilityIcon } from "./icons.js";
import { buffRow } from "./potion-info.js";
import { bar, portrait, button } from "./ui.js";

const READY = "Pronta";

function kitItem(id: ChoiceId, look: string, note: string, more = ""): string {
  const { name, about } = choiceInfo(id);
  return `<li class="${look}" title="${name}: ${about}" ${more}>${abilityIcon(id)}<span><b>${name}</b><small>${note}</small></span></li>`;
}

/** As levadas primeiro, na ordem dos lugares, depois as que ficaram. A passiva não recarrega: a luta só conta as outras. */
function kit({ cls, abilities }: Hero, training: boolean): string {
  const cast = abilities.filter((id) => !isPassive(id));
  const taken = (id: ChoiceId): string => (isPassive(id) ? kitItem(id, "on", "Passiva") : kitItem(id, "on", training ? "Escolhida" : READY, `data-slot="${cast.indexOf(id)}"`));
  const left = choicesOf(cls).filter((id) => !abilities.includes(id));
  return `<ul class="kit" aria-label="Habilidades de ${CLASSES[cls].name}">${abilities.map(taken).join("")}
    ${left.map((id) => kitItem(id, "off", "Não levada")).join("")}</ul>`;
}

/** A vida e as recargas entram depois, em `showHeroes`: elas mudam junto com a luta. */
/** O número da posição e os botões que trocam o herói de lugar. Sozinho no time, não há o que trocar. */
function place({ cls }: Hero, rank: number, size: number, stacked: boolean): string {
  if (size < 2) return "";
  const move = (step: number, label: string, arrow: string): string => {
    const edge = rank + step < 0 || rank + step >= size;
    return button(arrow, `move-${cls}-${step}`, "move", { size: "small", off: edge, attrs: `data-cls="${cls}" data-step="${step}" aria-label="${label}: ${CLASSES[cls].name}"${edge ? " data-edge" : ""}` });
  };
  const back = move(1, "Mover para trás", stacked ? "▼" : "▶"), ahead = move(-1, "Mover para a frente", stacked ? "▲" : "◀");
  return `<div class="place"><small data-wait></small><b title="${rank ? `${rank + 1}º da fila` : "Vai na frente"}">${rank + 1}º</b>${ahead}${back}</div>`;
}

export function heroCard(hero: Hero, activity: Activity, rank: number, size: number, stacked: boolean): string {
  const { cls, level, xp } = hero;
  const away = activity !== "dungeon";
  return `<div class="m" data-hero="${cls}" data-total="${life(toFighter(hero))}" ${size > 1 ? 'draggable="true" title="Arraste para trocar de lugar"' : ""}>${portrait(cls)}<div><div class="row apart"><span><b>${CLASSES[cls].name}</b> <small>Nível ${level}</small></span>${place(hero, rank, size, stacked)}</div>
    ${away ? "" : bar(1, "--good", "data-life")}${bar(xp / xpToNext(level), "--xp", "data-xp")}<small class="mut" data-vital>${activity === "training" ? "Treinando na vila" : activity === "idle" ? "Parado na vila" : ""}</small></div>${kit(hero, away)}${buffRow(hero)}</div>`;
}

export function writeText(target: HTMLElement | null, text: string): void {
  if (target && target.textContent !== text) target.textContent = text;
}

function showWaits(card: HTMLElement, waits: readonly number[]): void {
  for (const item of card.querySelectorAll<HTMLElement>("[data-slot]")) {
    const wait = Math.ceil(waits[Number(item.dataset.slot)] ?? 0);
    item.classList.toggle("charging", wait > 0);
    writeText(item.querySelector("small"), wait > 0 ? `${wait}\u00a0s` : READY);
  }
}

/** Desliga as trocas enquanto o intervalo corre e mostra quanto falta. */
export function showOrderWait(root: HTMLElement, ms: number): void {
  const seconds = Math.ceil(ms / 1000);
  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-do="move"]:not([data-edge])')) button.setAttribute("aria-disabled", String(seconds > 0));
  for (const note of root.querySelectorAll<HTMLElement>("[data-wait]")) writeText(note, seconds > 0 ? `troca em ${seconds}\u00a0s` : "");
}

/** Arrastar um herói sobre outro troca os dois de lugar. */
export function followDrag(root: HTMLElement, swap: (from: ClassId, to: ClassId) => void): void {
  let dragged: ClassId | null = null;
  const cardOf = (event: Event): HTMLElement | null => ((event.target as Node).nodeType === 3 ? (event.target as Node).parentElement : (event.target as Element))?.closest?.<HTMLElement>("[data-hero]") ?? null;
  root.addEventListener("dragstart", (event) => {
    dragged = (cardOf(event)?.dataset.hero as ClassId) ?? null;
    if (dragged) event.dataTransfer?.setData("text/plain", dragged);
  });
  root.addEventListener("dragover", (event) => {
    if (dragged && cardOf(event)) event.preventDefault();
  });
  root.addEventListener("drop", (event) => {
    const target = cardOf(event)?.dataset.hero as ClassId | undefined;
    event.preventDefault();
    if (dragged && target && target !== dragged) swap(dragged, target);
    dragged = null;
  });
  root.addEventListener("dragend", () => {
    dragged = null;
  });
}

/** Só mexe no que mudou. Sem a luta desenhada não há `waits`. */
export function showHeroes(root: HTMLElement, lives: Lives, waits: Shown["waits"] = {}): void {
  for (const card of root.querySelectorAll<HTMLElement>("[data-hero]")) {
    const cls = card.dataset.hero as ClassId;
    const part = lives[cls] ?? 1;
    const total = Number(card.dataset.total);
    card.classList.toggle("fallen", part <= 0);
    card.querySelector<HTMLElement>("[data-life]")?.style.setProperty("--v", `${Math.ceil(part * 100)}%`);
    writeText(card.querySelector("[data-vital]"), part > 0 ? `Vida ${whole(Math.min(total, Math.ceil(total * part)))} de ${whole(total)}` : "Caiu");
    showWaits(card, waits[cls] ?? []);
  }
}
