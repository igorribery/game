// O que a tela diz de cada vocação: papel, elemento que protege e se o herói já chegou.
import { CLASSES, ELEMENT_RULES, ELEMENTS, type ClassId, type Element } from "../../../shared/catalog.js";
import { bestLevel, type Hero } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { portrait } from "./ui.js";

export const ROLES: Record<ClassId, string> = {
  warrior: "Tanque. Vai na frente, aguenta os golpes e protege o time.",
  priest: "Cura quem está mais ferido e fortalece o grupo.",
  mage: "Fogo que cai sobre a onda toda e raio que fere fundo um alvo.",
  druid: "Gelo que deixa lento e terra que atordoa, com vida de sobra.",
  warlock: "Escuridão que fere todos e devolve vida ao mais ferido.",
  archer: "Meio-elfo. Flechas em área e magia de luz. Atrasa os monstros e quebra a armadura.",
  arbalist: "O maior dano em um alvo só.",
};

/** Elemento de que a vocação protege o time. */
export const guards = (cls: ClassId): Element => (Object.keys(ELEMENTS) as Element[]).find((element) => ELEMENT_RULES[element].guardian === cls)!;

export const heroIn = ({ heroes }: Pick<GameView, "heroes">, cls: ClassId): Hero | undefined => heroes.find((hero) => hero.cls === cls);

/** Um herói novo já pode ser chamado. */
export const canCall = (view: GameView): boolean => view.nextUnlock !== null && bestLevel(view) >= view.nextUnlock;
/** Quando chega quem falta. O nível é o mesmo para todas as vocações que faltam. */
export const arrivalNote = (view: GameView): string => (canCall(view) ? "Já pode ser chamado em Heróis" : `Chega no nível ${view.nextUnlock}`);

/** Linha da lista de vocações, em Heróis e na escolha do primeiro herói. */
export const classRow = (cls: ClassId, { action, current, note = "", tag = "", look = "" }: { action: string; current: boolean; note?: string; tag?: string; look?: string }): string =>
  `<button class="${look}" data-key="hero-${cls}" data-do="${action}" data-cls="${cls}" aria-label="${[CLASSES[cls].name, note, tag.replace(/<[^>]*>/g, "")].filter(Boolean).join(", ")}" ${current ? 'aria-current="true"' : ""}>${portrait(cls)}<span><b>${CLASSES[cls].name}</b>${note ? `<small class="mut">${note}</small>` : ""}</span>${tag}</button>`;
