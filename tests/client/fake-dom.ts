// Página de mentira para os testes de tela.
/** O mínimo de página que paint() usa: cada troca de conteúdo cria campos, partes e listas novas, como no navegador. */
export class FakeElement {
  scrollTop = 0;
  scrollLeft = 0;
  value = "";
  disabled = false;
  style = { order: "", setProperty(): void {} };
  private html = "";
  private children: FakeElement[] = [];
  constructor(readonly tagName = "DIV", readonly dataset: Record<string, string> = {}) {}
  get innerHTML(): string { return this.html; }
  set innerHTML(next: string) {
    this.html = next;
    this.children = [...next.matchAll(/<(\w+)([^>]*\bdata-(?:key|part|scroll)="[^>]*)>/g)].map(([, tag, attributes]) => {
      const child = new FakeElement(tag.toUpperCase(), Object.fromEntries([...attributes.matchAll(/data-([a-z]+)="([^"]*)"/g)].map(([, name, value]) => [name, value])));
      child.disabled = /\sdisabled\b/.test(attributes);
      child.value = /\bvalue="([^"]*)"/.exec(attributes)?.[1] ?? "";
      return child;
    });
  }
  /** Tudo o que a tela mostra, com as partes por dentro. */
  get shown(): string { return this.html + this.children.map((child) => child.shown).join(""); }
  querySelectorAll(selector: string): FakeElement[] {
    if (selector === "button:not(:disabled)") return this.children.flatMap((child) => [...(child.tagName === "BUTTON" && !child.disabled ? [child] : []), ...child.querySelectorAll(selector)]);
    const [, name, value] = /^\[data-([a-z]+)(?:="(.*)")?\]$/.exec(selector)!;
    return this.children.flatMap((child) => [...(name in child.dataset && (value === undefined || child.dataset[name] === value) ? [child] : []), ...child.querySelectorAll(selector)]);
  }
  querySelector(selector: string): FakeElement | null { return this.querySelectorAll(selector)[0] ?? null; }
  contains(other: unknown): boolean { return this.children.some((child) => child === other || child.contains(other)); }
  closest(): null { return null; }
  focus(): void { page.activeElement = this; }
}
export const page: { activeElement: unknown; getElementById(): object } = { activeElement: null, getElementById: () => ({}) };
Object.assign(globalThis, { document: page });
// Os avisos somem depois de alguns segundos; aqui o teste não espera por eles.
globalThis.setTimeout = (() => 0) as unknown as typeof setTimeout;

export const newRoot = (): { fake: FakeElement; root: HTMLElement } => {
  const fake = new FakeElement();
  return { fake, root: fake as unknown as HTMLElement };
};
