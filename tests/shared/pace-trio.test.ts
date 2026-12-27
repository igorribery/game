import { test } from "node:test";
import { around, checkPace } from "./pace.js";

test("a trio progresses at the pace of the design", async () => {
  await checkPace(33, undefined, { level8: around(1 / 24), level20: around(1), level50: around(7), level100: around(25), firstRare: [2 / 24, 1.5], firstLegendary: [0.5, 5], hoard3: [0, 24], hoard7: [0, 24], hoard25: [0, 24] });
});
