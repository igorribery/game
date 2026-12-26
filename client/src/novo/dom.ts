// Pequenas ajudas para desenhar a tela sem biblioteca.
export const byId = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;

const painted = new WeakMap<HTMLElement, string>();

/** Troca o conteúdo só quando ele muda, sem perder o foco nem a rolagem. Botões e campos usam `data-key`. */
export function paint(root: HTMLElement, html: string): void {
  if (painted.get(root) === html) return;
  painted.set(root, html);
  const focused = root.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.key : undefined;
  const scroll = root.scrollTop;
  root.innerHTML = html;
  root.scrollTop = scroll;
  if (focused) root.querySelector<HTMLElement>(`[data-key="${focused}"]`)?.focus({ preventScroll: true });
}

/** Chama `handler` com o botão clicado que tem `data-do`. */
export function onAction(root: HTMLElement, handler: (action: string, data: DOMStringMap) => void): void {
  root.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button[data-do]");
    if (button && !button.disabled) handler(button.dataset.do!, button.dataset);
  });
}
