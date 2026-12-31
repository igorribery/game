// O que a tela diz dos monstros: o multiplicador escrito e o cenário.
import type { HuntId } from "../../../shared/dungeons.js";
import { decimal } from "./format.js";
import { cardOf, miniOf } from "./stages.js";

export const times = (value: number): string => `×${decimal(value)}`;

/** Cenário da luta como fundo de cartão. */
export const backdrop = (id: HuntId): string => `background-image:url(${cardOf(id)})`;
/** O mesmo, para os cartões pequenos das listas. */
export const miniBackdrop = (id: HuntId): string => `background-image:url(${miniOf(id)})`;

let hurried: HuntId | null = null;
/** Pede o cenário do quadro principal antes dos desenhos pequenos da lista, que são dezenas. Um `new Image()` só pediria depois deles. */
export function hurryBackdrop(id: HuntId): void {
  if (id === hurried) return;
  hurried = id;
  globalThis.document?.head?.insertAdjacentHTML("beforeend", `<link rel="preload" as="image" fetchpriority="high" href="${cardOf(id)}">`);
}
