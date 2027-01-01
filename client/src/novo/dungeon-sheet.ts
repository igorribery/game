// Ficha de uma masmorra: o que ela paga, as alas, os monstros do andar e a entrada.
import { airGap, airLabel, airWarning } from "./air-warning.js";
import { ELEMENTS } from "../../../shared/catalog.js";
import { FLOORS, floorWaves, HUNT_TYPES, powerOn, WING_STARTS, wingAt, wingFoe, type HuntDef } from "../../../shared/dungeons.js";
import { openFloor } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { MATERIALS } from "../../../shared/materials.js";
import { creatureSheet, type Kind } from "./creatures.js";
import { typeChip } from "./dungeon-cards.js";
import { floorMap } from "./floor-map.js";
import { times } from "./foes.js";
import { decimal, whole } from "./format.js";
import { canChallenge, homeFloor, isFighting, isOpen, isThere, pickedChoice, type Choice } from "./hunts.js";
import { elementIcon, materialIcon, toggle, button } from "./ui.js";

/** O que a ficha mostra: o escolhido no mapa, a luta em curso, o andar do time ou, na masmorra fechada, o primeiro. */
export const choiceShown = (hunt: HuntDef, view: GameView): Choice =>
  pickedChoice() ?? (isFighting(hunt, view) ? "boss" : isOpen(hunt, view) ? homeFloor(hunt, view) : 1);
/** O boss mora na última ala: a ficha dele mostra o andar 10 em volta. */
export const floorOf = (choice: Choice): number => (choice === "boss" ? FLOORS : choice);

/** O nome, o que paga e, embaixo, o mapa dos andares, tudo sobre o cenário da masmorra. */
export function dungeonBanner(hunt: HuntDef, view: GameView, choice: Choice): string {
  const { xp, gold } = HUNT_TYPES[hunt.type];
  return `<div class="t"><h2>${hunt.name}</h2><div class="pay">${typeChip(hunt.type)}<span>Nível <b>${hunt.level}</b></span><span>XP <b>${times(xp)}</b></span><span>Ouro <b>${times(gold)}</b></span>${hunt.materials.map((id) => `<span data-material="${id}">${materialIcon(id)} ${MATERIALS[id].name}</span>`).join("")}</div></div>${floorMap(view, hunt, choice, { sheet: true })}`;
}

// ---------- alas ----------
/** Uma aba por ala: o elemento muda de uma para outra. */
function wingTabs(hunt: HuntDef, floor: number, view: GameView): string {
  return `<div class="row wing-tabs"><div class="rail" role="group" aria-label="Alas">${hunt.wings.map((_, wing) => {
    const first = WING_STARTS[wing], last = (WING_STARTS[wing + 1] ?? FLOORS + 1) - 1;
    const { element } = wingFoe(hunt, wing);
    const tab = toggle(wing === wingAt(floor), `${elementIcon(element)} Andares ${first} a ${last}`, `wing-${wing}`, "floor", `data-floor="${first}" aria-label="Andares ${first} a ${last}, ${ELEMENTS[element].name}"`);
    const gap = airGap(view, hunt, first, last);
    return `<span class="wing">${tab}${gap ? airWarning(view, hunt, gap, `wing-${wing}`) : ""}</span>`;
  }).join("")}</div>${airLabel(view, hunt, floor, WING_STARTS[wingAt(floor)], (WING_STARTS[wingAt(floor) + 1] ?? FLOORS + 1) - 1)}</div>`;
}

// ---------- andar ----------
export function floorPanel(hunt: HuntDef, floor: number, view: GameView, creature: Kind): string {
  return `${wingTabs(hunt, floor, view)}<h3>Andar ${floor} de ${FLOORS}: ${floorWaves(hunt, floor).length} ondas e o chefe</h3>
    ${creatureSheet(hunt, floor, view, creature)}`;
}

// ---------- boss ----------
export function bossPanel(hunt: HuntDef, view: GameView): string {
  const slain = view.slain[hunt.id] ?? 0;
  return `<div class="row apart"><h3>O boss: ${hunt.name}</h3>${airLabel(view, hunt, FLOORS)}<span class="tag">${slain ? `Vencido ${whole(slain)} ${slain === 1 ? "vez" : "vezes"}` : "Ainda não vencido"}</span></div>
    ${creatureSheet(hunt, FLOORS, view, "boss")}
    <p class="need fine">Enfrentar gasta 1 chave, vencendo ou não.</p>`;
}

// ---------- entrada ----------
/** O botão da entrada. Com `gap`, o "!" fica no canto direito dele. */
function goButton(view: GameView, hunt: HuntDef, action: string, label: string, off = false, tip = ""): string {
  const gap = airGap(view, hunt, 1, FLOORS);
  return `<span class="go-wrap">${button(label, "enter-go", action, { kind: "main", size: "big", off, attrs: `data-main data-id="${hunt.id}"${tip ? ` title="${tip}"` : ""}` })}${gap ? `<span class="wing">${airWarning(view, hunt, gap, "enter")}</span>` : ""}</span>`;
}

/** Sem frases embaixo: o botão apagado e o cadeado no mapa já dizem que está fechado. */
export function enterRow(hunt: HuntDef, view: GameView, choice: Choice): string {
  if (!isOpen(hunt, view)) return goButton(view, hunt, "enter", `Exige nível ${hunt.level}`, true);
  const leaving = isFighting(hunt, view) ? "O time está enfrentando o boss. Sair agora perde a chave." : "";
  if (isFighting(hunt, view) && choice === "boss") return goButton(view, hunt, "watch", "Ver a caçada");
  if (choice === "boss") return goButton(view, hunt, "challenge", "Enfrentar o boss (1 chave)", !canChallenge(hunt, view), leaving);
  if (choice > openFloor(view, hunt.id)) return goButton(view, hunt, "enter", "Entrar", true);
  const staying = isThere(hunt, view) && !view.hunt.challenge && choice === view.hunt.floor;
  return goButton(view, hunt, staying ? "watch" : "enter", staying ? "Ver a caçada" : "Entrar", false, leaving);
}
