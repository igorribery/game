// Alquimia: o Elixir de Proteção, que livra o time do ar pesado das masmorras de XP.
import { forceOf } from "../../../shared/balance.js";
import { clearFloor } from "../../../shared/combat.js";
import { foeOf, HUNT_TYPES, HUNTS } from "../../../shared/dungeons.js";
import { bestLevel, fighters } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { elixirRecipe, FLOORS_PER_GRADE } from "../../../shared/work.js";
import { paintParts } from "./dom.js";
import { duration, whole } from "./format.js";
import { art } from "./icons.js";
import { screenTitle, type Tab } from "./ui.js";
import { boardTitle, handleWork, recipeSheet, resetCount, typeCount, workBoard } from "./workshop.js";

/** Nulo: o grau do andar em que o time está. */
let chosen: number | null = null;
/** Volta para o grau do andar atual. */
export function resetGrade(): void {
  chosen = null;
}

const FRAME = `<section class="box grades"><header>${screenTitle("Elixir de Proteção", "Alquimia: Elixir de Proteção")}</header><div class="in">
    <p>Nas masmorras de XP o ar é pesado: sem elixir, o time causa metade do dano. Cada dose protege por um andar inteiro e é bebida sozinha.</p>
    <div class="grade-list" role="group" aria-label="Grau do elixir" data-part="grades"></div></div></section>
  <section class="box recipe"><header><h2 data-part="title"></h2></header><div class="in" data-part="recipe"></div></section>
  <section class="box work"><header><h2 data-part="board-title"></h2></header><div class="in" data-part="board"></div></section>`;

const gradeFor = (floor: number): number => Math.ceil(floor / FLOORS_PER_GRADE);
const gradeNow = (view: GameView): number => gradeFor(Math.min(view.hunt.floor, view.record));
const known = (view: GameView): number => Math.floor((view.work.skills.alchemy.level + 1) / 2);

/** Quanto tempo as doses duram com este time, no último andar do grau que ele já alcançou. */
function stockTime(view: GameView, grade: number): number {
  const floor = Math.min(grade * FLOORS_PER_GRADE, view.record);
  const hunt = HUNTS.findLast((def) => HUNT_TYPES[def.type].heavyAir && def.level <= bestLevel(view)) ?? HUNTS.find((def) => HUNT_TYPES[def.type].heavyAir)!;
  return (view.elixirs[grade] ?? 0) * clearFloor(forceOf(fighters(view), foeOf(hunt, floor)), floor).seconds;
}

function gradeButton(view: GameView, grade: number, current: number): string {
  const { level } = elixirRecipe(grade);
  const locked = view.work.skills.alchemy.level < level;
  return `<button class="${locked ? "locked" : ""}" data-key="grade-${grade}" data-do="grade" data-grade="${grade}" aria-pressed="${grade === current}">
    ${art("alchemy")}<span><b>Grau ${grade}</b><small class="mut">até o andar ${grade * FLOORS_PER_GRADE}</small></span>${grade === gradeNow(view) ? '<span class="tag on">Do seu andar</span>' : ""}<em>${locked ? `nível ${level}` : `${whole(view.elixirs[grade] ?? 0)} doses`}</em></button>`;
}

const gradeList = (view: GameView, grade: number): string =>
  Array.from({ length: Math.max(gradeFor(view.record), known(view), grade) + 1 }, (_, i) => gradeButton(view, i + 1, grade)).join("");

function stockNote(view: GameView, grade: number): string {
  const stock = view.elixirs[grade] ?? 0;
  return `<p>Você tem <b>${whole(stock)}</b> doses${stock ? `, para cerca de <b>${duration(stockTime(view, grade))}</b> de caçada` : ""}.</p>`;
}

export const alchemyTab: Tab = {
  layout: "craft",
  render(root, store) {
    const view = store.view!;
    const grade = chosen ?? gradeNow(view);
    paintParts(root, FRAME, {
      grades: gradeList(view, grade), title: `Receita do grau ${grade}`, recipe: `${stockNote(view, grade)}${recipeSheet(view, { grade, count: 1 }, "Lotes de 10 doses")}`,
      "board-title": boardTitle(view, "alchemy"), board: workBoard(view, "alchemy"),
    });
  },
  async handle(action, data, store) {
    if (action === "grade") {
      chosen = Number(data.grade);
      resetCount();
      return;
    }
    await handleWork(action, data, { grade: chosen ?? gradeNow(store.view!), count: 1 }, store);
  },
  input(key, value) {
    if (key !== "make") return false;
    typeCount(value);
    return true;
  },
};
