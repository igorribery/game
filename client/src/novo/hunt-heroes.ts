// Quadro de cada herói na Caçada: vida, XP e as habilidades, com as que ele levou e a recarga delas. Aqui nada se troca.
import { choiceInfo, choicesOf, isPassive, type ChoiceId } from "../../../shared/abilities.js";
import { life, xpToNext } from "../../../shared/balance.js";
import { CLASSES, type ClassId } from "../../../shared/catalog.js";
import { toFighter, type Hero } from "../../../shared/state.js";
import type { Lives, Shown } from "./battle.js";
import { whole } from "./format.js";
import { abilityIcon } from "./icons.js";
import { bar, portrait } from "./ui.js";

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
export function heroCard(hero: Hero, training: boolean): string {
  const { cls, level, xp } = hero;
  return `<div class="m" data-hero="${cls}" data-total="${life(toFighter(hero))}">${portrait(cls)}<div><div class="row apart"><b>${CLASSES[cls].name}</b><small>Nível ${level}</small></div>
    ${training ? "" : bar(1, "--good", "data-life")}${bar(xp / xpToNext(level), "--xp", "data-xp")}<small class="mut" data-vital>${training ? "Treinando na vila" : ""}</small></div>${kit(hero, training)}</div>`;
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
