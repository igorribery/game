import assert from "node:assert/strict";
import { test } from "node:test";
import { MAP, OVALS, PLACE_SPOTS } from "../../client/src/novo/village-data.js";
import { createVillage as openVillage, groundOf, PLACE_IDS, roomOf, type Phases, type PlaceId, type Village } from "../../client/src/novo/village.js";

const TICK = 1 / 60;
const all = (phase: 0 | 1 | 2): Phases => Object.fromEntries(PLACE_IDS.map((id) => [id, phase])) as Record<PlaceId, 0 | 1 | 2>;
const SIZES = ([0, 1, 2] as const).map(all);
const LARGE = SIZES[2];
const { isFree } = groundOf(LARGE);
const createVillage = (): Village => openVillage(null, LARGE);

function run(village: Village, seconds: number, free = isFree): PlaceId | null {
  for (let time = 0; time < seconds; time += TICK) {
    const place = village.tick(TICK);
    assert.ok(free(village.walker.x, village.walker.y), `parou dentro de algo em ${village.walker.x}, ${village.walker.y}`);
    if (place) return place;
  }
  return null;
}

test("o boneco começa em um lugar livre e parado", () => {
  const { walker } = createVillage();
  assert.deepEqual([walker.x, walker.y, walker.moving], [...MAP.start, false]);
  assert.ok(isFree(walker.x, walker.y));
});

test("segurar uma direção anda e vira o boneco; soltar para", () => {
  const village = createVillage();
  village.steer(-1, 0);
  run(village, 0.5);
  assert.ok(village.walker.x < MAP.start[0] - 40);
  assert.equal(village.walker.facing, -1);
  village.steer(0, 0);
  const { x } = village.walker;
  run(village, 0.5);
  assert.equal(village.walker.x, x);
  assert.equal(village.walker.moving, false);
});

test("na diagonal a velocidade é a mesma", () => {
  const straight = createVillage();
  straight.steer(-1, 0);
  run(straight, 0.2);
  const diagonal = createVillage();
  diagonal.steer(-1, 1);
  run(diagonal, 0.2);
  const moved = ({ walker }: Village) => Math.hypot(walker.x - MAP.start[0], walker.y - MAP.start[1]);
  assert.ok(Math.abs(moved(straight) - moved(diagonal)) < 1);
});

test("ninguém atravessa prédio, lago nem a borda da vila", () => {
  for (const [dx, dy] of [[0, -1], [0, 1], [1, 0], [-1, 0], [1, 1], [-1, -1]]) {
    const village = createVillage();
    village.steer(dx, dy);
    run(village, 12); // run confere cada passo
  }
  for (const [x, y] of OVALS) assert.equal(isFree(x, y), false);
  for (const id of PLACE_IDS) {
    const [left, top, right, bottom] = PLACE_SPOTS[id].phases[2].area;
    assert.equal(isFree((left + right) / 2, (top + bottom) / 2 - 10), false, id);
  }
});

test("em qualquer fase, de qualquer prédio se chega andando a qualquer outro", () => {
  for (const phases of SIZES) {
    const { isFree: free } = groundOf(phases);
    for (const id of PLACE_IDS) {
      const atWork = openVillage(id, phases);
      assert.ok(free(atWork.walker.x, atWork.walker.y), `porta de ${id} na fase ${phases[id]}`);
      assert.equal(atWork.near(), id);
    }
    const village = openVillage(null, phases);
    for (const from of PLACE_IDS) for (const to of PLACE_IDS) {
      village.goTo(from);
      assert.equal(run(village, 20, free), from);
      village.goTo(to);
      assert.equal(run(village, 20, free), to, `${from} até ${to}`);
    }
  }
});

test("o prédio que cresce em cima do boneco leva ele até a porta", () => {
  const small = groundOf(SIZES[0]);
  let moved = 0;
  for (const id of PLACE_IDS) {
    const [left, top, right, bottom] = PLACE_SPOTS[id].phases[2].area;
    for (let x = left; x < right; x += 6) for (let y = top; y < bottom; y += 6) {
      if (!small.isFree(x, y) || isFree(x, y)) continue;
      const village = openVillage(null, SIZES[0]);
      Object.assign(village.walker, { x, y });
      village.setPhases({ ...SIZES[0], [id]: 2 });
      if (groundOf({ ...SIZES[0], [id]: 2 }).isFree(x, y)) continue;
      assert.equal(village.near(), id);
      assert.ok(groundOf({ ...SIZES[0], [id]: 2 }).isFree(village.walker.x, village.walker.y), id);
      moved++;
      y = bottom, x = right; // um ponto por prédio basta
    }
  }
  assert.ok(moved > 0);
});

