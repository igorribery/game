import assert from "node:assert/strict";
import { test } from "node:test";
import { heldFrom, orderOf, targetsOf } from "../../client/src/novo/gear-drag.js";
import { newGame } from "../../shared/state.js";
import { stackSlot, wornSlot } from "../../client/src/novo/slots.js";

test("a stored piece dropped on its hero is equipped, and only that hero takes it", () => {
  const [helmet] = Object.values(newGame("mage", 0, 1).heroes[0].gear);
  const held = heldFrom({ do: "pick", kind: String(helmet.kind), tier: "2", plus: "3" })!;
  assert.deepEqual(orderOf(held), ["equip", { kind: String(helmet.kind), tier: "2", plus: "3" }]);
  assert.match(targetsOf(held), /data-hero="mage"\] \.doll/);
  assert.doesNotMatch(targetsOf(held), /warrior/);
});

test("a worn piece goes back to the inventory", () => {
  const held = heldFrom({ do: "worn", cls: "mage", place: "helmet" })!;
  assert.equal(targetsOf(held), ".stored");
  assert.deepEqual(orderOf(held), ["takeoff", { cls: "mage", place: "helmet" }]);
});

test("nothing else can be dragged: materials, chests and empty places stay put", () => {
  const hero = { ...newGame("mage", 0, 1).heroes[0], gear: {} };
  assert.equal(heldFrom({ do: "use-material", id: "horn" }), null);
  assert.doesNotMatch(wornSlot(hero, "helmet", false, true), /draggable/);
  assert.match(wornSlot(newGame("mage", 0, 1).heroes[0], "helmet", false, true), /draggable="true"/);
  assert.doesNotMatch(stackSlot(0, 0, 1, false, "pick"), /draggable/);
});
