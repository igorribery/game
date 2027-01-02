// O resultado da fusão: as peças que deram certo aparecem uma a uma.
import type { Kind, Tier } from "../../../shared/catalog.js";
import { byId } from "./dom.js";
import { whole } from "./format.js";
import { itemName, stillSlot } from "./slots.js";
import { openDialog, tags } from "./ui.js";

/** Depois desta, as peças entram juntas, para a lista grande não demorar. */
const LAST_DELAYED = 20;
const plural = (n: number, one: string, many: string): string => `${whole(n)} ${n === 1 ? one : many}`;

/** Peças diferentes já se mostram sozinhas: o nome só aparece quando é um só. */
function loot(made: readonly Kind[], tier: Tier): string {
  const slots = made.map((kind, i) => `<li style="--n:${Math.min(i, LAST_DELAYED)}">${stillSlot(kind, tier)}</li>`).join("");
  const name = made.every((kind) => kind === made[0]) ? `<p><b>${made.length > 1 ? `${whole(made.length)}× ` : ""}${itemName(made[0], tier)}</b></p>` : "";
  return `<ul class="loot">${slots}</ul>${name}`;
}

export function showFused(made: readonly Kind[], tier: Tier, { failed, spent }: { failed: number; spent: number }, all: boolean): void {
  byId("fused-title").textContent = made.length ? "Deu certo!" : "Nenhuma deu certo";
  const tally = all ? tags(plural(made.length, "deu certo", "deram certo"), plural(failed, "falhou", "falharam"), `Custou ${whole(spent)} de ouro`) : "";
  byId("fused-body").innerHTML = `${made.length ? loot(made, tier) : ""}${tally}`;
  openDialog(byId<HTMLDialogElement>("fused"));
}
