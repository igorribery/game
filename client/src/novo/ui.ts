// Peças de tela usadas por todas as abas: ícones, avisos, confirmação e envio de ações.
import { CONFIRM_TIER, KINDS, TIERS, type Kind, type Tier } from "../../../shared/catalog.js";
import { byId } from "./dom.js";
import { whole } from "./format.js";
import type { Store } from "./store.js";

const ICON_ESSENCE = [3, 7] as const;
const ICON_GOLD = [5, 7] as const;

export interface Tab {
  render(root: HTMLElement, store: Store): void;
  handle(action: string, data: DOMStringMap, store: Store): void | Promise<void>;
  /** Campo digitado, identificado por `data-key`. */
  input?(key: string, value: string, store: Store): void;
}

const icon = (row: number, column: number): string =>
  `<span class="ic" style="background-position:${(column / 7) * 100}% ${(row / 5) * 100}%"></span>`;
export const itemIcon = (kind: Kind, tier: Tier): string => icon(kind, tier);
export const essenceIcon = icon(...ICON_ESSENCE);
export const goldIcon = icon(...ICON_GOLD);

export const itemName = (kind: Kind, tier: Tier): string => `${KINDS[kind]} (${TIERS[tier].name})`;
export const tierTag = (tier: Tier): string => `<span class="tag" style="--c:${TIERS[tier].color}">${TIERS[tier].name}</span>`;
export const stillSlot = (kind: Kind, tier: Tier): string =>
  `<span class="slot" role="img" aria-label="${itemName(kind, tier)}" title="${itemName(kind, tier)}" style="--c:${TIERS[tier].color}">${itemIcon(kind, tier)}</span>`;

export function slotButton(kind: Kind, tier: Tier, count: number, pressed: boolean, action: string): string {
  return `<button class="slot${count ? "" : " empty"}" style="--c:${TIERS[tier].color}" aria-label="${itemName(kind, tier)}, ${count}" aria-pressed="${pressed}"
    data-key="${action}-${kind}-${tier}" data-do="${action}" data-kind="${kind}" data-tier="${tier}">${itemIcon(kind, tier)}<i>${whole(count)}</i></button>`;
}

export const meter = (part: number, color: string): string =>
  `<div class="meter" style="--f:${color}"><div style="width:${Math.min(100, Math.floor(part * 100))}%"></div></div>`;

export function say(text: string, tone: "" | "good" | "bad" = ""): void {
  const line = byId("message");
  line.textContent = text;
  line.className = `message ${tone}`;
}

function askConfirmation(text: string): Promise<boolean> {
  const dialog = byId<HTMLDialogElement>("confirm");
  byId("confirm-text").textContent = text;
  dialog.returnValue = "no";
  dialog.showModal();
  return new Promise((resolve) => dialog.addEventListener("close", () => resolve(dialog.returnValue === "yes"), { once: true }));
}

let busy = false;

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

/** Como `send`, mas pergunta antes de gastar peças lendárias ou melhores. */
export async function sendItem(store: Store, path: string, tier: Tier, question: string, body: object): Promise<{ result: any } | null> {
  if (tier < CONFIRM_TIER) return send(store, path, { ...body, tier });
  if (busy || !(await askConfirmation(question))) return null;
  return send(store, path, { ...body, tier, confirm: true });
}
