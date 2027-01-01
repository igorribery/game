// Regras de andar pela vila: caminho, obstáculos e chegada aos prédios. Sem tela.
import type { RoomId } from "./nav.js";
import { MAP, OVALS, PLACE_SPOTS, SOLIDS, type Box, type Oval } from "./village-data.js";

export type PlaceId = keyof typeof PLACE_SPOTS;
export const PLACE_IDS = Object.keys(PLACE_SPOTS) as PlaceId[];
/** A tela que cada prédio abre. A tela `depot` é a dos Heróis: o que se guarda no Depósito está no Inventário. */
export const roomOf = (place: PlaceId): RoomId => (place === "depot" ? "inventory" : place);
/** Desenho de cada prédio: o pequeno, o médio ou o grande. */
export type Phases = Readonly<Record<PlaceId, 0 | 1 | 2>>;
export const samePhases = (a: Phases, b: Phases): boolean => PLACE_IDS.every((id) => a[id] === b[id]);

const SPEED = 210;
const LONGEST_STEP = 0.1;
/** Área andável, dentro da mata e da paliçada. */
const EDGE = { left: 124, right: 1498, top: 180, bottom: 908 };
const BODY = { x: 12, y: 4 };
/** Alcance da porta e, para quem chega pelos lados, das paredes. */
const NEAR = 48;
const BESIDE = 24;
/** Folga para o arredondamento não prender quem encosta em algo. */
const TOUCH = 1e-6;
const CELL = 16;
const COLUMNS = Math.ceil(MAP.width / CELL);
const ROWS = Math.ceil(MAP.height / CELL);
const NEIGHBORS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

interface Point { x: number; y: number }
export interface Walker extends Point { facing: 1 | -1; moving: boolean }

export interface Village {
  readonly walker: Readonly<Walker>;
  /** Direção segurada no teclado. Zero, zero solta. */
  steer(dx: number, dy: number): void;
  walkTo(x: number, y: number): void;
  goTo(place: PlaceId): void;
  /** Avança o tempo e devolve o prédio aonde o boneco acabou de chegar. */
  tick(seconds: number): PlaceId | null;
  /** Prédio que dá para abrir daqui. */
  near(): PlaceId | null;
  /** Um prédio mudou de tamanho. Quem ficou dentro dele, ou preso em um vão, sai pela porta. */
  setPhases(phases: Phases): void;
}

export const doorOf = (place: PlaceId): Point => ({ x: PLACE_SPOTS[place].door[0], y: PLACE_SPOTS[place].door[1] });

interface Solid { left: number; right: number; top: number; bottom: number }
const solidOf = ([left, top, right, bottom]: Box): Solid => ({ left: left - BODY.x, right: right + BODY.x, top, bottom: bottom + BODY.y });
const COMMON = SOLIDS.map(solidOf);

/** Distância do ponto até o retângulo; dentro dele, zero. */
const gapTo = ({ x, y }: Point, s: Solid): number => Math.hypot(Math.max(s.left - x, 0, x - s.right), Math.max(s.top - y, 0, y - s.bottom));

/** Posição medida em raios da água: dentro dela, a distância ao centro é menor que 1. */
const inOval = ({ x, y }: Point, oval: Oval): Point => ({ x: (x - oval[0]) / (oval[2] + BODY.x), y: (y - oval[1]) / (oval[3] + BODY.y) });

const centerOf = (cell: number): Point => ({ x: (cell % COLUMNS) * CELL + CELL / 2, y: Math.floor(cell / COLUMNS) * CELL + CELL / 2 });
const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

/** O trecho reto entra no retângulo? Encostar na borda não conta. */
function crosses(a: Point, b: Point, s: Solid): boolean {
  let enter = 0;
  let leave = 1;
  for (const [start, change, low, high] of [[a.x, b.x - a.x, s.left, s.right], [a.y, b.y - a.y, s.top, s.bottom]]) {
    if (change === 0) {
      if (start <= low || start >= high) return false;
      continue;
    }
    const first = (low - start) / change;
    const second = (high - start) / change;
    enter = Math.max(enter, Math.min(first, second));
    leave = Math.min(leave, Math.max(first, second));
  }
  return enter < leave;
}

