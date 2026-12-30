// Alquimia: o nível do rei no alto, as receitas em fileiras por nível, como as masmorras, e a ficha da escolhida.
import { forceOf } from "../../../shared/balance.js";
import { CLASSES, ELEMENTS, type ClassId, type Element } from "../../../shared/catalog.js";
import { clearFloor } from "../../../shared/combat.js";
import { foeOf, huntById, powerOn } from "../../../shared/dungeons.js";
import { elementsOf, POTION_IDS, POTION_SIZES, POTIONS, type PotionId, type PotionUse } from "../../../shared/potions.js";
import { fighters } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { elixirRecipe, HORN_FROM_GRADE } from "../../../shared/work.js";
import { paintParts } from "./dom.js";
import { floorsOf, gradeFor, MAX_GRADE, spotsOf, usedIn } from "./elixir-info.js";
import { duration, whole } from "./format.js";
import { flask } from "./icons.js";
import { goTo } from "./nav.js";
import { AIR_LOSS, amountOf, effectOf, POTION_TIME, potionIcon, takersOf, USES } from "./potion-info.js";
import { portrait, say, screenTitle, send, toggle, type Tab } from "./ui.js";
import { handleWork, queueBoard, recipeSheet, resetCount, skillBar, typeCount } from "./workshop.js";

type Shelf = "elixir" | PotionUse;
type Choice = { grade: number } | { potion: PotionId };
const SHELVES: Readonly<Record<Shelf, string>> = { elixir: "Proteção", ...USES };
const ABOUT: Readonly<Record<Shelf, string>> = {
  elixir: `Nas masmorras de XP o ar é pesado: sem elixir, o time causa ${AIR_LOSS}.`,
  attack: `Aumenta o dano de um elemento. Cada poção é de um herói só e dura ${POTION_TIME} de caçada.`,
  guard: `Reduz o golpe de um elemento. Cada poção é de um herói só e dura ${POTION_TIME} de caçada.`,
  xp: `Aumenta a XP. Cada poção é de um herói só e dura ${POTION_TIME} de caçada.`,
};

/** Nulo: o elixir do andar em que o time está. */
let chosen: Choice | null = null;
/** Receita pedida de outra tela: a troca de tela a mantém. */
let asked: Choice | null = null;
/** Volta para o elixir do andar atual, ou para o que foi pedido. */
export function resetGrade(): void {
  chosen = asked;
  asked = null;
}
export const alchemyGrade = (): number | null => (chosen && "grade" in chosen ? chosen.grade : null);

function openAt(choice: Choice): void {
  chosen = asked = choice;
  resetCount();
  goTo("alchemy");
}
/** Abre a Alquimia neste grau ou nesta poção. */
export const openGrade = (grade: number): void => openAt({ grade });
export const openPotion = (potion: PotionId): void => openAt({ potion });

const FRAME = `<section class="box brew-top"><div class="in">${screenTitle("Alquimia")}<div data-part="skill"></div></div></section>
  <section class="box grades"><header><div class="row" role="group" aria-label="Tipo de poção" data-part="tabs"></div></header><div class="in"><p data-part="about"></p><div class="brew-rows" data-part="rows" data-scroll="brews"></div></div></section>
  <section class="box recipe"><header><h2 data-part="title"></h2></header><div class="in" data-part="recipe"></div></section>
  <section class="box work"><header><h2>Trabalho</h2></header><div class="in" data-part="board"></div></section>`;

// ---------- elixir ----------
const gradeNow = (view: GameView): number => gradeFor(powerOn(huntById(view.hunt.id), view.hunt.floor));
const GRADES_PER_ROW = 4;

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

// ---------- fileiras ----------
/** `about` é o que vai no meio do cartão: o efeito da poção ou as masmorras do elixir. */
interface Card { key: string; data: string; icon: string; name: string; about: string; level: number; stock: string; label: string; mark?: string }

