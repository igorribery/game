// Onde cada grau do Elixir de Proteção serve. O grau segue a força dos monstros, e não o número do andar.
import { FLOORS, HUNT_TYPES, HUNTS, powerOn, type HuntDef, type HuntId } from "../../../shared/dungeons.js";
import { bestLevel } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { FLOORS_PER_GRADE } from "../../../shared/work.js";
import { backdrop } from "./foes.js";

/** Um grau a cada dez de força. */
export const gradeFor = (power: number): number => Math.ceil(power / FLOORS_PER_GRADE);
const HEAVY = HUNTS.filter((def) => HUNT_TYPES[def.type].heavyAir);
export const MAX_GRADE = Math.max(...HEAVY.map((def) => gradeFor(powerOn(def, FLOORS))));

/** Os andares de ar pesado que pedem este grau, nas masmorras abertas; sem nenhuma, na primeira que pede. */
export function floorsOf(view: GameView, grade: number): { hunt: HuntDef; floors: number[] }[] {
  const all = HEAVY.map((hunt) => ({ hunt, floors: Array.from({ length: FLOORS }, (_, i) => i + 1).filter((floor) => gradeFor(powerOn(hunt, floor)) === grade) }))
    .filter(({ floors }) => floors.length);
  const open = all.filter(({ hunt }) => hunt.level <= bestLevel(view));
  return open.length ? open : all.slice(0, 1);
}

const range = (floors: readonly number[]): string => (floors.length > 1 ? `${floors[0]} a ${floors.at(-1)}` : String(floors[0]));

export const usedIn = (view: GameView, grade: number): string => floorsOf(view, grade).map(({ hunt, floors }) =>
  `${hunt.name} ${range(floors)}`).join(", ");

/** Masmorras lado a lado: o cenário de cada uma ao fundo, com o nome e uma linha por cima. */
export const spotRow = (spots: readonly { id: HuntId; name: string; note: string }[]): string => `<span class="spots">${spots.map(({ id, name, note }, index) =>
  `<span class="spot"><i style="--i:${index};--n:${spots.length};${backdrop(id)}"></i><em>${name}</em><small>${note}</small></span>`).join("")}</span>`;

/** As masmorras em que o grau serve, com os andares. */
export const spotsOf = (view: GameView, grade: number): string => spotRow(floorsOf(view, grade).map(({ hunt, floors }) =>
  ({ id: hunt.id, name: hunt.name, note: `${floors.length > 1 ? "andares" : "andar"} ${range(floors)}` })));