function crossesOval(a: Point, b: Point, oval: Oval): boolean {
  const from = inOval(a, oval);
  const to = inOval(b, oval);
  const change = { x: to.x - from.x, y: to.y - from.y };
  const length = change.x ** 2 + change.y ** 2 || 1;
  const part = Math.max(0, Math.min(1, -(from.x * change.x + from.y * change.y) / length));
  return Math.hypot(from.x + change.x * part, from.y + change.y * part) < 1;
}

/** O chão livre da vila com os prédios em certas fases, e os caminhos por ele. */
export interface Ground {
  isFree(x: number, y: number): boolean;
  findPath(from: Point, to: Point): Point[];
  /** Dá para andar de um ponto ao outro? */
  reaches(from: Point, to: Point): boolean;
  /** O próprio ponto, ou o livre mais próximo. */
  freeNear(point: Point): Point;
}

export function groundOf(phases: Phases): Ground {
  const solids = [...COMMON, ...PLACE_IDS.flatMap((id) => PLACE_SPOTS[id].phases[phases[id]].solids.map(solidOf))];

  function isFree(x: number, y: number): boolean {
    if (x < EDGE.left || x > EDGE.right || y < EDGE.top || y > EDGE.bottom) return false;
    for (const oval of OVALS) {
      const spot = inOval({ x, y }, oval);
      if (Math.hypot(spot.x, spot.y) < 1 - TOUCH) return false;
    }
    return !solids.some((s) => x > s.left + TOUCH && x < s.right - TOUCH && y > s.top + TOUCH && y < s.bottom - TOUCH);
  }

  const freeCells = Array.from({ length: COLUMNS * ROWS }, (_, cell) => isFree(centerOf(cell).x, centerOf(cell).y));

  const clearLine = (a: Point, b: Point): boolean =>
    isFree(a.x, a.y) && isFree(b.x, b.y) && !OVALS.some((oval) => crossesOval(a, b, oval)) && !solids.some((s) => crosses(a, b, s));

  const linked = new Map<number, number[]>();
  /** Células vizinhas aonde dá para ir em linha reta. Calculadas uma vez. */
  function neighborsOf(cell: number): number[] {
    let cells = linked.get(cell);
    if (!cells) {
      cells = NEIGHBORS.map(([dx, dy]) => cell + dx + dy * COLUMNS).filter((next) => freeCells[next] && clearLine(centerOf(cell), centerOf(next)));
      linked.set(cell, cells);
    }
    return cells;
  }

  /** Célula livre mais próxima, de preferência uma que se alcança em linha reta. */
  function nearestCell(point: Point): number {
    const nearest = (accepts: (center: Point) => boolean): number => {
      let best = -1;
      let bestAway = Infinity;
      freeCells.forEach((free, cell) => {
        const center = centerOf(cell);
        const away = distance(point, center);
        if (free && away < bestAway && accepts(center)) [best, bestAway] = [cell, away];
      });
      return best;
    };
    const straight = nearest((center) => clearLine(point, center));
    return straight >= 0 ? straight : nearest(() => true);
  }

  const freeNear = (point: Point): Point => (isFree(point.x, point.y) ? point : centerOf(nearestCell(point)));

  /** Busca em largura na grade, com os cantos cortados depois. */
  function findPath(from: Point, to: Point): Point[] {
    const goal = freeNear(to);
    if (clearLine(from, goal)) return [goal];
    const start = nearestCell(from);
    const end = nearestCell(goal);
    const cameFrom = new Map<number, number>([[start, start]]);
    const queue = [start];
    for (let i = 0; i < queue.length && !cameFrom.has(end); i++) {
      const cell = queue[i];
      for (const next of neighborsOf(cell)) {
        if (cameFrom.has(next)) continue;
        cameFrom.set(next, cell);
        queue.push(next);
      }
    }
    if (!cameFrom.has(end)) return [];
    const cells = [goal];
    for (let cell = end; cell !== start; cell = cameFrom.get(cell)!) cells.unshift(centerOf(cell));
    cells.unshift(centerOf(start));
    return straighten(from, cells);
  }

  function straighten(from: Point, points: Point[]): Point[] {
    const path: Point[] = [];
    let here = from;
    for (let i = 0; i < points.length; ) {
      let last = i;
      for (let j = points.length - 1; j > i; j--) if (clearLine(here, points[j])) { last = j; break; }
      here = points[last];
      path.push(here);
      i = last + 1;
    }
    return path;
  }

  function reaches(from: Point, to: Point): boolean {
    const [first] = findPath(from, to);
    return first !== undefined && clearLine(from, first);
  }

  return { isFree, findPath, reaches, freeNear };
}

