// Transições das telas, com a Motion. Respeitam o modo energia e quem pede menos movimento no sistema.
import { animate, stagger } from "motion";
import { isSaving } from "./energy.js";

/** Sem navegador (nos testes) nada se move. */
const moves = (): boolean => typeof matchMedia === "function" && !isSaving() && !matchMedia("(prefers-reduced-motion: reduce)").matches;
const SPRING = { type: "spring", visualDuration: 0.34, bounce: 0.18 } as const;

/** As caixas da tela sobem uma depois da outra. */
export function enterScreen(boxes: Iterable<Element>): void {
  const shown = [...boxes];
  if (shown.length && moves()) animate(shown, { opacity: [0, 1], y: [14, 0], scale: [0.985, 1] }, { ...SPRING, delay: stagger(0.045) });
}

/** Diálogo, aviso ou ícone que aparece: cresce até o tamanho. */
export function popIn(target: Element | null, from = 0.92): void {
  if (target && moves()) animate(target, { opacity: [0, 1], scale: [from, 1], y: [10, 0] }, SPRING);
}