/** Sem o nível, o cartão fica apagado, mas abre: dá para ver o que a poção faz. */
function brewCard(view: GameView, { key, data, icon, name, about, level, stock, label, mark = "" }: Card, on: boolean, closed = false): string {
  const locked = closed || view.work.skills.alchemy.level < level;
  return `<button class="brew${locked ? " locked" : ""}" data-key="${key}" data-do="brew" ${data} aria-pressed="${on}" aria-label="${label}${locked ? `, exige alquimia ${level}` : ""}">${icon}<b>${name}</b><span>${about}</span>${mark}<small>${locked ? `Exige ${level}` : stock}</small></button>`;
}

const row = (level: number, cards: string[]): string =>
  `<div role="group" aria-label="Alquimia ${level}" style="--n:${cards.length}"><div class="lv" aria-hidden="true"><small>Alquimia</small> ${level}</div>${cards.join("")}</div>`;

function elixirRows(view: GameView, chosenGrade: number): string {
  const cards = Array.from({ length: MAX_GRADE }, (_, i) => i + 1).map((grade) => {
    const doses = view.elixirs[grade] ?? 0;
    return brewCard(view, {
      key: `grade-${grade}`, data: `data-grade="${grade}" data-elixir="${grade}"`, icon: flask(null, "elixir", grade), name: `Grau ${grade}`, about: spotsOf(view, grade), level: elixirRecipe(grade).level,
      stock: `${whole(doses)} doses`, label: `Elixir de grau ${grade}, ${usedIn(view, grade)}, ${whole(doses)} doses`, mark: grade === gradeNow(view) ? '<em class="tag on">Do seu andar</em>' : "",
    }, grade === chosenGrade);
  });
  return Array.from({ length: Math.ceil(cards.length / GRADES_PER_ROW) }, (_, i) => row(elixirRecipe(i * GRADES_PER_ROW + 1).level, cards.slice(i * GRADES_PER_ROW, (i + 1) * GRADES_PER_ROW))).join("");
}

function potionCard(view: GameView, id: PotionId, on: boolean): string {
  const { element, level, name, closed } = POTIONS[id];
  const stock = `${whole(view.potions[id] ?? 0)} no estoque`;
  return brewCard(view, { key: `potion-${id}`, data: `data-potion="${id}"`, icon: potionIcon(id), name: element ? ELEMENTS[element].name : name, about: amountOf(id), level, stock: `Tem ${whole(view.potions[id] ?? 0)}`, label: `${name}, ${effectOf(id)}, ${stock}` }, on, !!closed);
}

function potionRows(view: GameView, use: PotionUse, current: PotionId): string {
  const mine = POTION_IDS.filter((id) => POTIONS[id].use === use);
  const levels = [...new Set(mine.map((id) => POTIONS[id].level))];
  return levels.map((level) => row(level, mine.filter((id) => POTIONS[id].level === level).map((id) => potionCard(view, id, id === current)))).join("");
}

// ---------- ficha ----------
function elixirSheet(view: GameView, grade: number): string {
  const stock = view.elixirs[grade] ?? 0;
  const about = `<div class="brew-head">${flask(null, "elixir", grade)}<ul><li><b>Livra o time todo do ar pesado</b></li><li>1 dose por andar</li></ul></div>
    <h3>Onde serve</h3>${spotsOf(view, grade)}
    <p class="mut">Só nas masmorras de XP. O grau também serve nos andares que pedem um grau menor.</p>
    <p>Você tem <b>${whole(stock)}</b> doses${stock ? `, para cerca de <b>${duration(stockTime(view, grade))}</b> de caçada` : ""}.</p>`;
  // o cenário cobre tudo menos o botão de fazer
  return recipeSheet(view, { grade, count: 1 }, "Lotes de 10 doses", (body) => `<div class="scene-sheet">${about}${body}</div>`);
}

