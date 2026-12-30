// Equipar e tirar peças na tela Heróis.
import { CLASSES, PIECES, slotAt, type ClassId, type Kind, type Place, type Tier } from "../../../shared/catalog.js";
import type { Worn } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { heroIn } from "./classes.js";
import { itemName } from "./slots.js";
import type { Store } from "./store.js";
import { confirmed, say, send } from "./ui.js";

/** Botão de equipar ou, no lugar dele, por que não dá. `data-main` é a ação principal da peça escolhida. */
export function equipButton(view: GameView, { kind, tier, plus = 0 }: Worn, wide = ""): string {
  const { cls, slot, level } = PIECES[kind];
  const { name } = CLASSES[cls];
  const hero = heroIn(view, cls);
  if (!hero) return `<p class="need">Só ${name} usa, e ainda não foi recrutado.</p>`;
  if (hero.level < level) return `<p class="need">Exige nível <b>${level}</b>. ${name} está no <b>${hero.level}</b>.</p>`;
  const worn = hero.gear[slot];
  const same = worn?.kind === kind && worn.tier === tier && (worn.plus ?? 0) === plus;
  return `<button class="btn go ${wide}" data-key="equip" data-main data-do="equip" data-kind="${kind}" data-tier="${tier}" data-plus="${plus}" ${same ? "disabled" : ""}>${same ? "Já está usando" : "Equipar"}</button>`;
}
export const takeOffButton = (cls: ClassId, place: Place, wide = ""): string =>
  `<button class="btn ${wide || "sm"}" data-key="takeoff" data-main data-do="takeoff" data-cls="${cls}" data-place="${place}">Tirar</button>`;

export async function equipPiece(store: Store, data: DOMStringMap): Promise<boolean> {
  const kind = Number(data.kind) as Kind, tier = Number(data.tier) as Tier, plus = Number(data.plus ?? 0);
  const { cls } = PIECES[kind];
  if (!(await send(store, "/equip", { cls, kind, tier, plus }))) return false;
  say(`${CLASSES[cls].name} equipou ${itemName(kind, tier, plus)}.`, "good");
  return true;
}

/** Quem não poderia vestir a peça de novo confirma antes. */
export async function takeOff(store: Store, data: DOMStringMap): Promise<boolean> {
  const cls = data.cls as ClassId;
  const hero = heroIn(store.view!, cls)!;
  const slot = slotAt(cls, data.place as Place)!;
  const worn = hero.gear[slot];
  if (!worn) return false;
  const { name, level } = PIECES[worn.kind];
  const question = `${name} exige nível ${level}, e ${CLASSES[cls].name} está no ${hero.level}. Se tirar agora, só volta a usar quando chegar lá. Tirar?`;
  if (level > hero.level && !(await confirmed(question, "Tirar a peça"))) return false;
  if (!(await send(store, "/unequip", { cls, slot }))) return false;
  say(`${CLASSES[cls].name} tirou ${name}. A peça foi para o inventário.`, "good");
  return true;
}

export async function equipBest(store: Store): Promise<void> {
  if (await send(store, "/equip", { best: true })) say("Cada herói está com as melhores peças.", "good");
}
