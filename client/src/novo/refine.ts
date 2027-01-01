// Forja, modo Refinar: a peça em uso ou guardada, a chance, o custo e o que muda no próximo nível.
import { CLASSES, PIECES, slotAt, TIERS, type ClassId, type Kind, type Place, type Tier } from "../../../shared/catalog.js";
import { ownedOf } from "../../../shared/items.js";
import { MAX_PLUS, plusAfterFail, refineChance, refineCost, REFINE_CHANCES, SAFE_PLUS, type RefineResult } from "../../../shared/refine.js";
import type { Hero, Worn } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { heroIn } from "./classes.js";
import { whole } from "./format.js";
import { art } from "./icons.js";
import { compared, pieceHead } from "./piece-info.js";
import { DOLL, placesOf, stacksOf } from "./pieces.js";
import { stackSlot, stillSlot, wornSlot } from "./slots.js";
import type { Store } from "./store.js";
import { portrait, say, screenTitle, send, tags, emptyState, button } from "./ui.js";
import { costTile, goldTile } from "./workshop.js";

/** Um nível soma só 1%: com uma casa o ganho sumiria. */
const fine = (value: number): string => value.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

/** Nulo: o primeiro herói do time. */
let pickedClass: ClassId | null = null;
let pickedPlace: Place = "weapon";
/** A peça guardada escolhida. Nulo: a que o herói usa em `pickedPlace`. */
let stored: Worn | null = null;
let effect: "" | "ok" | "no" = "";

export function resetRefine(): void {
  pickedClass = null;
  pickedPlace = "weapon";
  stored = null;
}
export function pickRefine(cls: ClassId, place: Place): void {
  pickedClass = cls;
  pickedPlace = place;
  stored = null;
}
/** Escolhe uma peça guardada, na vocação que a usa. */
export function pickStored({ kind, tier, plus = 0 }: Worn): void {
  pickedClass = PIECES[kind].cls;
  stored = { kind, tier, plus };
}

export const REFINE_FRAME = `<section class="box pieces refining"><header>${screenTitle("Peça", "Forja: refino", true)}<div class="rail" role="group" aria-label="O que fazer" data-part="modes"></div></header>
    <div class="in"><div class="tile"><h3>Herói</h3><div class="classes" role="group" aria-label="Herói" data-part="refine-heroes"></div></div>
      <div class="tile"><h3>Em uso</h3><div class="places" role="group" aria-label="Peças em uso" data-part="worn"></div></div>
      <div class="tile fill spare"><h3>Guardadas</h3><div class="fill" data-part="spare"></div></div></div></section>
  <section class="box recipe"><header><h2>Refino</h2></header><div class="in" data-part="refine"></div></section>
  <section class="box work"><header><h2>Ficha</h2></header><div class="in" data-part="refine-about"></div></section>`;

const heroNow = (view: GameView): Hero => (pickedClass && heroIn(view, pickedClass)) || heroIn(view, view.team[0])!;
/** Quem usa arma de duas mãos não tem a mão de fora. */
const placeNow = ({ cls }: Hero): Place => (slotAt(cls, pickedPlace) === null ? "weapon" : pickedPlace);
/** A guardada que foi vendida, vestida ou fundida deixa de estar escolhida. */
const storedNow = (view: GameView): Worn | null => (stored && ownedOf(view, stored) ? stored : null);
const pieceNow = (view: GameView, hero: Hero): Worn | undefined => storedNow(view) ?? hero.gear[slotAt(hero.cls, placeNow(hero))!];

const heroRow = (view: GameView, { cls }: Hero): string => view.heroes.map((hero) =>
  `<button data-key="class-${hero.cls}" data-do="class" data-cls="${hero.cls}" aria-pressed="${hero.cls === cls}">${portrait(hero.cls)}<span>${CLASSES[hero.cls].name}</span></button>`).join("");
const wornRow = (hero: Hero, inUse: boolean): string => placesOf(hero.cls, [...DOLL.left, ...DOLL.right]).map((place) => wornSlot(hero, place, inUse && place === placeNow(hero))).join("");

/** As peças guardadas da vocação, também as de nível acima do herói. */
function spareGrid(view: GameView, { cls }: Hero): string {
  const stacks = stacksOf(view.bag, { cls, place: null }, view.refined), now = storedNow(view);
  if (!stacks.length) return emptyState("Nenhuma peça guardada desta vocação");
  const isNow = (one: Worn): boolean => now?.kind === one.kind && now.tier === one.tier && (now.plus ?? 0) === (one.plus ?? 0);
  return `<div class="grid" role="group" aria-label="Peças guardadas" data-scroll="spare-${cls}">${stacks.map((one) => stackSlot(one.kind, one.tier, one.owned, isNow(one), "spare", one.plus)).join("")}</div>`;
}

