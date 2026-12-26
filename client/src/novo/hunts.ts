// Escolha da hunt e do andar.
import { HUNTS, KINDS, type HuntDef, type HuntId } from "../../../shared/catalog.js";
import type { GameView } from "../../../shared/view.js";
import { paint } from "./dom.js";
import type { Store } from "./store.js";
import { say, send } from "./ui.js";

/** Andar digitado e ainda não enviado. */
let wantedFloor: number | null = null;

const percent = (value: number, name: string): string => {
  const change = Math.round((value - 1) * 100);
  return change ? `${change > 0 ? "+" : "−"}${Math.abs(change)}% ${name}` : "";
};

function benefits(hunt: HuntDef): string {
  const favorite = hunt.favorite === null ? "2× dourados" : `2× ${KINDS[hunt.favorite].toLowerCase()}`;
  return [percent(hunt.xp, "XP"), percent(hunt.gold, "ouro"), favorite].filter(Boolean).join(", ");
}

function floorNote({ floor, home, locked, wins, need }: GameView["hunt"]): string {
  if (!locked) return `${wins} de ${need} vitórias para subir.`;
  return floor === home ? "O grupo fica neste andar." : `O grupo recuou. ${wins} de ${need} vitórias para voltar.`;
}

export function renderHunts(zones: HTMLElement, floors: HTMLElement, store: Store): void {
  const { hunt, record } = store.view!;
  paint(zones, HUNTS.map((h) => {
    const locked = h.record > record;
    return `<button data-key="hunt-${h.id}" data-do="hunt" data-id="${h.id}" aria-pressed="${h.id === hunt.id}" ${locked ? "disabled" : ""}>
      <b>${h.name}</b><small>${locked ? `Abre no andar ${h.record}` : benefits(h)}</small></button>`;
  }).join(""));
  paint(floors, `<div class="row">
    <label class="row" for="floor-input">Andar</label>
    <input id="floor-input" data-key="floor" type="number" inputmode="numeric" min="1" max="${record}" value="${wantedFloor ?? hunt.floor}">
    <button class="btn" data-key="go" data-do="go">Ir</button>
    <button class="btn ${hunt.locked ? "go" : ""}" data-key="lock" data-do="lock" aria-pressed="${hunt.locked}">${hunt.locked ? `Travado no andar ${hunt.home}` : "Travar neste andar"}</button>
  </div>
  <p class="mut">${floorNote(hunt)} Recorde: andar ${record}.</p>`);
}

export function typeFloor(value: string): void {
  wantedFloor = value === "" ? null : Number(value);
}

export async function handleHunt(action: string, { id }: DOMStringMap, store: Store): Promise<void> {
  const { hunt, record } = store.view!;
  const current = Math.min(hunt.floor, record);
  const orders: Record<string, { id: HuntId; floor: number; locked: boolean }> = {
    hunt: { id: id as HuntId, floor: Math.min(hunt.locked ? hunt.home : hunt.floor, record), locked: hunt.locked },
    go: { id: hunt.id, floor: wantedFloor ?? current, locked: hunt.locked },
    lock: { id: hunt.id, floor: current, locked: !hunt.locked },
  };
  if (!(await send(store, "/hunt", orders[action]))) return;
  say("");
  wantedFloor = null;
}
