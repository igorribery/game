// Peças de tela usadas por todas as telas: ícones, barras, avisos, confirmação e envio de ações.
import { CONFIRM_TIER, ELEMENTS, ITEM_LEVELS, TIERS, type ClassId, type Element, type Tier } from "../../../shared/catalog.js";
import { extractElement, MATERIAL_IDS, type MaterialId } from "../../../shared/materials.js";
import { byId, focusFirst } from "./dom.js";
import { art, dropIcon } from "./icons.js";
import { popIn } from "./transitions.js";
import type { Store } from "./store.js";

/** O que fazer depois de redesenhar a tela. */
export interface After {
  /** Só com o teclado: leva o foco ao primeiro destes seletores que existir. */
  focus?: readonly string[];
  /** Em telas estreitas a ficha fica longe da lista: leva o jogador até ela. */
  reveal?: string;
}

export interface Tab {
  /** Classe do CSS que arruma as caixas da tela. */
  layout: string;
  render(root: HTMLElement, store: Store): void;
  handle(action: string, data: DOMStringMap, store: Store): void | After | Promise<void | After>;
  /** Campo digitado ou escolhido, identificado por `data-key`. Devolve se a tela precisa ser redesenhada. */
  input?(key: string, value: string, store: Store): boolean;
}

/** O título que recebe o foco ao abrir a tela. O menu já mostra o nome, então só aparece o que diz outra coisa. */
export const screenTitle = (text: string, label = text, shown = false): string => `<h2 ${shown ? "" : 'class="hush" '}data-key="title" tabindex="-1" aria-label="${label}">${text}</h2>`;
export const TITLE = '[data-key="title"]';

/** Ordem do desenho public/assets/novo/materiais.png, gerado por prototipo/tools/materials_art.py: uma linha por família e uma coluna por faixa. O extrato é desenhado aqui mesmo. */
export function materialIcon(id: MaterialId): string {
  const element = extractElement(id), index = MATERIAL_IDS.indexOf(id);
  return element ? dropIcon(element) : `<span class="mat" style="--x:${index % ITEM_LEVELS.length};--y:${Math.floor(index / ITEM_LEVELS.length)}" aria-hidden="true"></span>`;
}
export const elementIcon = (element: Element): string => `<img class="el" src="/assets/novo/elementos/${element}.png" alt="">`;
/** Ícone e nome do elemento. */
export const elementTag = (element: Element): string => `<span class="element">${elementIcon(element)} ${ELEMENTS[element].name}</span>`;
export const portrait = (who: ClassId | "king" | "queen"): string => `<img src="/assets/novo/${who}.jpg" alt="">`;
export const tierName = (tier: Tier): string => `<span class="tier" style="--c:${TIERS[tier].color}">${TIERS[tier].name}</span>`;

const fill = (part: number): number => Math.max(0, Math.min(100, Math.floor(part * 100)));
/** Barra cheia até `part`, de 0 a 1. */
export const bar = (part: number, color: string, more = ""): string => `<span class="bar" style="--v:${fill(part)}%;--c:var(${color})" ${more}><i></i></span>`;

// ---------- botões ----------
export interface ButtonLook {
  /** `main`: a ação principal do quadro, dourada. `danger`: sair ou perder algo. Sem nada, o botão comum. */
  kind?: "main" | "danger";
  /** `big` para a ação principal da tela, `small` dentro de listas. */
  size?: "big" | "small";
  /** Ocupa a linha toda e quebra o texto. */
  wide?: boolean;
  /** Só para escolhas: diz se esta é a escolhida. */
  on?: boolean;
  off?: boolean;
  /** Outros atributos: dados, dica e nome para o leitor de tela. */
  attrs?: string;
}

/** O botão do jogo. Toda tela usa este; as cores e medidas ficam em `.btn`, em novo.css. */
export function button(label: string, key: string, action: string, { kind, size, wide, on, off, attrs }: ButtonLook = {}): string {
  const looks = ["btn", kind, size, wide && "wide"].filter(Boolean).join(" ");
  const state = [attrs, on === undefined ? "" : `aria-pressed="${on}"`, off ? "disabled" : ""].filter(Boolean).join(" ");
  return `<button class="${looks}" data-key="${key}" data-do="${action}"${state && ` ${state}`}>${label}</button>`;
}

/** Uma opção que se liga ou escolhe. A escolhida fica clara; várias juntas vão dentro de um `.rail`. */
export const toggle = (on: boolean, label: string, key: string, action: string, attrs = "", look: ButtonLook = {}): string =>
  button(label, key, action, { ...look, attrs, on });

/** Lista de escolha com cara de botão. Clara quando filtra. */
export const picker = (key: string, title: string, value: string | null, options: readonly [string, string][], name = `Filtrar por ${title.toLowerCase()}`): string =>
  `<select class="btn ${value ? "on" : ""}" data-key="${key}" aria-label="${name}"><option value="">${title}</option>${options.map(([id, label]) =>
    `<option value="${id}" ${id === value ? "selected" : ""}>${label}</option>`).join("")}</select>`;

/** Quantidade com os botões de menos e mais, no lugar das setinhas do navegador. */
export const stepper = (id: string, key: string, value: number, max: number): string =>
  `<span class="stepper">${button("−", "less", "less", { attrs: 'aria-label="Menos um"' })}<input id="${id}" class="count" data-key="${key}" type="number" inputmode="numeric" min="1" max="${max}" value="${value}">${button("+", "more", "more", { attrs: 'aria-label="Mais um"' })}</span>`;

