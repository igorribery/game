import assert from "node:assert/strict";
import { test } from "node:test";
import { currentHour, daylight } from "../../client/src/novo/daylight.js";

test("de dia as cores são as originais; de noite tudo escurece", () => {
  for (const hour of [7, 12, 17]) assert.deepEqual(daylight(hour), { tint: [255, 255, 255], night: 0 });
  for (const hour of [0, 3, 20, 23.99]) assert.equal(daylight(hour).night, 1);
});

test("a luz muda aos poucos, sem salto entre um minuto e outro", () => {
  for (let minute = 0; minute < 1440; minute++) {
    const now = daylight(minute / 60);
    const next = daylight(((minute + 1) % 1440) / 60);
    assert.ok(Math.abs(now.night - next.night) < 0.02);
    now.tint.forEach((value, i) => assert.ok(Math.abs(value - next.tint[i]) <= 4));
  }
});

test("a hora vem do relógio local", () => {
  assert.equal(currentHour(new Date(2026, 11, 26, 18, 30)), 18.5);
});
