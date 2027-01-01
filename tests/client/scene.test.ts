import assert from "node:assert/strict";
import { test } from "node:test";
import { createBattle } from "../../client/src/novo/battle.js";
import { Painter, SCALE } from "../../client/src/novo/painter.js";
import { createScene } from "../../client/src/novo/scene.js";
import type { ClassId } from "../../shared/catalog.js";
import { newGame, newHunt } from "../../shared/state.js";
import { toView } from "../../shared/view.js";

/** Tela de mentira: aceita qualquer desenho e não desenha nada. A cena roda inteira, sem navegador. */
function fakeCanvas(): HTMLCanvasElement {
  const nothing = new Proxy(function () {}, {
    get: (_target, name) => (name === "width" ? 10 : name === Symbol.toPrimitive ? () => 0 : nothing),
    apply: () => nothing,
    set: () => true,
  });
  return { width: 0, height: 0, clientWidth: 900, clientHeight: 500, getContext: () => nothing } as unknown as HTMLCanvasElement;
}

Object.assign(globalThis, {
  document: { createElement: fakeCanvas, fonts: { check: () => false } },
  addEventListener: () => {},
  ResizeObserver: class { observe(): void {} },
  Image: class { complete = false; },
  fetch: () => new Promise(() => {}),
});

/** Onde o Guerreiro está no mundo em cada quadro. A camada da frente diz onde a câmera está. */
function walkOf(team: ClassId[], seconds: number, boss = false): number[] {
  const state = newGame(team[0], 0, 1);
  state.heroes = team.map((cls) => newGame(cls, 0, 1).heroes[0]);
  for (const hero of state.heroes) {
    hero.level = 30;
    for (const skill of Object.values(hero.skills)) skill.level = 40;
  }
  state.team = team;
  state.hunt = boss ? { ...newHunt("rats", 10), challenge: true } : newHunt("rats", 1);

  const path: number[] = [];
  let eye = 0;
  const { layer, cel } = Painter.prototype;
  Painter.prototype.layer = function (name, offset) {
    if (name.endsWith("-perto.webp")) eye = offset / SCALE;
  };
  Painter.prototype.cel = function (file, _sheet, _cell, x, _y, options) {
    if (file.includes("warrior") && options?.alpha === undefined) path.push(x + eye);
  };
  try {
    const battle = createBattle(createScene(fakeCanvas(), false), () => 0.5);
    battle.setView(toView(state), null);
    for (let frame = 0; frame < seconds * 60; frame++) battle.tick(1 / 60);
  } finally {
    Object.assign(Painter.prototype, { layer, cel });
  }
  return path;
}

test("the warrior only moves forward: a blow steps out and back a little, nothing more", () => {
  const path = walkOf(["warrior", "arbalist", "warlock"], 300);
  assert.ok(path.length > 10_000, `drawn ${path.length} times`);
  let far = -Infinity, back = 0, leap = 0;
  path.forEach((x, i) => {
    far = Math.max(far, x);
    back = Math.max(back, far - x);
    if (i) leap = Math.max(leap, Math.abs(x - path[i - 1]));
  });
  assert.ok(back <= 30, `walked back ${back.toFixed(0)} points`); // o passo do golpe mais o tranco de apanhar
  assert.ok(leap <= 12, `jumped ${leap.toFixed(0)} points in one frame`);
});

test("a slow hero trails behind without leaving the screen, and still never drags the warrior back", () => {
  const seen: number[] = [];
  const { cel } = Painter.prototype;
  Painter.prototype.cel = function (file, _sheet, _cell, x, _y, options) {
    if (file.includes("mage") && options?.alpha === undefined) seen.push(x);
  };
  try {
    const scene = createScene(fakeCanvas(), false);
    const lives = { warrior: 1, mage: 1 };
    const hud = { team: ["warrior", "mage"] as ClassId[], lives, place: "", floor: 1, stage: 0, waves: 3, boss: null, hunt: newHunt("rats", 1) };
    let time = 0;
    const play = (seconds: number) => {
      for (let frame = 0; frame < seconds * 60; frame++) {
        time += 1 / 60;
        scene.step(time, 1 / 60, hud);
        scene.draw(time, 1 / 60, hud, 1);
      }
    };
    scene.wave("rats", [], true, 1.9, {});
    play(3);
    const together = seen.at(-1)!;
    scene.wave("rats", [], false, 1.9, { mage: 2 });
    play(1.4);
    const trailing = seen.at(-1)!;
    play(3);
    assert.ok(trailing < together - 40, `not behind: ${trailing} vs ${together}`);
    assert.ok(Math.min(...seen.slice(-260)) >= 0, "left the screen");
    assert.ok(Math.abs(seen.at(-1)! - together) < 20, `did not catch up: ${seen.at(-1)} vs ${together}`);
  } finally {
    Painter.prototype.cel = cel;
  }
});

test("the boss throws the warrior back, and it runs to its place again without leaving the screen", () => {
  const path = walkOf(["warrior", "mage", "priest"], 40, true);
  let top = -Infinity, back = 0, lowest = 0;
  path.forEach((x, i) => {
    top = Math.max(top, x);
    if (top - x > back) [back, lowest] = [top - x, i];
  });
  assert.ok(back > 100 && back < 260, `recuo de ${back}`);
  assert.ok(Math.max(...path.slice(lowest)) > path[lowest] + back - 25, "volta ao lugar");
  for (let i = 1; i < path.length; i++) assert.ok(Math.abs(path[i] - path[i - 1]) < 40, `salto de ${path[i] - path[i - 1]}`);
});
