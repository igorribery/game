// Alquimia: o Elixir de Proteção, que livra o time do ar pesado das masmorras de XP.
import { forceOf } from "../../../shared/balance.js";
import { clearFloor } from "../../../shared/combat.js";
import { FLOORS, foeOf, HUNT_TYPES, huntById, HUNTS, powerOn, type HuntDef } from "../../../shared/dungeons.js";
import { bestLevel, fighters } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { elixirRecipe, FLOORS_PER_GRADE, HORN_FROM_GRADE } from "../../../shared/work.js";
import { paintParts } from "./dom.js";
import { duration, whole } from "./format.js";
import { art } from "./icons.js";
import { goTo } from "./nav.js";
import { screenTitle, type Tab } from "./ui.js";
import { boardTitle, handleWork, recipeSheet, resetCount, typeCount, workBoard } from "./workshop.js";

/** Nulo: o grau do andar em que o time está. */
let chosen: number | null = null;
/** Grau pedido de outra tela: a troca de tela o mantém. */
let asked: number | null = null;
/** Volta para o grau do andar atual, ou para o que foi pedido. */
export function resetGrade(): void {
  chosen = asked;
  asked = null;
}
export const alchemyGrade = (): number | null => chosen;

/** Abre a Alquimia neste grau. */
export function openGrade(grade: number): void {
  chosen = asked = grade;
  resetCount();
  goTo("alchemy");
}

const FRAME = `<section class="box grades"><header>${screenTitle("Elixir de Proteção", "Alquimia: Elixir de Proteção")}</header><div class="in">
    <p>Nas masmorras de XP o ar é pesado: sem elixir, o time causa metade do dano. Cada dose protege por um andar inteiro e é bebida sozinha.</p>
    <div class="grade-list" role="group" aria-label="Grau do elixir" data-part="grades"></div></div></section>
  <section class="box recipe"><header><h2 data-part="title"></h2></header><div class="in" data-part="recipe"></div></section>
  <section class="box work"><header><h2 data-part="board-title"></h2></header><div class="in" data-part="board"></div></section>`;

/** O grau olha a força dos monstros: um a cada dez. */
const gradeFor = (power: number): number => Math.ceil(power / FLOORS_PER_GRADE);
const gradeNow = (view: GameView): number => gradeFor(powerOn(huntById(view.hunt.id), view.hunt.floor));
const HEAVY = HUNTS.filter((def) => HUNT_TYPES[def.type].heavyAir);
const MAX_GRADE = Math.max(...HEAVY.map((def) => gradeFor(powerOn(def, FLOORS))));

/** Os andares de ar pesado que pedem este grau, nas masmorras abertas; sem nenhuma, na primeira que pede. */
function floorsOf(view: GameView, grade: number): { hunt: HuntDef; floors: number[] }[] {
  const all = HEAVY.map((hunt) => ({ hunt, floors: Array.from({ length: FLOORS }, (_, i) => i + 1).filter((floor) => gradeFor(powerOn(hunt, floor)) === grade) }))
    .filter(({ floors }) => floors.length);
  const open = all.filter(({ hunt }) => hunt.level <= bestLevel(view));
  return open.length ? open : all.slice(0, 1);
}

const usedIn = (view: GameView, grade: number): string => floorsOf(view, grade).map(({ hunt, floors }) =>
  `${hunt.name} ${floors.length > 1 ? `${floors[0]} a ${floors.at(-1)}` : floors[0]}`).join(", ");
const known = (view: GameView): number => Math.floor((view.work.skills.alchemy.level + 1) / 2);

/** Quanto tempo as doses duram com este time, no andar mais forte que pede o grau. */
function stockTime(view: GameView, grade: number): number {
  const { hunt, floors } = floorsOf(view, grade).at(-1)!;
  const floor = floors.at(-1)!;
  return (view.elixirs[grade] ?? 0) * clearFloor(forceOf(fighters(view), foeOf(hunt, floor)), floor).seconds;
}

/** O grau do andar atual, levado para dentro da faixa que usa o material. */
export function openAlchemy(view: GameView, material: "slime" | "horn"): void {
  openGrade(material === "slime" ? Math.min(gradeNow(view), HORN_FROM_GRADE - 1) : Math.max(gradeNow(view), HORN_FROM_GRADE));
}

function gradeButton(view: GameView, grade: number, current: number): string {
  const { level } = elixirRecipe(grade);
  const locked = view.work.skills.alchemy.level < level;
  return `<button class="${locked ? "locked" : ""}" data-key="grade-${grade}" data-do="grade" data-grade="${grade}" data-elixir="${grade}" aria-pressed="${grade === current}">
    ${art("alchemy")}<span><b>Grau ${grade}</b><small class="mut">${usedIn(view, grade)}</small></span>${grade === gradeNow(view) ? '<span class="tag on">Do seu andar</span>' : ""}<em>${locked ? `nível ${level}` : `${whole(view.elixirs[grade] ?? 0)} doses`}</em></button>`;
}

const gradeList = (view: GameView, grade: number): string =>
  Array.from({ length: Math.min(MAX_GRADE, Math.max(gradeFor(view.record), known(view), grade) + 1) }, (_, i) => gradeButton(view, i + 1, grade)).join("");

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