/** Vale para o time inteiro, e o texto do botão não diz isso. */
export const bestButton = (): string =>
  button(`${art("bag", true)}Equipar os melhores`, "best", "best", { kind: "main", attrs: 'title="Vale para todos os heróis" aria-label="Equipar os melhores em todos os heróis"' });

// ---------- avisos ----------
const MESSAGE_MS = { good: 5000, bad: 8000 };
let hiding: ReturnType<typeof setTimeout> | undefined;
/** O que aconteceu sem o jogador pedir, esperando a linha de avisos ficar livre. */
const news: string[] = [];
let readingNews = false;

function show(text: string, tone: string, ms: number): void {
  const line = byId("message");
  line.textContent = text;
  line.className = `message ${tone}`;
  if (text) popIn(line);
  clearTimeout(hiding);
  if (text) hiding = setTimeout(freeLine, ms);
}
/** O aviso acabou: entra a próxima notícia, se houver. */
function freeLine(): void {
  const next = news.shift();
  readingNews = next !== undefined;
  show(next ?? "", "good", MESSAGE_MS.bad);
}
/** Uma notícia espera o aviso que estiver na tela, e trocar de tela não a apaga. */
export function sayNews(text: string): void {
  news.push(text);
  setTimeout(() => { if (news.length && !byId("message").textContent) freeLine(); }); // o aviso da ação que trouxe a notícia vem primeiro
}
/** Outra conta não lê as notícias desta. */
export function forgetNews(): void {
  news.length = 0;
  if (readingNews) freeLine();
}

/** Mostra um aviso por alguns segundos. O novo troca o anterior; vazio apaga. */
export function say(text: string, tone: "" | "good" | "bad" = ""): void {
  if (!text) return readingNews ? undefined : freeLine();
  readingNews = false;
  show(text, tone, tone === "bad" ? MESSAGE_MS.bad : MESSAGE_MS.good);
}

// ---------- diálogos ----------
/** Clicar fora da caixa fecha, como o Esc. O arrasto que começa dentro e solta fora não conta. */
function closeOutside(dialog: HTMLDialogElement): void {
  let pressed: EventTarget | null = null;
  dialog.onpointerdown = (event) => { pressed = event.target; };
  dialog.onclick = (event) => { if (pressed === dialog && event.target === dialog) dialog.close(); };
}

/** Abre o diálogo e, ao fechar, devolve o foco ao botão que o abriu, mesmo que ele tenha sido redesenhado. */
export function openDialog(dialog: HTMLDialogElement): void {
  const key = (document.activeElement as HTMLElement | null)?.dataset.key;
  dialog.addEventListener("close", () => {
    if (key && document.activeElement === document.body) focusFirst(document, [`[data-key="${key}"]`]);
  }, { once: true });
  closeOutside(dialog);
  dialog.returnValue = "";
  dialog.showModal();
  popIn(dialog.querySelector(".box"));
}

export function confirmed(text: string, title = "Peça valiosa"): Promise<boolean> {
  const dialog = byId<HTMLDialogElement>("confirm");
  byId("confirm-title").textContent = title;
  byId("confirm-text").textContent = text;
  openDialog(dialog);
  return new Promise((resolve) => dialog.addEventListener("close", () => resolve(dialog.returnValue === "yes"), { once: true }));
}

// ---------- ações ----------
let busy = false;

/** O maior intervalo entre os dois cliques de um clique duplo, em ms. */
const DOUBLE_CLICK = 600;
let paid = { key: "", at: 0 };

export const justPaid = (key: string): boolean => paid.key === key && Date.now() - paid.at < DOUBLE_CLICK;

/** Como `send`, para o que gasta na hora: o segundo clique de um clique duplo não paga de novo, mesmo que a resposta já tenha chegado. */
export async function pay(store: Store, key: string, path: string, body: object): ReturnType<typeof send> {
  const at = Date.now();
  if (justPaid(key)) return null;
  const answer = await send(store, path, body);
  if (answer) paid = { key, at };
  return answer;
}

/** Envia uma ação. Cliques repetidos enquanto ela não termina são ignorados. */
export async function send(store: Store, path: string, body: object): Promise<{ result: any } | null> {
  if (busy) return null;
  busy = true;
  try {
    return { result: await store.act(path, body) };
  } catch (err) {
    say((err as Error).message, "bad");
    return null;
  } finally {
    busy = false;
  }
}

/** Como `send`, mas pergunta antes de gastar peças lendárias ou melhores, ou refinadas. */
export async function sendItem(store: Store, path: string, tier: Tier, question: string, body: { kind: number; plus?: number; [field: string]: unknown }): Promise<{ result: any } | null> {
  if (tier < CONFIRM_TIER && !body.plus) return send(store, path, { ...body, tier });
  if (busy || !(await confirmed(question))) return null;
  return send(store, path, { ...body, tier, confirm: true });
}

/** Informações curtas em etiquetas: o jogo não usa frase miúda cinza. */
export const tags = (...texts: string[]): string => `<p class="tags">${texts.filter(Boolean).map((text) => `<span class="tag">${text}</span>`).join("")}</p>`;
/** O quadro ainda sem o que mostrar. `about`: etiquetas dizendo como encher. */
export const emptyState = (title: string, ...about: string[]): string => `<p class="pick-one">${title}</p>${about.length ? tags(...about) : ""}`;
