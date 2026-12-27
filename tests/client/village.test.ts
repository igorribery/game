import assert from "node:assert/strict";
import { test } from "node:test";
import { MAP, OVALS, PLACE_SPOTS } from "../../client/src/novo/village-data.js";
import { createVillage, isFree, PLACE_IDS, type PlaceId, type Village } from "../../client/src/novo/village.js";

const TICK = 1 / 60;

function run(village: Village, seconds: number): PlaceId | null {
  for (let time = 0; time < seconds; time += TICK) {
    const place = village.tick(TICK);
    assert.ok(isFree(village.walker.x, village.walker.y), `parou dentro de algo em ${village.walker.x}, ${village.walker.y}`);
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
    const [left, top, right, bottom] = PLACE_SPOTS[id].area;
    assert.equal(isFree((left + right) / 2, (top + bottom) / 2 - 10), false, id);
  }
});

test("de qualquer prédio se chega andando a qualquer outro", () => {
  for (const from of PLACE_IDS) for (const to of PLACE_IDS) {
    const village = createVillage();
    village.goTo(from);
    assert.equal(run(village, 20), from);
    village.goTo(to);
    assert.equal(run(village, 20), to, `${from} até ${to}`);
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
