// Balões de dica com o Tippy, no lugar do balão cinza do navegador. As telas continuam escrevendo `title`.
import { delegate } from "tippy.js";
import type { GameView } from "../../../shared/view.js";
import { CARD_TARGETS, cardFor } from "./item-card.js";

/** Passa o `title` para `data-tip` quando o mouse chega, para o navegador não mostrar o dele. */
function claimTitle(event: Event): void {
  const target = (event.target as Element).closest<HTMLElement>("[title]");
  if (!target?.title) return;
  target.dataset.tip = target.title;
  if (!target.hasAttribute("aria-label")) target.setAttribute("aria-description", target.title);
  target.removeAttribute("title");
}

/** A janelinha do item, montada na hora para mostrar o estoque atual; senão, o texto do balão. */
function contentOf(element: Element, view: GameView | null): string | Element {
  const data = (element as HTMLElement).dataset;
  const card = view && cardFor(view, data);
  if (!card) return data.tip ?? "";
  const box = document.createElement("div");
  box.className = "item-card";
  box.innerHTML = card;
  return box;
}

export function setupTips(view: () => GameView | null): void {
  document.addEventListener("mouseover", claimTitle, true);
  delegate(document.body, {
    target: `[data-tip],${CARD_TARGETS}`,
    content: (element) => contentOf(element, view()),
    onShow: (tip) => tip.setContent(contentOf(tip.reference, view())),
    delay: [250, 0],
    touch: false,
    appendTo: (element) => element.closest("dialog") ?? document.body,
    // A tela é redesenhada enquanto o jogo anda: o balão de um botão que sumiu some junto.
    onMount(tip) {
      const watch = (): void => {
        if (!tip.reference.isConnected) tip.hide();
        else if (tip.state.isMounted) requestAnimationFrame(watch);
      };
      watch();
    },
  });
}
