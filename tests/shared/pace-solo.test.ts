import { test } from "node:test";
import { around, checkPace } from "./pace.js";

test("a lone mage progresses at the pace of the design", () => {
  checkPace(39, "mage", { level8: around(1 / 24), level20: around(1), level50: around(7), level100: around(30), firstDivine: [6, 16], firstLegendary: [4 / 24, 20 / 24] });
});
