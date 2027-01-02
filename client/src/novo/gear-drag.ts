// Arrastar peças na tela Heróis: do inventário para o boneco ou o card de quem a usa, e do boneco de volta ao inventário.
import { hideAll } from "tippy.js";
import { PIECES, type Kind } from "../../../shared/catalog.js";
import { placeIn } from "./pieces.js";

/** A peça que está na mão: uma guardada ou a que o herói veste. */
export type Held = { from: "bag"; kind: Kind; tier: string; plus: string } | { from: "body"; cls: string; place: string };

export const heldFrom = ({ do: action, kind, tier, plus, cls, place }: DOMStringMap): Held | null =>
  action === "pick" && kind !== undefined ? { from: "bag", kind: Number(kind) as Kind, tier: tier!, plus: plus ?? "0" }
    : action === "worn" && cls && place ? { from: "body", cls, place } : null;

/** Onde ela pode ser solta. Uma peça guardada cai em qualquer ponto do boneco do herói dela: o lugar certo é um só. */
export const targetsOf = (held: Held): string =>
  held.from === "body" ? ".stored" : `[data-hero="${PIECES[held.kind].cls}"] .doll,.hero-card[data-cls="${PIECES[held.kind].cls}"]`;

/** O lugar que se acende: o da peça no corpo, ou o próprio alvo. */
const litOf = (held: Held): string => (held.from === "body" ? ".stored" : `[data-do="worn"][data-cls="${PIECES[held.kind].cls}"][data-place="${placeIn(held.kind)}"]`);

/** O que soltar faz: as mesmas ordens dos botões Equipar e Tirar. */
export const orderOf = (held: Held): [action: "equip" | "takeoff", data: DOMStringMap] =>
  held.from === "body" ? ["takeoff", { cls: held.cls, place: held.place }] : ["equip", { kind: String(held.kind), tier: held.tier, plus: held.plus }];

export function followGearDrag(root: HTMLElement, order: (action: string, data: DOMStringMap) => void): void {
  let held: Held | null = null;
  const light = (now: Held | null): void => {
    for (const lit of root.querySelectorAll(".drop-here")) if (!now || !lit.matches(litOf(now))) lit.classList.remove("drop-here");
    if (now) for (const spot of root.querySelectorAll(litOf(now))) spot.classList.add("drop-here");
  };
  const drop = (): void => light((held = null));
  const overTarget = (event: Event): boolean => held !== null && (event.target as Element).closest?.(targetsOf(held)) != null;

  root.addEventListener("dragstart", (event) => {
    const source = (event.target as Element).closest?.<HTMLElement>('[draggable="true"]');
    held = source ? heldFrom(source.dataset) : null;
    if (!held) return;
    hideAll(); // a janelinha da peça taparia o boneco
    event.dataTransfer?.setData("text/plain", source!.getAttribute("aria-label") ?? "");
    if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
    light(held);
  });
  root.addEventListener("dragover", (event) => {
    if (!held) return;
    light(held); // a tela pode ter sido redesenhada no meio do caminho
    if (overTarget(event)) event.preventDefault();
  });
  root.addEventListener("drop", (event) => {
    if (!held || !overTarget(event)) return;
    event.preventDefault();
    const [action, data] = orderOf(held);
    drop();
    order(action, data);
  });
  // Na página inteira: a peça de origem pode ter sido redesenhada e não avisar mais.
  for (const end of ["dragend", "pointerdown"]) document.addEventListener(end, () => { if (held) drop(); }, true);
}
