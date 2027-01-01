// O baú de varinhas dos chefes: um espaço no inventário e a ficha em que o jogador escolhe as três.
import { FIRST_WANDS } from "../../../shared/bosses.js";
import { SKILLS, type WandId } from "../../../shared/catalog.js";
import type { GameView } from "../../../shared/view.js";
import { trainable, trainedBy, trainerName, WAND_SIZES, wandName } from "../../../shared/wands.js";
import { whole } from "./format.js";
import { art, wandIcon } from "./icons.js";
import type { Store } from "./store.js";
import { button, say, send } from "./ui.js";

/** O baú com uma varinha do tamanho na frente. As maestrias são do jogador: o cajado só mostra o tamanho. */
export const wandChestIcon = (size: number): string => `<span class="wand-chest">${art("chest")}${wandIcon("fire", size)}</span>`;

export function wandChestSlots({ wandChests }: GameView, picked: number | null): string {
  return wandChests.map((count, size) => {
    const name = `Baú de varinhas ${WAND_SIZES[size].name}`;
    return count ? `<button class="slot boss-chest" data-key="wand-chest-${size}" data-do="pick-wand-chest" data-size="${size}" aria-pressed="${size === picked}"
      title="${name}" aria-label="${name}, ${whole(count)} para abrir">${wandChestIcon(size)}<b class="n">${whole(count)}</b></button>` : "";
  }).join("");
}

const countOf = (picks: readonly WandId[], id: WandId): number => picks.filter((one) => one === id).length;

/** Uma linha por varinha, com quantas dela vão no baú. */
function row(id: WandId, size: number, picks: readonly WandId[]): string {
  const count = countOf(picks, id), name = trainerName(id), full = picks.length >= FIRST_WANDS;
  const step = (sign: string, action: string, label: string, off: boolean) =>
    button(sign, `${action}-${id}`, action, { size: "small", off, attrs: `data-skill="${id}" aria-label="${label} ${name}"` });
  return `<li class="${count ? "on" : ""}" data-wand="${id}:${size}">${wandIcon(id, size)}<span><b>${name}</b><small>${trainedBy(id).map((skill) => SKILLS[skill].name).join(" e ")}</small></span>
    <span class="steps">${step("−", "drop-wand", "Tirar", !count)}<b>${count}</b>${step("+", "add-wand", "Escolher", full)}</span></li>`;
}

export function wandChestSheet(view: GameView, size: number, picks: readonly WandId[]): string {
  const left = FIRST_WANDS - picks.length;
  const { name, charges } = WAND_SIZES[size];
  return `<div class="piece-head">${wandChestIcon(size)}<div><b>Baú de varinhas ${name}</b><br><span class="tag">${whole(charges)} cargas cada</span> <span class="tag">Guardados: ${whole(view.wandChests[size])}</span></div></div>
    <h3>Escolha ${FIRST_WANDS}: ${picks.length} de ${FIRST_WANDS}</h3><ul class="wand-picks">${trainable(view).map((id) => row(id, size, picks)).join("")}</ul>
    ${button(left ? `Falta escolher ${left}` : `${art("chest", true)}Abrir`, "open-wand-chest", "open-wand-chest", { kind: "main", wide: true, off: left > 0, attrs: "data-main" })}`;
}

/** Devolve se o baú abriu. */
export async function openWands(store: Store, size: number, picks: readonly WandId[]): Promise<boolean> {
  if (!(await send(store, "/open-wands", { size, picks }))) return false;
  say(`Você ganhou: ${[...new Set(picks)].map((id) => `${countOf(picks, id)}× ${wandName(id, size)}`).join(", ")}.`, "good");
  return true;
}
