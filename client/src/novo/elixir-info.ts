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

interface Spot { hunt: HuntDef; floors: number[]; open: boolean }

/** Todos os andares de ar pesado que pedem este grau. `open`: o melhor herói já tem nível para a masmorra. */
export const floorsOf = (view: GameView, grade: number): Spot[] => HEAVY
  .map((hunt) => ({ hunt, open: hunt.level <= bestLevel(view), floors: Array.from({ length: FLOORS }, (_, i) => i + 1).filter((floor) => gradeFor(powerOn(hunt, floor)) === grade) }))
  .filter(({ floors }) => floors.length);

const range = (floors: readonly number[]): string => (floors.length > 1 ? `${floors[0]} a ${floors.at(-1)}` : String(floors[0]));

export const usedIn = (view: GameView, grade: number): string => floorsOf(view, grade).map(({ hunt, floors, open }) =>
  `${hunt.name} ${range(floors)}${open ? "" : ` (exige nível ${hunt.level})`}`).join(", ");

/** Masmorras lado a lado: o cenário de cada uma ao fundo, com o nome e uma linha por cima. `needs`: o nível que a abre, nas fechadas. `listed`: uma linha por masmorra, onde não há largura para todas. `opens`: cada uma é um botão com a ação "hunt", que leva a ela. */
export const spotRow = (spots: readonly { id: HuntId; name: string; note: string; needs?: number }[], { listed = false, opens = false } = {}): string => `<span class="spots${listed ? " listed" : ""}${spots.length > 2 ? " many" : ""}">${spots.map(({ id, name, note, needs }, index) =>
  `<${opens ? `button type="button" data-key="hunt-${id}" data-do="hunt" data-id="${id}" title="Abrir ${name}"` : "span"} class="spot${needs ? " shut" : ""}"><i style="--i:${index};--n:${spots.length};${backdrop(id)}"></i><em>${name}</em><small>${note}</small>${needs ? `<small class="needs">Nível ${needs}</small>` : ""}</${opens ? "button" : "span"}>`).join("")}</span>`;

/** As masmorras em que o grau serve, com os andares, também as que ainda estão fechadas. `card`: no cartão, que é estreito. */
export function spotsOf(view: GameView, grade: number, card = false): string {
  const all = floorsOf(view, grade), listed = card && all.length > 1;
  return spotRow(all.map(({ hunt, floors, open }) =>
    ({ id: hunt.id, name: hunt.name, note: `${listed ? "" : floors.length > 1 ? "andares " : "andar "}${range(floors)}`, ...(!open && { needs: hunt.level }) })), { listed });
}
