// O mapa de uma masmorra: um caminho pelo cenário dela, com os 10 andares e o covil do boss no fim.
// É o mesmo nas Masmorras e, menor, na Caçada.
import { FLOORS, foeOf, monsterIn, WING_STARTS, wingFoe, type HuntDef } from "../../../shared/dungeons.js";
import { openFloor } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { backdrop } from "./foes.js";
import { isFighting, isOpen, isThere, type Choice } from "./hunts.js";
import { elementVariant, figure } from "./icons.js";
import { portrait } from "./ui.js";

type Point = readonly [x: number, y: number];

/** Onde fica cada andar e, por último, o covil, em partes de 100 do mapa. `tall` é o mapa em uma tela estreita. */
const WIDE = {
  stops: [[5, 74], [12, 56], [19, 72], [28, 78], [35, 60], [43, 74], [51, 56], [58, 74], [66, 58], [73, 74], [89, 56]] as Point[],
  dens: [[12, 23], [35, 25], [62, 23]] as Point[],
};
const TALL = {
  stops: [[30, 15], [50, 11], [72, 17], [72, 39], [51, 36], [30, 41], [27, 64], [44, 60], [62, 66], [80, 61], [58, 86]] as Point[],
  dens: [[11, 13], [90, 37], [10, 58]] as Point[],
};

const place = (wide: Point, tall: Point): string => `style="--x:${wide[0]}%;--y:${wide[1]}%;--mx:${tall[0]}%;--my:${tall[1]}%"`;
const icon = (path: string, look: string): string => `<svg class="${look}" viewBox="0 0 16 16" aria-hidden="true"><path d="${path}"/></svg>`;
const CHECK = icon("M3 8.5l3.2 3.2L13 4.8", "check");
const LOCK = icon("M4 7V5.5a4 4 0 0 1 8 0V7h1v7H3V7zm2 0h4V5.5a2 2 0 0 0-4 0z", "padlock");

const keyCount = (keys: number): string => `${keys} ${keys === 1 ? "chave" : "chaves"}`;
/** O herói da frente marca o lugar em que o time está. */
const pin = (view: GameView): string => `<span class="pin">${portrait(view.team[0])}</span>`;

/** A estrada inteira pontilhada e, por cima, o trecho que o time já venceu. */
function road(points: readonly Point[], walked: number, look: string): string {
  const line = (list: readonly Point[], kind: string) => `<polyline class="${kind}" points="${list.map((point) => point.join(",")).join(" ")}"/>`;
  return `<svg class="road ${look}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${line(points, "path")}${walked > 1 ? line(points.slice(0, walked), "walked") : ""}</svg>`;
}

interface MapState { view: GameView; hunt: HuntDef; chosen: Choice; cleared: number; open: number; frozen: boolean }

function floorStop({ view, hunt, chosen, cleared, open, frozen }: MapState, floor: number): string {
  const done = floor <= cleared, shut = floor > open;
  const team = isThere(hunt, view) && !view.hunt.challenge && view.hunt.floor === floor;
  const state = `${done ? ", vencido" : shut ? ", fechado" : ""}${team ? ", o time está aqui" : ""}`;
  const look = `stop${done ? " done" : ""}${shut ? " shut" : ""}${floor === chosen ? " now" : ""}`;
  const mark = `${done ? CHECK : shut ? LOCK : ""}${team ? pin(view) : ""}${floor === chosen ? `<i>Andar ${floor}</i>` : ""}`;
  return `<button class="${look}" ${place(WIDE.stops[floor - 1], TALL.stops[floor - 1])} data-key="step-${floor}" data-do="floor" data-floor="${floor}" title="Andar ${floor}: ${foeOf(hunt, floor).name}" aria-label="Andar ${floor}${state}" aria-pressed="${floor === chosen}" ${shut || frozen ? "disabled" : ""}>${mark}</button>`;
}

/** Na ficha o boss sempre pode ser visto. Na Caçada o covil é a própria ordem, e só liga quando dá para enfrentar. */
function lair({ view, hunt, chosen, cleared, frozen }: MapState, sheet: boolean): string {
  const keys = view.keys[hunt.id] ?? 0;
  const fighting = isFighting(hunt, view);
  const missing = fighting ? "Em luta" : cleared < FLOORS ? `Vença o andar ${FLOORS}` : keys ? "" : "Falta a chave";
  const label = sheet || missing ? "Boss" : "Enfrentar o boss";
  const note = sheet ? [missing, keys ? keyCount(keys) : ""].filter(Boolean).join(" · ") : missing || `Gasta 1 chave (tem ${keys})`;
  const look = `lair${view.slain[hunt.id] ? " done" : ""}${chosen === "boss" ? " now" : ""}${missing && !fighting ? " shut" : ""}`;
  const foe = foeOf(hunt, FLOORS);
  return `<button class="${look}" ${place(WIDE.stops[FLOORS], TALL.stops[FLOORS])} data-key="step-boss" data-do="boss" data-id="${hunt.id}" ${sheet ? `aria-pressed="${chosen === "boss"}"` : missing || frozen ? "disabled" : ""}><b>${label}</b><small>${note}</small>${figure(monsterIn(foe, "boss"), null, "still", elementVariant(monsterIn(foe, "boss"), foe.element))}${fighting ? pin(view) : ""}</button>`;
}

/** O monstro de cada ala, parado em cima do trecho dele. */
const dens = (hunt: HuntDef): string => WING_STARTS.map((first, wing) => {
  const foe = wingFoe(hunt, wing);
  const last = (WING_STARTS[wing + 1] ?? FLOORS + 1) - 1;
  return `<span class="den" ${place(WIDE.dens[wing], TALL.dens[wing])} title="${foe.name}: andares ${first} a ${last}">${figure(foe.monster, null, "still", elementVariant(foe.monster, foe.element))}</span>`;
}).join("");

/** `sheet`: o mapa da ficha só escolhe o que ver; o da Caçada manda o grupo. `frozen`: nenhuma ordem por enquanto. */
export function floorMap(view: GameView, hunt: HuntDef, chosen: Choice, { sheet = false, frozen = false } = {}): string {
  const open = isOpen(hunt, view) ? openFloor(view, hunt.id) : 0;
  const cleared = view.cleared[hunt.id] ?? 0;
  // Na Caçada, um clique em um andar durante o boss desistiria da luta e perderia a chave.
  const state: MapState = { view, hunt, chosen, cleared, open, frozen: frozen || (!sheet && isFighting(hunt, view)) };
  const walked = view.slain[hunt.id] ? FLOORS + 1 : cleared;
  const stops = Array.from({ length: FLOORS }, (_, i) => floorStop(state, i + 1)).join("");
  return `<div class="map${sheet ? "" : " mini"}" role="group" aria-label="Mapa dos andares"${sheet ? "" : ` style="${backdrop(hunt.id)}"`}>
    <div class="land">${road(WIDE.stops, walked, "wide")}${road(TALL.stops, walked, "tall")}${sheet ? dens(hunt) : ""}${stops}${lair(state, sheet)}</div></div>`;
}
