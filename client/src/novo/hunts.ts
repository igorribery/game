// Ordens da caçada: ir, travar, entrar e sair. O andar digitado vale nas Masmorras e na Caçada.
import { maxFloorOf } from "../../../shared/combat.js";
import { HUNT_TYPES, wingsOf, type HuntDef, type HuntId } from "../../../shared/dungeons.js";
import { bestLevel, fighters } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import type { Store } from "./store.js";
import { say, send } from "./ui.js";

/** Andar digitado e ainda não enviado. */
let wantedFloor: number | null = null;
export const typedFloor = (): number | null => wantedFloor;
export function typeFloor(value: string): void {
  wantedFloor = value === "" ? null : Number(value);
}

let reaches = new Map<HuntId, number>();
/** O time para o qual as contas guardadas valem. */
let measured = "";
/** Último andar que o time vence na masmorra, com elixir quando o ar é pesado. A conta é longa: vale até o time mudar. */
export function reachIn(view: GameView, hunt: HuntDef): number {
  const team = fighters(view);
  const now = JSON.stringify(team);
  if (now !== measured) [reaches, measured] = [new Map(), now];
  if (!reaches.has(hunt.id)) reaches.set(hunt.id, maxFloorOf(team, wingsOf(hunt)));
  return reaches.get(hunt.id)!;
}

/** Quem já caça em um lugar pode continuar nele, mesmo que a exigência tenha mudado. */
export const isOpen = (hunt: HuntDef, view: GameView): boolean => hunt.id === view.hunt.id || hunt.level <= bestLevel(view);
export const isThere = (hunt: HuntDef, view: GameView): boolean => hunt.id === view.hunt.id && view.activity === "dungeon";
export const hasHeavyAir = (hunt: HuntDef): boolean => HUNT_TYPES[hunt.type].heavyAir;

/** Campo do andar. Enter aperta o botão que tem a chave `confirm`. */
export const floorField = (id: string, floor: number, record: number, confirm: string): string =>
  `<label for="${id}">Andar</label><input id="${id}" class="floor" data-key="${id}" data-confirm="${confirm}" type="number" inputmode="numeric" min="1" max="${record}" value="${wantedFloor ?? floor}">`;

/** Envia uma ordem de caçada. Devolve se o servidor aceitou. */
export async function orderHunt(action: string, { id }: DOMStringMap, store: Store): Promise<boolean> {
  if (action === "train") return (await send(store, "/train", {})) !== null;
  const { hunt, record } = store.view!;
  const current = Math.min(hunt.floor, record);
  const wanted = wantedFloor ?? current;
  const orders: Record<string, { id: HuntId; floor: number; locked: boolean }> = {
    enter: { id: (id ?? hunt.id) as HuntId, floor: wanted, locked: hunt.locked },
    return: { id: hunt.id, floor: current, locked: hunt.locked },
    go: { id: hunt.id, floor: wanted, locked: hunt.locked },
    lock: { id: hunt.id, floor: current, locked: !hunt.locked },
  };
  if (!orders[action] || !(await send(store, "/hunt", orders[action]))) return false;
  say("");
  wantedFloor = null;
  return true;
}
