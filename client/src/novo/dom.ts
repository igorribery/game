// Pequenas ajudas para desenhar a tela sem biblioteca.
export const byId = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;

const painted = new WeakMap<HTMLElement, string>();

/** Guarda a rolagem da raiz e das listas com `data-scroll`. Um nome novo na lista é outra lista: começa do alto. */
function keepScroll(root: HTMLElement): () => void {
  const { scrollTop, scrollLeft } = root;
  const lists = new Map([...root.querySelectorAll<HTMLElement>("[data-scroll]")].map((list) => [list.dataset.scroll, [list.scrollTop, list.scrollLeft]]));
  return () => {
    root.scrollTop = scrollTop;
    root.scrollLeft = scrollLeft;
    for (const list of root.querySelectorAll<HTMLElement>("[data-scroll]")) [list.scrollTop, list.scrollLeft] = lists.get(list.dataset.scroll) ?? [0, 0];
  };
}

/** O botão usado sumiu ou desligou: o foco vai para o primeiro que sobrou no quadro, ou para o título da tela. */
function rescueFocus(root: HTMLElement): void {
  const next = root.querySelector<HTMLElement>("button:not(:disabled)") ?? root.closest(".screen")?.querySelector<HTMLElement>('[tabindex="-1"]');
  next?.focus({ preventScroll: true });
}

/** Guarda o foco, o cursor e o texto que está sendo digitado. Botões e campos usam `data-key`.
 * Com `data-live` a tela já desenha o que foi digitado: vale o valor novo, que o jogo pode ter trocado. */
function keepFocus(root: HTMLElement): () => void {
  const active = root.contains(document.activeElement) ? (document.activeElement as HTMLInputElement) : null;
  const typed = active?.tagName === "INPUT" ? active.value : null, caret = typed === null ? null : active!.selectionStart;
  return () => {
    if (!active?.dataset.key) return;
    const again = root.querySelector<HTMLInputElement>(`[data-key="${active.dataset.key}"]`);
    if (!again || again.disabled) return rescueFocus(root);
    again.focus({ preventScroll: true });
    if (typed === null) return;
    if (again.dataset.live === undefined) {
      again.value = ""; // mudar o valor leva o cursor para o fim
      again.value = typed;
    }
    if (caret != null && again.value === typed) again.setSelectionRange(caret, caret); // campo de número não tem cursor para guardar
  };
}

/** Troca o conteúdo só quando ele muda, sem perder o foco, a rolagem nem o que está sendo digitado. */
export function paint(root: HTMLElement, html: string): void {
  if (painted.get(root) === html) return;
  painted.set(root, html);
  const restores = [keepScroll(root), keepFocus(root)];
  root.innerHTML = html;
  for (const restore of restores) restore();
}

/** Monta a moldura da tela uma vez e depois troca só as partes que mudaram, marcadas com `data-part`. */
export function paintParts(root: HTMLElement, frame: string, parts: Readonly<Record<string, string>>): void {
  paint(root, frame);
  for (const [name, html] of Object.entries(parts)) paint(root.querySelector<HTMLElement>(`[data-part="${name}"]`)!, html);
}

/** Chama `handler` com o botão clicado que tem `data-do`. `keyboard`: foi acionado por tecla. */
export function onAction(root: HTMLElement, handler: (action: string, data: DOMStringMap, keyboard: boolean) => void): void {
  root.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button[data-do]");
    if (button && !button.disabled && button.getAttribute("aria-disabled") !== "true") handler(button.dataset.do!, button.dataset, event.detail === 0);
  });
}

/** Leva o foco ao primeiro destes que existe e está ligado. */
export function focusFirst(root: ParentNode, selectors: readonly string[]): void {
  for (const selector of selectors) {
    const target = root.querySelector<HTMLElement>(`${selector}:not(:disabled)`);
    if (target) return target.focus();
  }
}

/** Mostra o item dentro da lista que rola, sem mexer na página. */
export function showInside(list: HTMLElement, item: HTMLElement): void {
  const outer = list.getBoundingClientRect(), inner = item.getBoundingClientRect();
  if (inner.top < outer.top || inner.bottom > outer.bottom) list.scrollTop += inner.top - outer.top - (outer.height - inner.height) / 2;
  if (inner.left < outer.left || inner.right > outer.right) list.scrollLeft += inner.left - outer.left - (outer.width - inner.width) / 2;
}