test("o rei não fica preso em um vão quando o prédio chega à fase grande", () => {
  const medium = groundOf(SIZES[1]);
  for (const [cx, cy] of [[150, 294], [1334, 384]]) for (let x = cx - 6; x <= cx + 6; x += 3) for (let y = cy - 6; y <= cy + 6; y += 3) {
    if (!medium.isFree(x, y)) continue;
    const village = openVillage(null, SIZES[1]);
    Object.assign(village.walker, { x, y });
    village.setPhases(LARGE);
    village.walkTo(...MAP.start);
    run(village, 20);
    assert.ok(Math.hypot(village.walker.x - MAP.start[0], village.walker.y - MAP.start[1]) < 20, `preso em ${x}, ${y}`);
  }
});

test("a chegada é avisada uma vez só", () => {
  const village = createVillage();
  village.goTo("temple");
  assert.equal(run(village, 20), "temple");
  assert.equal(run(village, 1), null);
});

test("tocar em um lugar ocupado leva ao ponto livre mais próximo", () => {
  const village = createVillage();
  const [x, y, , height] = OVALS[0];
  village.walkTo(x, y);
  assert.equal(run(village, 15), null);
  assert.equal(village.walker.moving, false);
  assert.ok(Math.hypot(village.walker.x - x, village.walker.y - y) < height + 40);
});

test("usar as setas cancela o caminho em andamento", () => {
  const village = createVillage();
  village.goTo("forge");
  run(village, 0.3);
  village.steer(1, 0);
  run(village, 0.1);
  village.steer(0, 0);
  assert.equal(run(village, 15), null);
});

test("perto da porta o prédio pode ser aberto; na praça, não", () => {
  const village = createVillage();
  assert.equal(village.near(), null);
  village.goTo("depot");
  run(village, 20);
  assert.equal(village.near(), "depot");
});

test("uma pausa longa da aba não joga o boneco para longe", () => {
  const village = createVillage();
  village.steer(-1, 0);
  village.tick(30);
  assert.ok(MAP.start[0] - village.walker.x < 30);
});

test("the depot opens the inventory, and every other building opens its own screen", () => {
  assert.deepEqual(PLACE_IDS.map(roomOf), PLACE_IDS.map((id) => (id === "depot" ? "inventory" : id)));
});

/** Anda de longe em linha reta até encostar no prédio. Nulo quando a mata ou a borda não deixam chegar perto. */
function walkInto(id: PlaceId, phases: Phases, [dx, dy]: readonly [number, number], across: number): Village | null {
  const [left, top, right, bottom] = PLACE_SPOTS[id].phases[phases[id]].area;
  const { isFree: free } = groundOf(phases);
  const village = openVillage(null, phases);
  const start = dx
    ? { x: dx > 0 ? left - 40 : right + 40, y: top + (bottom - top) * across }
    : { x: left + (right - left) * across, y: bottom + 40 };
  if (!free(start.x, start.y)) return null;
  Object.assign(village.walker, start);
  village.steer(dx, dy);
  run(village, 2, free);
  return village;
}

test("encostando pela frente ou pelos lados, em qualquer fase, o prédio pode ser aberto", () => {
  const SIDES = { front: [0, -1], left: [1, 0], right: [-1, 0] } as const;
  const reached = new Set<string>();
  for (const phases of SIZES) for (const id of PLACE_IDS) for (const [side, direction] of Object.entries(SIDES)) {
    for (const across of [0.5, 0.65, 0.8]) {
      const village = walkInto(id, phases, direction, across);
      if (!village) continue;
      const { x, y } = village.walker;
      // Só conta quem parou no prédio; poste, árvore ou muro no caminho param antes.
      const [aheadX, aheadY] = [x + direction[0] * 2, y + direction[1] * 2];
      const touching = PLACE_SPOTS[id].phases[phases[id]].solids.some(([l, t, r, b]) => aheadX > l - 12 && aheadX < r + 12 && aheadY > t && aheadY < b + 4);
      if (!touching) continue;
      assert.equal(village.near(), id, `${id} fase ${phases[id]}, ${side}, em ${Math.round(x)}, ${Math.round(y)}`);
      reached.add(`${id} ${side}`);
    }
  }
  // O portão fica na muralha do alto, o Centro de Treinamento encosta na mata à direita e a Forja à esquerda.
  assert.ok(reached.size >= 14, [...reached].join(", "));
});
