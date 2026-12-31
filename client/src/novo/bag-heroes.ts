// Personagens da tela Heróis: os cards com o boneco e a ficha que abre ao clicar em um deles.
import { CLASS_IDS, CLASSES, slotAt, type ClassId } from "../../../shared/catalog.js";
import { isInDungeon, type Hero } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { abilityList } from "./abilities.js";
import type { Chosen } from "./bag-piece.js";
import { arrivalNote, canCall, heroIn } from "./classes.js";
import { paint, paintParts } from "./dom.js";
import { absentNumbers, callButton, dollBody, dollColumn, heroNumbers, heroXp, teamButtons } from "./hero-sheet.js";
import { masteryList } from "./hero-skills.js";
import { figure } from "./icons.js";
import { statSheet } from "./hero-stats.js";
import { placesOf } from "./pieces.js";
import { emptySlot, stillSlot } from "./slots.js";
import { toggle } from "./ui.js";

const PAGES = { abilities: "Habilidades", masteries: "Maestrias", stats: "Atributos" } as const;
type Page = keyof typeof PAGES;

/** Personagem aberto. Nulo: todos em cards altos. */
let opened: ClassId | null = null;
let page: Page = "abilities";
/** Lado de onde a ficha entra: o do card clicado, em relação ao que estava aberto. */
let side: "left" | "right" = "right";

export const openedHero = (): ClassId | null => opened;
/** Ordem dos cards: o time primeiro, depois os outros, sempre na ordem das vocações. */
let order: readonly ClassId[] = CLASS_IDS;

export function openHero(next: ClassId | null): void {
  if (next && opened) side = order.indexOf(next) < order.indexOf(opened) ? "left" : "right";
  opened = next;
}
export function showPage(next: string): void {
  page = next as Page;
}

/** Cada card é uma parte: trocar um não redesenha os outros, e a entrada deles só acontece ao abrir a tela. */
export const CARDS = `<div class="cards" role="group" aria-label="Personagens">${CLASS_IDS.map((cls, i) => `<div class="hero-cell" style="--n:${i};order:${i}" data-part="card-${cls}"></div>`).join("")}<i class="glide" aria-hidden="true"></i></div>`;

/** Põe o time na frente sem redesenhar os cards, e leva a marca dourada até o card aberto. */
export function placeCards(root: HTMLElement, view: GameView): void {
  order = [...CLASS_IDS].sort((a, b) => Number(view.team.includes(b)) - Number(view.team.includes(a)));
  order.forEach((cls, i) => {
    const cell = root.querySelector<HTMLElement>(`[data-part="card-${cls}"]`)!;
    cell.style.order = String(i);
    cell.style.setProperty("--n", String(i));
  });
  if (opened) root.style.setProperty("--at", String(order.indexOf(opened)));
}

/** As peças em uso, só para ver. */
const wornIcons = (hero: Hero): string => placesOf(hero.cls).map((place) => {
  const worn = hero.gear[slotAt(hero.cls, place)!];
  return worn ? stillSlot(worn.kind, worn.tier, undefined, worn.plus) : emptySlot(hero.cls, place);
}).join("");

function heroCard(view: GameView, cls: ClassId): string {
  const hero = heroIn(view, cls);
  const { name } = CLASSES[cls];
  const note = hero ? `Nível ${hero.level}` : arrivalNote(view);
  const team = view.team.includes(cls);
  const tag = team ? '<span class="tag on">Time</span>' : !hero && canCall(view) ? '<span class="tag call">Chamar</span>' : "";
  return `<button class="hero-card${hero ? "" : " absent"}" data-key="card-${cls}" data-do="card" data-cls="${cls}" aria-expanded="${opened === cls}" aria-label="${name}, ${note}${team ? ", no time" : ""}">
    <span class="what"><b>${name}</b><small>${note}</small>${tag}</span>
    <span class="worn-icons" aria-hidden="true">${hero ? wornIcons(hero) : ""}</span><span class="${hero ? "" : "shade"}">${figure(cls, null, hero ? "idle" : "still")}</span></button>`;
}
export const cardParts = (view: GameView): Record<string, string> =>
  Object.fromEntries(CLASS_IDS.map((cls) => [`card-${cls}`, heroCard(view, cls)]));

/** A moldura muda com o personagem: é isso que faz a ficha entrar de novo na tela. */
const sheetFrame = (cls: ClassId): string => `<div class="open-sheet from-${side}" data-hero="${cls}">
  <div class="body-side"><div class="hero-line"><div data-part="xp"></div><div class="row" data-part="team"></div></div><div class="doll"><div class="col left" data-part="left"></div><div class="body" data-part="body"></div><div class="col right" data-part="right"></div></div><div class="nums" data-part="nums"></div></div>
  <div class="page-side"><div class="rail" role="group" aria-label="Informações de ${CLASSES[cls].name}" data-part="pages"></div><div class="fill" data-part="page"></div></div></div>`;
const pageFrame = (cls: ClassId, shown: Page): string => `<div class="page ${shown}" tabindex="0" role="group" aria-label="${PAGES[shown]}" data-scroll="page-${cls}-${shown}" data-part="content"></div>`;

function pageBody(view: GameView, cls: ClassId, hero: Hero | undefined, shown: Page): string {
  if (!hero || shown === "abilities") return abilityList(cls, hero, isInDungeon(view, cls));
  if (shown === "masteries") return masteryList(view, hero);
  return `<div class="sheet-stats">${statSheet(hero)}</div>`;
}

/** Quem ainda não chegou só mostra as habilidades que vai ter. */
export function paintSheet(root: HTMLElement, view: GameView, chosen: Chosen | null): void {
  if (!opened) return paint(root, "");
  const cls = opened, hero = heroIn(view, cls);
  const shown = hero ? page : "abilities";
  paintParts(root, sheetFrame(cls), {
    xp: hero ? heroXp(hero) : "",
    left: hero ? dollColumn(hero, "left", chosen) : "",
    right: hero ? dollColumn(hero, "right", chosen) : "",
    body: dollBody(cls, hero !== undefined),
    nums: hero ? heroNumbers(hero, view) : absentNumbers(cls),
    pages: (Object.keys(PAGES) as Page[]).filter((one) => hero || one === shown).map((one) => toggle(one === shown, PAGES[one], `page-${one}`, "page", `data-page="${one}"`)).join(""),
    team: hero ? teamButtons(view, hero) : callButton(view, cls),
  });
  paintParts(root.querySelector<HTMLElement>('[data-part="page"]')!, pageFrame(cls, shown), { content: pageBody(view, cls, hero, shown) });
}
