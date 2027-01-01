import assert from "node:assert/strict";
import { test } from "node:test";
import type { Duel } from "../../client/src/novo/battle.js";
import { bossAnalyzer, clock, timeLeft } from "../../client/src/novo/boss-analyzer.js";
import { prizeOf, type BossId, type Difficulty } from "../../shared/bosses.js";
import { newGame, newHunt } from "../../shared/state.js";
import { toView } from "../../shared/view.js";

const DUEL: Duel = { seconds: 60, hp: 75_000, max: 100_000, heroes: { warrior: { damage: 18_000, taken: 900, healed: 0 }, priest: { damage: 6000, taken: 100, healed: 750 } } };

/** O texto do quadro, sem as marcas. */
const read = (html: string): string => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");

function fighting(summon?: { boss: BossId; difficulty: Difficulty }) {
  const state = newGame("warrior", 0, 1);
  state.heroes.push(newGame("priest", 0, 1).heroes[0]);
  state.team = ["warrior", "priest"];
  state.hunt = { ...newHunt("rats", 10), challenge: true, ...(summon && { summon: { ...summon, back: newHunt("rats", 1) } }) };
  return toView(state);
}

test("the boss analyzer shows the fight and what each hero did", () => {
  const text = read(bossAnalyzer(fighting({ boss: "ignivar", difficulty: "easy" }), DUEL));
  for (const shown of ["Analisador da luta", "Tempo 1:00", "Dano/s 400", "Cai em 3:00", "Fúria em 4:00", "75.000 de 100.000 · 75%"]) assert.ok(text.includes(shown), `${shown}: ${text}`);
  assert.match(text, /Guerreiro \d+ 18\.000 75% 300 900 0/);
  assert.match(text, /Sacerdote \d+ 6\.000 25% 100 100 750/);
});

test("the boss analyzer never shows a forecast it cannot make", () => {
  assert.equal(timeLeft({ ...DUEL, seconds: 5 }), null);
  assert.equal(timeLeft({ ...DUEL, hp: DUEL.max }), null);
  assert.equal(timeLeft({ ...DUEL, hp: 0 }), 0);
  const start = bossAnalyzer(fighting(), { seconds: 0, hp: 10, max: 10, heroes: {} });
  assert.doesNotMatch(start, /NaN|Infinity|undefined/);
  assert.match(read(bossAnalyzer(fighting(), { ...DUEL, seconds: 301 })), /Fúria Ativa/);
});

test("the prize is the one the win pays: gold only in the dungeon", () => {
  const prize = read(bossAnalyzer(fighting({ boss: "ignivar", difficulty: "easy" }), DUEL)).split("Prêmio da vitória")[1];
  assert.ok(prize.includes(`Essência ${prizeOf("ignivar", "easy").essence.toLocaleString("pt-BR")}`), prize);
  assert.ok(!prize.includes("Ouro"));
  assert.ok(read(bossAnalyzer(fighting(), DUEL)).split("Prêmio da vitória")[1].includes("Ouro"));
});

test("with the animation off, the analyzer says so instead of showing zeros", () => {
  const html = bossAnalyzer(fighting(), null);
  assert.match(html, /Modo energia/);
  assert.doesNotMatch(html, /hero-rates/);
  assert.match(html, /Prêmio da vitória/);
});

test("minutes and seconds", () => assert.deepEqual([0, 9.9, 75, 3600].map(clock), ["0:00", "0:09", "1:15", "60:00"]));