/** De onde vem a peça e o que impede de usá-la ou fundi-la depois. */
function notes(view: GameView, hero: Hero, { kind, tier, plus = 0 }: Worn): string {
  const { level } = PIECES[kind];
  if (!storedNow(view)) return tags(`Em uso: ${CLASSES[hero.cls].name}`);
  return tags(`Guardadas: ${whole(ownedOf(view, { kind, tier, plus }))}`, hero.level < level ? `Exige nível ${level}` : "", !plus && TIERS[tier].fuse ? "Refinada não entra na fusão" : "");
}

function about(view: GameView, hero: Hero, worn: Worn | undefined): string {
  if (!worn) return emptyState(`${CLASSES[hero.cls].name} não usa nada aqui`, "Equipe uma peça para refinar");
  const { kind, tier, plus = 0 } = worn;
  const full = plus >= MAX_PLUS;
  const next = full ? worn : { kind, tier, plus: plus + 1 };
  return `${pieceHead(kind, tier, `<br><span class="tag">${full ? "No refino máximo" : `▲ o que o +${plus + 1} soma`}</span>`, plus)}${notes(view, hero, worn)}${compared(next, !full, worn, fine, worn)}`;
}

function missing(view: GameView, worn: Worn): string {
  const { gold, essence } = refineCost(worn);
  return view.gold < gold ? "Falta ouro." : view.essence < essence ? "Falta essência." : "";
}

const failNote = (plus: number): string => (plusAfterFail(plus) < plus ? `Se falhar: desce para +${plusAfterFail(plus)}` : "Se falhar: continua igual");

function panel(view: GameView, worn: Worn | undefined): string {
  if (!worn) return emptyState("Escolha uma peça");
  const { kind, tier, plus = 0 } = worn;
  const steps = `<ol class="plus-steps" aria-label="Refino +${plus} de ${MAX_PLUS}">${Array.from({ length: MAX_PLUS }, (_, i) => `<li class="${i < plus ? "on" : i === plus ? "now" : ""}${i + 1 === SAFE_PLUS ? " safe" : ""}"><b>+${i + 1}</b><small>${REFINE_CHANCES[i]}%</small></li>`).join("")}</ol>`;
  if (plus >= MAX_PLUS) return `<div class="tile"><div class="fuse ${effect}">${stillSlot(kind, tier, undefined, plus)}</div>${steps}<p>Esta peça chegou ao refino máximo.</p></div>`;
  const { gold, essence } = refineCost(worn), chance = refineChance(worn), lacks = missing(view, worn);
  return `<div class="tile"><div class="fuse ${effect}">${stillSlot(kind, tier, undefined, plus)}<span class="arrow" aria-hidden="true">›</span>${stillSlot(kind, tier, undefined, plus + 1)}</div>${steps}
      <p><span class="chance">${whole(chance)}%</span> de chegar ao +${plus + 1}</p></div>
    <div class="tile"><h3>Custo</h3><ul class="cost">${goldTile(view.gold, gold)}${essence ? costTile(art("essence"), "Essência", view.essence, essence) : ""}</ul></div>
    <div class="tile"><div class="row">${button(`${art("forge", true)}Refinar`, "refine", "refine", { kind: "main", size: "big", off: !!lacks })}<span class="missing">${lacks}</span></div>
      <div title="Cada nível soma 1% ao ataque, à vida e aos atributos da peça. Trocar de peça não leva o refino junto.">${chance < 100 ? tags(failNote(plus), "A peça nunca se perde") : ""}</div></div>`;
}

export function refineParts(view: GameView): Record<string, string> {
  const hero = heroNow(view), worn = pieceNow(view, hero);
  const parts = { "refine-heroes": heroRow(view, hero), worn: wornRow(hero, !storedNow(view)), spare: spareGrid(view, hero), "refine-about": about(view, hero, worn), refine: panel(view, worn) };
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
  if (action === "class") pickRefine(data.cls as ClassId, "weapon");
  else if (action === "spare") pickStored({ kind: Number(data.kind) as Kind, tier: Number(data.tier) as Tier, plus: Number(data.plus ?? 0) });
  else if (action === "worn") pickRefine(data.cls as ClassId, data.place as Place);
  else if (action === "refine") {
    const view = store.view!, hero = heroNow(view), spare = storedNow(view);
    const { plus = 0 } = pieceNow(view, hero)!;
    const done = await send(store, "/refine", spare ? { ...spare } : { cls: hero.cls, slot: slotAt(hero.cls, placeNow(hero)) });
    if (!done?.result) return true;
    // A escolha segue a peça, que foi para outra pilha.
    if (spare) stored = { ...spare, plus: done.result.plus };
    tell(done.result, plus);
  } else return false;
  return true;
}
