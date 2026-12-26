// Pequenas ajudas para desenhar a tela sem biblioteca.
export const byId = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;

const painted = new WeakMap<HTMLElement, string>();

/** Troca o conteúdo só quando ele muda, sem perder o foco, a rolagem nem o que está sendo digitado. Botões e campos usam `data-key`. */
export function paint(root: HTMLElement, html: string): void {
  if (painted.get(root) === html) return;
  painted.set(root, html);
  const active = root.contains(document.activeElement) ? (document.activeElement as HTMLInputElement) : null;
  const typed = active?.tagName === "INPUT" ? active.value : null;
  const scroll = root.scrollTop;
  root.innerHTML = html;
  root.scrollTop = scroll;
  const again = active?.dataset.key ? root.querySelector<HTMLInputElement>(`[data-key="${active.dataset.key}"]`) : null;
  if (!again) return;
  again.focus({ preventScroll: true });
  if (typed === null) return;
  again.value = ""; // mudar o valor leva o cursor para o fim
  again.value = typed;
}

/** Chama `handler` com o botão clicado que tem `data-do`. */
export function onAction(root: HTMLElement, handler: (action: string, data: DOMStringMap) => void): void {
  root.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button[data-do]");
    if (button && !button.disabled) handler(button.dataset.do!, button.dataset);
  });
}
