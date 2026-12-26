import { test } from "node:test";
import { around, checkPace } from "./pace.js";

test("a trio progresses at the pace of the design", () => {
  checkPace(33, undefined, { level8: around(1 / 24), level20: around(1), level50: around(7), level100: around(25), firstDivine: around(11), firstLegendary: [4 / 24, 20 / 24] });
});
