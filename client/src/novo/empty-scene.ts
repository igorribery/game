// Tela sem nada para mostrar: o desenho do lugar, o que falta e o botão que resolve, no meio.
import type { PlaceId } from "./village.js";

export const emptyScene = (place: PlaceId, phase: number, title: string, inside: string, actions = ""): string =>
  `<div class="yard"><img class="yard-art" src="/assets/novo/vila/predio-${place}-${phase}.webp" alt=""><h3>${title}</h3>${inside}<div class="row">${actions}</div></div>`;
