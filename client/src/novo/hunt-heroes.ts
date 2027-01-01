// Quadro de cada herói na Caçada: vida, XP, as habilidades com a recarga delas e as poções em efeito.
import { choiceInfo, choicesOf, isPassive, type AbilityId, type ChoiceId } from "../../../shared/abilities.js";
import { life, xpToNext } from "../../../shared/balance.js";
import { CLASSES, type ClassId } from "../../../shared/catalog.js";
import { chosenAbilities, toFighter, type Activity, type Hero } from "../../../shared/state.js";
import { isPicked } from "./abilities.js";
import type { Lives, Mutes, Recharges, Shown } from "./battle.js";
import { whole } from "./format.js";
import { abilityIcon } from "./icons.js";
import { buffRow } from "./potion-info.js";
import { bar, portrait, button } from "./ui.js";

const READY = "Pronta";

/** `data-note`: o texto de quando ela não está recarregando. A passiva não recarrega. */
const kitItem = (cls: ClassId, id: ChoiceId, look: string, note: string): string =>
  `<li class="${look}"><button type="button" data-key="kit-${cls}-${id}" data-do="kit" data-kit="${cls}:${id}" data-cls="${cls}" data-ability="${id}" aria-pressed="${isPicked(cls, id)}"${isPassive(id) ? "" : ` data-note="${note}"`}>${abilityIcon(id)}<span><b>${choiceInfo(id).name}</b><small>${note}</small></span></button></li>`;

/** As levadas primeiro, na ordem dos lugares, depois as que ficaram. Quem entra ou sai na próxima luta fica marcada. */
function kit(hero: Hero, away: boolean): string {
  const { cls, abilities } = hero;
  const chosen = chosenAbilities(hero);
  const taken = (id: ChoiceId): string => (chosen.includes(id)
    ? kitItem(cls, id, "on", isPassive(id) ? "Passiva" : away ? "Escolhida" : READY) : kitItem(cls, id, "on leaving", "Sai na próxima luta"));
  const left = (id: ChoiceId): string => (chosen.includes(id) ? kitItem(cls, id, "off coming", "Entra na próxima luta") : kitItem(cls, id, "off", "Não levada"));
  return `<ul class="kit" aria-label="Habilidades de ${CLASSES[cls].name}">${abilities.map(taken).join("")}
    ${choicesOf(cls).filter((id) => !abilities.includes(id)).map(left).join("")}<li class="muted-tag" data-muted hidden>Silenciado</li></ul>`;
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

/** Silenciado, o herói só bate: as que ele levou para a luta ficam com um X. */
function markSilenced(item: HTMLElement, silenced: boolean): void {
  if (item.classList.contains("silenced") === silenced) return;
  item.classList.toggle("silenced", silenced);
  if (silenced) item.setAttribute("aria-label", `${choiceInfo(item.dataset.ability as ChoiceId).name}, silenciada`);
  else item.removeAttribute("aria-label");
}

function showWaits(card: HTMLElement, waits: Recharges, mute: number): void {
  const fighting = Object.keys(waits).length > 0;
  card.querySelector<HTMLElement>("[data-muted]")?.toggleAttribute("hidden", mute <= 0);
  for (const item of card.querySelectorAll<HTMLElement>("[data-note]")) {
    const id = item.dataset.ability as AbilityId;
    const silenced = mute > 0 && !!item.closest(".on");
    markSilenced(item, silenced);
    // Calada, vale o que acabar por último: o silêncio ou a recarga.
    const wait = Math.ceil(Math.max(waits[id] ?? 0, silenced ? mute : 0));
    // O servidor já trocou, mas a cena ainda mostra a luta anterior: a nova não está pronta.
    const entering = fighting && !(id in waits) && item.dataset.note === READY;
    item.classList.toggle("charging", wait > 0 || entering);
    writeText(item.querySelector("small"), wait > 0 ? `${wait}\u00a0s` : entering ? "…" : item.dataset.note!);
  }
}

/** Na Caçada e na tela Heróis: desliga as trocas enquanto o intervalo corre e mostra quanto falta. */
export function showOrderWait(root: HTMLElement, ms: number): void {
  const seconds = Math.ceil(ms / 1000);
  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-do="move"]:not([data-edge]),[data-do="team"]:not([disabled])')) button.setAttribute("aria-disabled", String(seconds > 0));
  for (const note of root.querySelectorAll<HTMLElement>("[data-wait]")) {
    writeText(note, seconds > 0 ? `troca em ${seconds}\u00a0s` : "");
    note.hidden = seconds <= 0;
  }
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
export function showHeroes(root: HTMLElement, lives: Lives, waits: Shown["waits"] = {}, mutes: Mutes = {}): void {
  for (const card of root.querySelectorAll<HTMLElement>("[data-hero]")) {
    const cls = card.dataset.hero as ClassId;
    const part = lives[cls] ?? 1;
    const total = Number(card.dataset.total);
    card.classList.toggle("fallen", part <= 0);
    card.querySelector<HTMLElement>("[data-life]")?.style.setProperty("--v", `${Math.ceil(part * 100)}%`);
    writeText(card.querySelector("[data-vital]"), part > 0 ? `Vida ${whole(Math.min(total, Math.ceil(total * part)))} de ${whole(total)}` : "Caiu");
    showWaits(card, waits[cls] ?? {}, part > 0 ? mutes[cls] ?? 0 : 0);
  }
}
