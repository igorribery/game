// Regras de andar pela vila: caminho, obstáculos e chegada aos prédios. Sem tela.
import { ART, MAP, PLACE_SPOTS, POND, PROPS } from "./village-data.js";

export type PlaceId = keyof typeof PLACE_SPOTS;
export const PLACE_IDS = Object.keys(PLACE_SPOTS) as PlaceId[];

const SPEED = 165;
const LONGEST_STEP = 0.1;
/** Área andável, dentro da mata e da paliçada. */
const EDGE = { left: 66, right: MAP.width - 66, top: 211, bottom: 900 };
const BODY = { x: 9, y: 4 };
const DOOR_DISTANCE = 14;
const NEAR = 44;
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
}

/** Fase do desenho de cada prédio. Muda quando as evoluções existirem. */
export const artOf = (place: PlaceId): string => `${place}-1`;
export const doorOf = (place: PlaceId): Point => ({ x: PLACE_SPOTS[place][0], y: PLACE_SPOTS[place][1] + DOOR_DISTANCE });

const solids = [...PLACE_IDS.map((id) => [artOf(id), ...PLACE_SPOTS[id]] as const), ...PROPS].flatMap(([art, x, y]) => {
  const { solid } = ART[art];
  return solid ? [{ left: x - solid[0] / 2 - BODY.x, right: x + solid[0] / 2 + BODY.x, top: y - solid[1], bottom: y + BODY.y }] : [];
});

/** Posição medida em raios do lago, com a margem de pedra: dentro do lago, a distância ao centro é menor que 1. */
const inPond = ({ x, y }: Point): Point => ({ x: (x - POND[0]) / (POND[2] * 1.12 + BODY.x), y: (y - POND[1]) / (POND[3] * 1.12 + BODY.y) });

export function isFree(x: number, y: number): boolean {
  if (x < EDGE.left || x > EDGE.right || y < EDGE.top || y > EDGE.bottom) return false;
  const pond = inPond({ x, y });
  if (Math.hypot(pond.x, pond.y) < 1 - TOUCH) return false;
  return !solids.some((s) => x > s.left + TOUCH && x < s.right - TOUCH && y > s.top + TOUCH && y < s.bottom - TOUCH);
}

const centerOf = (cell: number): Point => ({ x: (cell % COLUMNS) * CELL + CELL / 2, y: Math.floor(cell / COLUMNS) * CELL + CELL / 2 });
const freeCells = Array.from({ length: COLUMNS * ROWS }, (_, cell) => isFree(centerOf(cell).x, centerOf(cell).y));
const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

/** O trecho reto entra no retângulo? Encostar na borda não conta. */
function crosses(a: Point, b: Point, s: (typeof solids)[number]): boolean {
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

function crossesPond(a: Point, b: Point): boolean {
  const from = inPond(a);
  const to = inPond(b);
  const change = { x: to.x - from.x, y: to.y - from.y };
  const length = change.x ** 2 + change.y ** 2 || 1;
  const part = Math.max(0, Math.min(1, -(from.x * change.x + from.y * change.y) / length));
  return Math.hypot(from.x + change.x * part, from.y + change.y * part) < 1;
}

const clearLine = (a: Point, b: Point): boolean =>
  isFree(a.x, a.y) && isFree(b.x, b.y) && !crossesPond(a, b) && !solids.some((s) => crosses(a, b, s));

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

/** Busca em largura na grade, com os cantos cortados depois. */
function findPath(from: Point, to: Point): Point[] {
  const goal = isFree(to.x, to.y) ? to : centerOf(nearestCell(to));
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

export function createVillage(): Village {
  const walker: Walker = { x: MAP.start[0], y: MAP.start[1], facing: 1, moving: false };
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
    if (isFree(nextX, y)) walker.x = nextX;
    const nextY = y + direction.y * reach;
    if (isFree(walker.x, nextY)) walker.y = nextY;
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
    path = findPath(walker, { x, y });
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
      if (direction.x || direction.y) moveBySteering(Math.min(reach, 8));
      else moveAlongPath(reach);
      if (!goal || path.length) return null;
      const arrived = goal;
      goal = null;
      walker.moving = false;
      return arrived;
    },
    near() {
      return PLACE_IDS.find((id) => distance(walker, doorOf(id)) < NEAR) ?? null;
    },
  };
}