/** O rei começa na porta de onde trabalha, ou no meio da vila. */
export function createVillage(workplace: PlaceId | null, phases: Phases): Village {
  let ground = groundOf(phases);
  const start = workplace ? ground.freeNear(doorOf(workplace)) : { x: MAP.start[0], y: MAP.start[1] };
  const walker: Walker = { ...start, facing: 1, moving: false };
  let direction = { x: 0, y: 0 };
  let path: Point[] = [];
  let goal: PlaceId | null = null;

  function face(dx: number): void {
    if (Math.abs(dx) > 0.01) walker.facing = dx > 0 ? 1 : -1;
  }

  /** Quem encosta em algo desliza pelo lado livre. */
  function moveBySteering(reach: number): void {
    const { x, y } = walker;
    const nextX = x + direction.x * reach;
    if (ground.isFree(nextX, y)) walker.x = nextX;
    const nextY = y + direction.y * reach;
    if (ground.isFree(walker.x, nextY)) walker.y = nextY;
    face(direction.x);
    walker.moving = walker.x !== x || walker.y !== y;
  }

  function moveAlongPath(reach: number): void {
    walker.moving = path.length > 0;
    while (path.length && reach > 0) {
      const away = distance(walker, path[0]);
      const part = away <= reach ? 1 : reach / away;
      face(path[0].x - walker.x);
      walker.x += (path[0].x - walker.x) * part;
      walker.y += (path[0].y - walker.y) * part;
      reach -= away;
      if (part === 1) path.shift();
    }
  }

  function walkTo(x: number, y: number): void {
    goal = null;
    path = ground.findPath(walker, { x, y });
  }

  return {
    walker,
    walkTo,
    steer(dx, dy) {
      const length = Math.hypot(dx, dy) || 1;
      direction = { x: dx / length, y: dy / length };
      if (!dx && !dy) return;
      path = [];
      goal = null;
    },
    goTo(place) {
      const { x, y } = doorOf(place);
      walkTo(x, y);
      goal = place;
    },
    tick(seconds) {
      const reach = Math.min(seconds, LONGEST_STEP) * SPEED;
      if (direction.x || direction.y) moveBySteering(reach);
      else moveAlongPath(reach);
      if (!goal || path.length) return null;
      const arrived = goal;
      goal = null;
      walker.moving = false;
      return arrived;
    },
    near() {
      let closest: PlaceId | null = null;
      let closestGap = Infinity;
      for (const id of PLACE_IDS) {
        const door = distance(walker, doorOf(id));
        const wall = Math.min(...PLACE_SPOTS[id].phases[phases[id]].solids.map((box) => gapTo(walker, solidOf(box))));
        const gap = Math.min(door, wall);
        if ((door < NEAR || wall < BESIDE) && gap < closestGap) [closest, closestGap] = [id, gap];
      }
      return closest;
    },
    setPhases(next) {
      if (samePhases(phases, next)) return;
      const grown = PLACE_IDS.filter((id) => phases[id] !== next[id]);
      phases = next;
      ground = groundOf(next);
      path = [];
      goal = null;
      const [nearest] = grown.map(doorOf).sort((a, b) => distance(walker, a) - distance(walker, b));
      if (ground.reaches(walker, nearest)) return;
      Object.assign(walker, ground.freeNear(nearest), { moving: false });
    },
  };
}
