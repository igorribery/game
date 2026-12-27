import assert from "node:assert/strict";
import { test } from "node:test";
import { easeInOutSine, easeInQuad, easeOutBack, easeOutCubic, easeOutElastic } from "../../client/src/novo/easing.js";
import { blend, moveGauge, newBody, newGauge, place, remember, settle, wobble } from "../../client/src/novo/motion.js";
import { createPool } from "../../client/src/novo/pool.js";

const near = (a: number, b: number, slack = 1e-6): void => assert.ok(Math.abs(a - b) <= slack, `${a} != ${b}`);

test("every curve starts at 0 and ends at 1", () => {
  for (const curve of [easeInQuad, easeOutCubic, easeInOutSine, easeOutBack, easeOutElastic]) {
    near(curve(0), 0);
    near(curve(1), 1);
  }
  assert.ok(easeOutBack(0.7) > 1 && easeOutElastic(0.15) > 1, "passam do ponto antes de parar");
});

test("the pool never makes new objects and reuses the oldest when full", () => {
  let made = 0;
  const pool = createPool(3, () => ({ id: ++made }));
  const taken = [pool.take(), pool.take(), pool.take()];
  assert.equal(pool.take(), taken[0]);
  assert.deepEqual([made, pool.size], [3, 3]);
  const seen: number[] = [];
  pool.sweep((item) => { seen.push(item.id); return item.id !== 2; });
  assert.deepEqual(seen, [2, 3, 1], "do mais antigo ao mais novo");
  assert.equal(pool.size, 2);
  assert.equal(pool.take().id, 2);
  pool.clear();
  assert.equal(pool.size, 0);
});

test("a frame shows the point between two steps and gives the real position back", () => {
  const body = newBody(0, 10);
  place(body, 100, 10);
  remember(body);
  body.x = 110;
  blend(body, 0.25);
  near(body.x, 102.5);
  settle(body);
  assert.equal(body.x, 110);
});

test("the life bar drops at once and its trail waits before following", () => {
  const gauge = newGauge();
  const run = (seconds: number, part: number) => { for (let t = 0; t < seconds; t += 1 / 60) moveGauge(gauge, part, 1 / 60); };
  run(0.2, 0.5);
  assert.ok(gauge.shown < 0.51 && gauge.trail > 0.95, `${gauge.shown} ${gauge.trail}`);
  run(1.2, 0.5);
  near(gauge.trail, 0.5, 0.01);
  run(0.5, 1);
  near(gauge.trail, 1, 0.01);
});

test("a wobble keeps the area and dies out", () => {
  const [x, y] = wobble(0, 0.1);
  near(x + y, 2);
  assert.deepEqual(wobble(0.5, 0.1), [1, 1]);
  assert.deepEqual(wobble(-0.1, 0.1), [1, 1]);
});
