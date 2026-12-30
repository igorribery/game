// Forja, modo Refinar: a peça que o herói usa, a chance, o custo e o que muda no próximo nível.
import { CLASSES, slotAt, type ClassId, type Place } from "../../../shared/catalog.js";
import { MAX_PLUS, plusAfterFail, refineChance, refineCost, SAFE_PLUS, type RefineResult } from "../../../shared/refine.js";
import type { Hero, Worn } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { heroIn } from "./classes.js";
import { whole } from "./format.js";
import { art } from "./icons.js";
import { compared, pieceHead } from "./piece-info.js";
import { DOLL, placesOf } from "./pieces.js";
import { stillSlot, wornSlot } from "./slots.js";
import type { Store } from "./store.js";
import { portrait, say, screenTitle, send } from "./ui.js";
import { costTile, goldTile } from "./workshop.js";

/** Um nível soma só 1%: com uma casa o ganho sumiria. */
const fine = (value: number): string => value.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

/** Nulo: o primeiro herói do time. */
let pickedClass: ClassId | null = null;
let pickedPlace: Place = "weapon";
let effect: "" | "ok" | "no" = "";

export function resetRefine(): void {
  pickedClass = null;
  pickedPlace = "weapon";
}
export function pickRefine(cls: ClassId, place: Place): void {
  pickedClass = cls;
  pickedPlace = place;
}

export const REFINE_FRAME = `<section class="box pieces"><header>${screenTitle("Peça", "Forja: refino")}<div class="row" role="group" aria-label="O que fazer" data-part="modes"></div></header>
    <div class="in"><div class="tile"><h3>Herói</h3><div class="classes" role="group" aria-label="Herói" data-part="refine-heroes"></div></div>
      <div class="tile"><h3>Peça em uso</h3><div class="places" role="group" aria-label="Peça em uso" data-part="worn"></div></div>
      <div class="tile fill" data-part="refine-about"></div></div></section>
  <section class="box recipe"><header><h2>Refino</h2></header><div class="in" data-part="refine"></div></section>
  <section class="box work"><header><h2 data-part="board-title"></h2></header><div class="in" data-part="board"></div></section>`;

const heroNow = (view: GameView): Hero => (pickedClass && heroIn(view, pickedClass)) || heroIn(view, view.team[0])!;
/** Quem usa arma de duas mãos não tem a mão de fora. */
const placeNow = ({ cls }: Hero): Place => (slotAt(cls, pickedPlace) === null ? "weapon" : pickedPlace);
const wornNow = (hero: Hero): Worn | undefined => hero.gear[slotAt(hero.cls, placeNow(hero))!];

const heroRow = (view: GameView, { cls }: Hero): string => view.heroes.map((hero) =>
  `<button data-key="class-${hero.cls}" data-do="class" data-cls="${hero.cls}" aria-pressed="${hero.cls === cls}">${portrait(hero.cls)}<span>${CLASSES[hero.cls].name}</span></button>`).join("");
const wornRow = (hero: Hero): string => placesOf(hero.cls, [...DOLL.left, ...DOLL.right]).map((place) => wornSlot(hero, place, place === placeNow(hero))).join("");

function about(hero: Hero, worn: Worn | undefined): string {
  if (!worn) return `<p class="mut">${CLASSES[hero.cls].name} não usa nada aqui. Equipe uma peça para refinar.</p>`;
  const { kind, tier, plus = 0 } = worn;
  const full = plus >= MAX_PLUS;
  const next = full ? worn : { kind, tier, plus: plus + 1 };
  return `${pieceHead(kind, tier, `<br><small class="mut">${full ? "No refino máximo" : `Como fica no +${plus + 1}`}</small>`, next.plus)}${compared(next, !full, worn, fine)}`;
}

function missing(view: GameView, worn: Worn): string {
  const { gold, essence } = refineCost(worn);
  return view.gold < gold ? "Falta ouro." : view.essence < essence ? "Falta essência." : "";
}

const failNote = (plus: number): string => (plusAfterFail(plus) < plus ? `Se falhar, a peça desce para +${plusAfterFail(plus)}.` : "Se falhar, a peça continua igual.");

function panel(view: GameView, worn: Worn | undefined): string {
  if (!worn) return "";
  const { kind, tier, plus = 0 } = worn;
  const steps = `<ol class="plus-steps" aria-label="Refino +${plus} de ${MAX_PLUS}">${Array.from({ length: MAX_PLUS }, (_, i) => `<li class="${i < plus ? "on" : ""}${i + 1 === SAFE_PLUS ? " safe" : ""}">+${i + 1}</li>`).join("")}</ol>`;
  if (plus >= MAX_PLUS) return `<div class="tile"><div class="fuse ${effect}">${stillSlot(kind, tier, undefined, plus)}</div>${steps}<p>Esta peça chegou ao refino máximo.</p></div>`;
  const { gold, essence } = refineCost(worn), chance = refineChance(worn), lacks = missing(view, worn);
  return `<div class="tile"><div class="fuse ${effect}">${stillSlot(kind, tier, undefined, plus)}<span class="arrow" aria-hidden="true">›</span>${stillSlot(kind, tier, undefined, plus + 1)}</div>${steps}
      <p><span class="chance">${whole(chance)}%</span> de chegar ao +${plus + 1}</p></div>
    <div class="tile"><h3>Custo</h3><ul class="cost">${goldTile(view.gold, gold)}${essence ? costTile(art("essence"), "Essência", view.essence, essence) : ""}</ul></div>
    <div class="tile"><div class="row"><button class="btn go" data-key="refine" data-do="refine" ${lacks ? "disabled" : ""}>${art("forge", true)}Refinar</button><span class="missing">${lacks}</span></div>
      <small class="mut" title="Cada nível soma 1% ao ataque, à vida e aos atributos da peça. Trocar de peça não leva o refino junto.">${chance < 100 ? `${failNote(plus)} Ela nunca se perde.` : "Este nível não falha."}</small></div>`;
}

export function refineParts(view: GameView): Record<string, string> {
  const hero = heroNow(view), worn = wornNow(hero);
  const parts = { "refine-heroes": heroRow(view, hero), worn: wornRow(hero), "refine-about": about(hero, worn), refine: panel(view, worn) };
  effect = "";
  return parts;
}

function tell({ success, plus }: RefineResult, before: number): void {
  effect = success ? "ok" : "no";
  if (success) say(`Deu certo! A peça está no +${plus}.`, "good");
  else say(plus < before ? `Falhou. A peça desceu para +${plus}.` : "Falhou. A peça continua igual.", "bad");
}

/** Devolve se a ação era do refino. */
export async function refineAction(action: string, data: DOMStringMap, store: Store): Promise<boolean> {
  if (action === "class") pickedClass = data.cls as ClassId;
  else if (action === "worn") pickRefine(data.cls as ClassId, data.place as Place);
  else if (action === "refine") {
    const hero = heroNow(store.view!);
    const { plus = 0 } = wornNow(hero)!;
    const done = await send(store, "/refine", { cls: hero.cls, slot: slotAt(hero.cls, placeNow(hero)) });
    if (done?.result) tell(done.result, plus);
  } else return false;
  return true;
}
