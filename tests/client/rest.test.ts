// O descanso da cena da luta: para com a aba escondida e só mostra a luta quando ela já anda lisa.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createRest } from "../../client/src/novo/rest.js";

function scene() {
  let covered = false;
  const rest = createRest((on) => { covered = on; });
  let last = 0;
  /** Um quadro, e o que a tela faz com ele. */
  const frame = (time: number, { hidden = false, seenAt = -1e6 } = {}) => {
    const turn = rest.frame(time, last, hidden, seenAt);
    if (turn === "wake") rest.warm(time);
    last = time;
    return turn;
  };
  return { rest, frame, isCovered: () => covered };
}

test("a short gap keeps the scene shown and playing", () => {
  const { frame, isCovered } = scene();
  frame(0);
  assert.equal(frame(1500), "play");
  assert.equal(isCovered(), false);
});

test("a hidden tab rests under its last frame, even if frames still come", () => {
  const { rest, frame, isCovered } = scene();
  frame(0);
  rest.doze();
  assert.equal(frame(1000, { hidden: true }), "wait");
  assert.equal(isCovered(), true);
});

test("back from rest, the scene waits for the server and shows up only once smooth", () => {
  const { rest, frame, isCovered } = scene();
  frame(0);
  rest.doze();
  assert.equal(frame(60_000), "wait");
  assert.equal(frame(60_016), "wait");
  assert.equal(frame(60_033, { seenAt: 60_030 }), "wake");
  let time = 60_033;
  for (let i = 0; i < 12; i++) assert.equal(frame((time += 16)), "play"); // 192 ms
  assert.equal(isCovered(), true);
  frame((time += 167)); // um quadro pesado recomeça a conta
  for (let i = 0; i < 4; i++) frame((time += 16));
  assert.equal(isCovered(), true);
  frame((time += 16));
  assert.equal(isCovered(), false);
});

test("with no answer or no smooth frame, the scene still shows up", () => {
  const { frame, isCovered } = scene();
  frame(0);
  let time = 10_000;
  assert.equal(frame(time), "wait"); // dormiu sem aviso do navegador
  while (frame((time += 50)) !== "wake") assert.ok(time < 11_700);
  while (isCovered()) { frame((time += 50)); assert.ok(time < 13_000); }
});
