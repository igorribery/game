// Balões de dica com o Tippy, no lugar do balão cinza do navegador. As telas continuam escrevendo `title`.
import { delegate } from "tippy.js";
import type { GameView } from "../../../shared/view.js";
import { onAction } from "./dom.js";
import { CARD_TARGETS, cardFor } from "./item-card.js";

/** Passa o `title` para `data-tip` quando o mouse chega, para o navegador não mostrar o dele. */
function claimTitle(event: Event): void {
  const target = (event.target as Element).closest<HTMLElement>("[title]");
  if (!target?.title) return;
  target.dataset.tip = target.title;
  if (!target.hasAttribute("aria-label")) target.setAttribute("aria-description", target.title);
  target.removeAttribute("title");
}

/** Peças dentro de `data-equips` são vestidas pela própria janelinha. */
const equipsHere = (element: Element): boolean => element.matches("[data-item]") && element.closest("[data-equips]") !== null;

/** A janelinha do item, montada na hora para mostrar o estoque atual; senão, o texto do balão. */
function contentOf(element: Element, view: GameView | null): string | Element {
  const data = (element as HTMLElement).dataset;
  const card = view && cardFor(view, data, equipsHere(element));
  if (!card) return data.tip ?? "";
  const box = document.createElement("div");
  box.className = "item-card";
  box.innerHTML = card;
  return box;
}

/** `equip`: veste a peça do botão da janelinha. */
export function setupTips(view: () => GameView | null, equip: (data: DOMStringMap) => void): void {
  document.addEventListener("mouseover", claimTitle, true);
  delegate(document.body, {
    target: `[data-tip],${CARD_TARGETS}`,
    content: (element) => contentOf(element, view()),
    // Só a janelinha que tem o que clicar fica aberta quando o mouse passa para ela.
    onShow: (tip) => tip.setProps({ content: contentOf(tip.reference, view()), interactive: equipsHere(tip.reference) }),
    delay: [250, 0],
    touch: false,
    appendTo: (element) => element.closest("dialog") ?? document.body,
    // A tela é redesenhada enquanto o jogo anda: o balão de um botão que sumiu some junto.
    onMount(tip) {
      // O balão é refeito a cada abertura, então o ouvinte também.
      const box = tip.popper.querySelector<HTMLElement>(".item-card");
      if (box && tip.props.interactive) onAction(box, (action, data) => {
        if (action !== "equip") return;
        tip.hide();
        equip(data);
      });
      const watch = (): void => {
        if (!tip.reference.isConnected) tip.destroy(); // só esconder deixaria o balão preso na página
        else if (tip.state.isMounted) requestAnimationFrame(watch);
      };
      watch();
    },
  });
}