/** Quem aproveita a poção, com o botão de beber agora. */
function takers(view: GameView, id: PotionId): string {
  const heroes = takersOf(view.heroes, id);
  if (!heroes.length) return `<p class="mut">Nenhum herói seu usa golpes de ${ELEMENTS[POTIONS[id].element!].name}.</p>`;
  const { use } = POTIONS[id];
  return `<h3>Dar a um herói</h3><div class="takers">${heroes.map(({ cls, buffs }) => {
    const now = buffs[use];
    const note = now?.id === id ? `Falta ${duration(now.left)}` : now ? `Troca ${amountOf(now.id)}` : "Beber agora";
    return `<button class="btn" data-key="drink-${cls}" data-do="drink" data-cls="${cls}" ${!view.potions[id] || now?.id === id ? "disabled" : ""}>${portrait(cls)}<span><b>${CLASSES[cls].name}</b><small>${note}</small></span></button>`;
  }).join("")}</div>`;
}

function potionSheet(view: GameView, id: PotionId): string {
  const { use, name } = POTIONS[id];
  return `<div class="brew-head">${potionIcon(id)}<ul><li><b>${effectOf(id)}</b></li><li>Dura ${POTION_TIME} de caçada. Parado na vila, o tempo não corre</li><li>Vale só para o herói que beber${use === "xp" ? ", uma por dia" : ""}</li></ul></div>
    <p>Você tem <b>${whole(view.potions[id] ?? 0)}</b> ${name}.</p>
    ${recipeSheet(view, { potion: id, count: 1 }, "Quantidade")}${takers(view, id)}`;
}

// ---------- tela ----------
const choiceIn = (view: GameView): Choice => chosen ?? { grade: Math.min(MAX_GRADE, gradeNow(view)) };
const shelfOf = (choice: Choice): Shelf => ("grade" in choice ? "elixir" : POTIONS[choice.potion].use);

/** A primeira receita de cada aba: o elemento que o time usa ou o que ele enfrenta. */
function firstOf(view: GameView, shelf: Shelf): Choice | null {
  if (shelf === "elixir") return null;
  if (shelf === "xp") return { potion: "xp" };
  const element: Element = shelf === "attack" ? elementsOf(view.team[0])[0] : foeOf(huntById(view.hunt.id), view.hunt.floor).element;
  const size = Math.max(0, POTION_SIZES.findLastIndex(({ level }) => level <= view.work.skills.alchemy.level));
  return { potion: `${shelf}_${element}_${size as 0 | 1 | 2}` };
}

export const alchemyTab: Tab = {
  layout: "craft brews",
  render(root, store) {
    const view = store.view!;
    const choice = choiceIn(view), shelf = shelfOf(choice);
    paintParts(root, FRAME, {
      skill: skillBar(view, "alchemy"),
      tabs: (Object.keys(SHELVES) as Shelf[]).map((one) => toggle(one === shelf, SHELVES[one], `shelf-${one}`, "shelf", `data-shelf="${one}"`)).join(""),
      about: ABOUT[shelf],
      rows: "grade" in choice ? elixirRows(view, choice.grade) : potionRows(view, POTIONS[choice.potion].use, choice.potion),
      title: "grade" in choice ? `Elixir de Proteção, grau ${choice.grade}` : POTIONS[choice.potion].name,
      recipe: "grade" in choice ? elixirSheet(view, choice.grade) : potionSheet(view, choice.potion),
      board: queueBoard(view, "alchemy"),
    });
  },
  async handle(action, data, store) {
    if (action === "shelf") {
      chosen = firstOf(store.view!, data.shelf as Shelf);
      resetCount();
    } else if (action === "brew") {
      chosen = data.potion ? { potion: data.potion as PotionId } : { grade: Number(data.grade) };
      resetCount();
      return { reveal: ".recipe" };
    } else if (action === "drink") {
      const choice = choiceIn(store.view!);
      if (!("potion" in choice)) return;
      const cls = data.cls as ClassId;
      if (await send(store, "/drink", { cls, potion: choice.potion })) say(`${CLASSES[cls].name} bebeu: ${effectOf(choice.potion)}.`, "good");
    } else await handleWork(action, data, { ...choiceIn(store.view!), count: 1 }, store);
  },
  input(key, value) {
    if (key !== "make") return false;
    typeCount(value);
    return true;
  },
};
