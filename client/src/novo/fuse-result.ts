// O resultado da fusão: as peças que deram certo aparecem uma a uma.
import type { Kind, Tier } from "../../../shared/catalog.js";
import type { FuseResult } from "../../../shared/items.js";
import { byId } from "./dom.js";
import { whole } from "./format.js";
import { itemName, stillSlot } from "./slots.js";
import { openDialog } from "./ui.js";

/** Depois desta, as peças entram juntas, para a lista grande não demorar. */
const LAST_DELAYED = 20;
const plural = (n: number, one: string, many: string): string => `${whole(n)} ${n === 1 ? one : many}`;

const loot = (kind: Kind, tier: Tier, made: number): string => `<ul class="loot">${Array.from({ length: made }, (_, i) =>
  `<li style="--n:${Math.min(i, LAST_DELAYED)}">${stillSlot(kind, tier)}</li>`).join("")}</ul><p><b>${made > 1 ? `${whole(made)}× ` : ""}${itemName(kind, tier)}</b></p>`;

export function showFused(kind: Kind, tier: Tier, { made, failed, spent }: FuseResult, all: boolean): void {
  byId("fused-title").textContent = made ? "Deu certo!" : "Nenhuma deu certo";
  const tally = all ? `<p class="mut">${plural(made, "deu certo", "deram certo")}, ${plural(failed, "falhou", "falharam")}. Custou ${whole(spent)} de ouro.</p>` : "";
  byId("fused-body").innerHTML = `${made ? loot(kind, tier, made) : ""}${tally}`;
  openDialog(byId<HTMLDialogElement>("fused"));
}
