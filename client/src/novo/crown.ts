// Escolha do rei ou da rainha: o jogador dentro do jogo.
import { LOOKS, newRuler, type Ruler } from "../../../shared/state.js";
import { byId, onAction, paint } from "./dom.js";
import type { Store } from "./store.js";
import { portrait } from "./ui.js";

const TITLES: Record<Ruler["look"], string> = { king: "Rei", queen: "Rainha" };
export const titleOf = ({ look }: Ruler): string => TITLES[look];

let look: Ruler["look"] = "king";

function render(): void {
  paint(byId("crown-looks"), LOOKS.map((one) => `<button data-key="look-${one}" data-do="look" data-look="${one}" aria-pressed="${one === look}">${portrait(one)}<span>${TITLES[one]}</span></button>`).join(""));
}

/** Conta antiga já tem heróis e só ganha o governante. Conta nova começa o reino. */
export function setupCrown(store: Store): void {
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
      await store.act(store.view ? "/ruler" : "/start", ruler);
    } catch (err) {
      error.textContent = (err as Error).message;
    }
  });
}
