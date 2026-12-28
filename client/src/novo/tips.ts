// Balões de dica com o Tippy, no lugar do balão cinza do navegador. As telas continuam escrevendo `title`.
import { delegate } from "tippy.js";

/** Passa o `title` para `data-tip` quando o mouse chega, para o navegador não mostrar o dele. */
function claimTitle(event: Event): void {
  const target = (event.target as Element).closest<HTMLElement>("[title]");
  if (!target?.title) return;
  target.dataset.tip = target.title;
  if (!target.hasAttribute("aria-label")) target.setAttribute("aria-description", target.title);
  target.removeAttribute("title");
}

export function setupTips(): void {
  document.addEventListener("mouseover", claimTitle, true);
  delegate(document.body, {
    target: "[data-tip]",
    content: (element) => element.getAttribute("data-tip") ?? "",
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
