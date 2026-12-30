// Ficha de uma masmorra: o que ela paga, as alas, os monstros do andar e a entrada.
import { AIR_LOSS } from "./potion-info.js";
import { forceOf } from "../../../shared/balance.js";
import { ELEMENTS } from "../../../shared/catalog.js";
import { clearFloor } from "../../../shared/combat.js";
import { FLOORS, floorWaves, foeOf, HUNT_TYPES, powerOn, WING_STARTS, wingAt, wingFoe, type HuntDef } from "../../../shared/dungeons.js";
import { bestLevel, elixirFor, fighters, openFloor } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { MATERIALS } from "../../../shared/materials.js";
import { FLOORS_PER_GRADE } from "../../../shared/work.js";
import { creatureSheet, type Kind } from "./creatures.js";
import { typeChip } from "./dungeon-cards.js";
import { floorMap } from "./floor-map.js";
import { times } from "./foes.js";
import { decimal, whole } from "./format.js";
import { canChallenge, hasHeavyAir, homeFloor, isFighting, isOpen, isThere, pickedChoice, type Choice } from "./hunts.js";
import { elementIcon, materialIcon, toggle } from "./ui.js";

/** O que a ficha mostra: o escolhido no mapa, a luta em curso, o andar do time ou, na masmorra fechada, o primeiro. */
export const choiceShown = (hunt: HuntDef, view: GameView): Choice =>
  pickedChoice() ?? (isFighting(hunt, view) ? "boss" : isOpen(hunt, view) ? homeFloor(hunt, view) : 1);
/** O boss mora na última ala: a ficha dele mostra o andar 10 em volta. */
export const floorOf = (choice: Choice): number => (choice === "boss" ? FLOORS : choice);

/** O nome, o que paga e, embaixo, o mapa dos andares, tudo sobre o cenário da masmorra. */
export function dungeonBanner(hunt: HuntDef, view: GameView, choice: Choice): string {
  const { xp, gold } = HUNT_TYPES[hunt.type];
  return `<div class="t"><h2>${hunt.name}</h2><div class="pay">${typeChip(hunt.type)}<span>Nível <b>${hunt.level}</b></span><span>XP <b>${times(xp)}</b></span><span>Ouro <b>${times(gold)}</b></span>${hunt.materials.map((id) => `<span data-material="${id}">${materialIcon(id)} ${MATERIALS[id].name}</span>`).join("")}</div></div>${floorMap(view, hunt, choice, true)}`;
}

// ---------- alas ----------
/** Uma aba por ala: o elemento muda de uma para outra. */
function wingTabs(hunt: HuntDef, floor: number): string {
  return `<div class="row wing-tabs" role="group" aria-label="Alas">${hunt.wings.map((_, wing) => {
    const first = WING_STARTS[wing], last = (WING_STARTS[wing + 1] ?? FLOORS + 1) - 1;
    const { element } = wingFoe(hunt, wing);
    return toggle(wing === wingAt(floor), `${elementIcon(element)} Andares ${first} a ${last}`, `wing-${wing}`, "floor", `data-floor="${first}"`, `aria-label="Andares ${first} a ${last}, ${ELEMENTS[element].name}"`);
  }).join("")}</div>`;
}

// ---------- andar ----------
export function floorPanel(hunt: HuntDef, floor: number, view: GameView, creature: Kind): string {
  return `${wingTabs(hunt, floor)}<h3>Andar ${floor} de ${FLOORS}: ${floorWaves(hunt, floor).length} ondas e o capitão</h3>
    ${creatureSheet(hunt, floor, view, creature)}`;
}

// ---------- boss ----------
export function bossPanel(hunt: HuntDef, view: GameView): string {
  const slain = view.slain[hunt.id] ?? 0;
  return `<div class="row apart"><h3>O boss: ${hunt.name}</h3><small class="mut">${slain ? `Vencido ${whole(slain)} ${slain === 1 ? "vez" : "vezes"}` : "Ainda não vencido"}</small></div>
    ${creatureSheet(hunt, FLOORS, view, "boss")}
    <p class="need fine">Enfrentar gasta 1 chave, vencendo ou não.</p>`;
}

// ---------- entrada ----------
/** Estoque de elixir das masmorras de ar pesado, ou o aviso de que ele falta. */
export function airNote(hunt: HuntDef, view: GameView, floor: number): string {
  if (!hasHeavyAir(hunt)) return "";
  const needed = powerOn(hunt, floor);
  const grade = elixirFor(view.elixirs, needed);
  if (grade === null) return `<p class="need">Sem elixir para o andar ${floor}: ${AIR_LOSS}. Faça o grau ${Math.ceil(needed / FLOORS_PER_GRADE)} na Alquimia.</p>`;
  const perHour = 3600 / clearFloor(forceOf(fighters(view), foeOf(hunt, floor)), floor).seconds;
  return `<p class="need fine">Elixir de grau ${grade}: <b>${whole(view.elixirs[grade])}</b> doses, cerca de <b>${whole(perHour)}</b> por hora.</p>`;
}

const goButton = (action: string, id: string, label: string, off = false): string =>
  `<button class="btn go" data-key="enter-go" data-main data-do="${action}" data-id="${id}" ${off ? "disabled" : ""}>${label}</button>`;

export function enterRow(hunt: HuntDef, view: GameView, choice: Choice): string {
  if (!isOpen(hunt, view)) return `<span>Exige um herói no nível <b>${hunt.level}</b>. O seu mais forte está no <b>${bestLevel(view)}</b>.</span>`;
  const note = isFighting(hunt, view) ? "<span>O time está enfrentando o boss. Sair agora perde a chave.</span>" : "";
  if (isFighting(hunt, view) && choice === "boss") return `${note}${goButton("watch", hunt.id, "Ver a caçada")}`;
  if (choice === "boss") return `${note}${goButton("challenge", hunt.id, "Enfrentar o boss (1 chave)", !canChallenge(hunt, view))}`;
  const open = openFloor(view, hunt.id);
  if (choice > open) return `<span>O andar ${choice} está fechado. Vença o andar ${open} para seguir.</span>${goButton("enter", hunt.id, "Entrar", true)}`;
  const staying = isThere(hunt, view) && !view.hunt.challenge && choice === view.hunt.floor;
  return `${note}${goButton(staying ? "watch" : "enter", hunt.id, staying ? "Ver a caçada" : "Entrar")}`;
}
