// Escolha do rei ou da rainha: o jogador dentro do jogo.
import { LOOKS, newRuler, type Ruler } from "../../../shared/state.js";
import { byId, onAction, paint } from "./dom.js";
import type { Store } from "./store.js";
import { portrait } from "./ui.js";

const TITLES: Record<Ruler["look"], string> = { king: "Rei", queen: "Rainha" };
export const titleOf = ({ look }: Ruler): string => TITLES[look];

let look: Ruler["look"] = "king";
/** Escolha de uma conta nova, enviada junto com o primeiro herói. */
let ready: Ruler | null = null;

export const chosenRuler = (): Ruler | null => ready;
export function forgetRuler(): void {
  ready = null;
}

function render(): void {
  paint(byId("crown-looks"), LOOKS.map((one) => `<button data-key="look-${one}" data-do="look" data-look="${one}" aria-pressed="${one === look}">${portrait(one)}<span>${TITLES[one]}</span></button>`).join(""));
}

/** Conta antiga já tem heróis: grava na hora. Conta nova ainda vai recrutar o primeiro. */
export function setupCrown(store: Store, onReady: () => void): void {
  const name = byId<HTMLInputElement>("crown-name");
  const error = byId("crown-error");
  render();
  onAction(byId("crown-looks"), (_action, data) => {
    look = data.look as Ruler["look"];
    render();
  });
  byId("crown-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    error.textContent = "";
    try {
      const ruler = newRuler(look, name.value);
      if (store.view) await store.act("/ruler", ruler);
      else {
        ready = ruler;
        onReady();
      }
    } catch (err) {
      error.textContent = (err as Error).message;
    }
  });
}
