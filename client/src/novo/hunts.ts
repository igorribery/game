// Ordens da caçada: ir a um andar, travar, entrar, sair e enfrentar o boss.
import { FLOORS, HUNT_TYPES, huntById, reachOf, type HuntDef, type HuntId } from "../../../shared/dungeons.js";
import { bestLevel, fighters, openFloor } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import type { Store } from "./store.js";
import { say, send } from "./ui.js";

/** O que a ficha das Masmorras mostra: um andar ou o boss. */
export type Choice = number | "boss";

/** Escolhido na trilha e ainda não enviado. Nulo: o de sempre. */
let picked: Choice | null = null;
export const pickedChoice = (): Choice | null => picked;
export function pickFloor(choice: Choice | null): void {
  picked = choice;
}

let reaches = new Map<HuntId, number>();
/** O time para o qual as contas guardadas valem. */
let measured = "";
/** Último andar que o time vence na masmorra, com elixir quando o ar é pesado. A conta é longa: vale até o time mudar. */
export function reachIn(view: GameView, hunt: HuntDef): number {
  const team = fighters(view);
  const now = JSON.stringify(team);
  if (now !== measured) [reaches, measured] = [new Map(), now];
  if (!reaches.has(hunt.id)) reaches.set(hunt.id, reachOf(team, hunt));
  return reaches.get(hunt.id)!;
}

/** Quem já caça em um lugar pode continuar nele, mesmo que a exigência tenha mudado. */
export const isOpen = (hunt: HuntDef, view: GameView): boolean => hunt.id === view.hunt.id || hunt.level <= bestLevel(view);
export const isThere = (hunt: HuntDef, view: GameView): boolean => hunt.id === view.hunt.id && view.activity === "dungeon";
export const isFighting = (hunt: HuntDef, view: GameView): boolean => isThere(hunt, view) && view.hunt.challenge;
export const hasHeavyAir = (hunt: HuntDef): boolean => HUNT_TYPES[hunt.type].heavyAir;

/** Andar em que a masmorra abre: onde o time está ou, nas outras, o último liberado. */
export const homeFloor = (hunt: HuntDef, view: GameView): number => (hunt.id === view.hunt.id ? view.hunt.floor : openFloor(view, hunt.id));

export const canChallenge = (hunt: HuntDef, view: GameView): boolean =>
  isOpen(hunt, view) && (view.cleared[hunt.id] ?? 0) >= FLOORS && (view.keys[hunt.id] ?? 0) > 0 && !isFighting(hunt, view);

/** Envia uma ordem de caçada. Devolve se o servidor aceitou. */
let onFloorOrder: (view: GameView) => void = () => {};
/** Quem encena a luta quer saber quando o jogador manda o time para um andar. */
export function followFloorOrders(listener: (view: GameView) => void): void {
  onFloorOrder = listener;
}

export async function orderHunt(action: string, { id, floor }: DOMStringMap, store: Store): Promise<boolean> {
  if (action === "train") return (await send(store, "/train", {})) !== null;
  const { hunt } = store.view!;
  const target = (id ?? hunt.id) as HuntId;
  const here = { id: hunt.id, floor: hunt.floor, locked: hunt.locked };
  const orders: Record<string, () => [string, object]> = {
    enter: () => ["/hunt", { id: target, floor: typeof picked === "number" ? picked : homeFloor(huntById(target), store.view!), locked: hunt.locked }],
    return: () => ["/hunt", here],
    floor: () => ["/hunt", { ...here, floor: Number(floor) }],
    lock: () => ["/hunt", { ...here, locked: !hunt.locked }],
    boss: () => ["/boss", { id: target }],
  };
  if (!orders[action] || !(await send(store, ...orders[action]()))) return false;
  if (action === "floor" || action === "enter") onFloorOrder(store.view!);
  say("");
  picked = null;
  return true;
}
