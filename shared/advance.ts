// Passagem do tempo: joga onda por onda até agora. A conta é a mesma com o jogo aberto ou fechado.
import { earlyXp, mob, PACK_SIZE, skillCost, wave, xpShare, xpToNext } from "./balance.js";
import { huntById, KINDS, TIERS, type HuntDef, type Kind, type Tier } from "./catalog.js";
import { step } from "./rng.js";
import { emptyItems, fighters, nextRandom, WINS_AFTER_LOSS, WINS_TO_CLIMB, type GameState, type Hero, type Report } from "./state.js";

export const OFFLINE_CAP_MS = 12 * 3_600_000;
export const CHEST_AFTER_MS = 5 * 60_000;
const LUCK_SPREAD = 0.05;
const DROP_CHANCE = 0.004;
const DROP_FALLOFF = 1.06;
const GOLDEN_GOLD = 10;
const GUARANTEED_DROP_KILL = 10;
const SKILL_PER_MINUTE = { hunting: 24, training: 30 };

const newReport = (floor: number): Report => ({
  seconds: 0, kills: 0, gold: 0, losses: 0, golden: 0, floorFrom: floor, floorTo: floor, levels: {}, items: emptyItems(), capped: false,
});

export function advance(state: GameState, now: number): Report {
  const report = newReport(state.hunt.floor);
  const away = now - state.seenAt;
  if (away < 0) {
    state.clock = state.seenAt = now;
    return report;
  }
  const end = Math.min(now, state.seenAt + OFFLINE_CAP_MS);
  while (playWave(state, end, report));

  report.capped = away > OFFLINE_CAP_MS;
  report.seconds = (end - state.seenAt) / 1000;
  report.floorTo = state.hunt.floor;
  if (report.capped) state.clock = now;
  state.seenAt = now;
  if (away > CHEST_AFTER_MS) state.chest = mergeReports(state.chest, report);
  return report;
}

/** Joga a próxima onda, se ela terminar até `end`. */
function playWave(state: GameState, end: number, report: Report): boolean {
  // O sorteio só é gasto se a onda terminar: assim o resultado não depende de quando se pergunta.
  const luck = step(state.seed);
  const result = wave(fighters(state), state.hunt.floor, 1 + (luck.value * 2 - 1) * LUCK_SPREAD);
  const finishedAt = state.clock + result.seconds * 1000;
  if (finishedAt > end) return false;

  state.seed = luck.seed;
  state.clock = finishedAt;
  trainSkills(state, result.seconds / 60);
  if (result.win) collectRewards(state, report);
  else report.losses++;
  moveFloor(state, result.win);
  return true;
}

function collectRewards(state: GameState, report: Report): void {
  const hunt = huntById(state.hunt.id);
  const enemy = mob(state.hunt.floor);
  state.record = Math.max(state.record, state.hunt.floor);
  grantXp(state, enemy.xp * PACK_SIZE * hunt.xp, report);
  for (let i = 0; i < PACK_SIZE; i++) lootMob(state, hunt, enemy.gold * hunt.gold, report);
}

function grantXp(state: GameState, xp: number, report: Report): void {
  const share = xp * xpShare(state.team.length);
  for (const hero of state.heroes) {
    if (!state.team.includes(hero.cls)) continue;
    hero.xp += share * earlyXp(hero.level);
    while (hero.xp >= xpToNext(hero.level)) {
      hero.xp -= xpToNext(hero.level);
      hero.level++;
      report.levels[hero.cls] = (report.levels[hero.cls] ?? 0) + 1;
    }
  }
}

function trainSkills(state: GameState, minutes: number): void {
  for (const hero of state.heroes) {
    addSkill(hero, minutes * (state.team.includes(hero.cls) ? SKILL_PER_MINUTE.hunting : SKILL_PER_MINUTE.training));
  }
}

function addSkill(hero: Hero, points: number): void {
  hero.skillPoints += points;
  while (hero.skillPoints >= skillCost(hero.skill)) {
    hero.skillPoints -= skillCost(hero.skill);
    hero.skill++;
  }
}

function lootMob(state: GameState, hunt: HuntDef, baseGold: number, report: Report): void {
  state.kills++;
  report.kills++;
  const golden = nextRandom(state) < hunt.goldenRate;
  const gold = baseGold * (golden ? GOLDEN_GOLD : 1);
  state.gold += gold;
  report.gold += gold;
  if (golden) report.golden++;

  const chance = DROP_CHANCE * Math.min(1, DROP_FALLOFF ** (state.hunt.floor - state.record));
  const dropped = nextRandom(state) < chance;
  if (!golden && !dropped && state.kills !== GUARANTEED_DROP_KILL) return;
  const { kind, tier } = rollItem(state, hunt, golden ? 1 : 0);
  state.bag[kind][tier]++;
  report.items[kind][tier]++;
}

export function rollItem(state: GameState, hunt: HuntDef, minTier: Tier): { kind: Kind; tier: Tier } {
  const kind = pick(state, KINDS.map((_, k) => (k === hunt.favorite ? 2 : 1))) as Kind;
  const tier = pick(state, TIERS.map((t, k) => (k < minTier ? 0 : t.drop))) as Tier;
  return { kind, tier };
}

/** Sorteia um índice na proporção dos pesos. */
function pick(state: GameState, weights: number[]): number {
  let left = nextRandom(state) * weights.reduce((a, b) => a + b, 0);
  let last = 0;
  for (let i = 0; i < weights.length; i++) {
    if (weights[i] === 0) continue;
    last = i;
    if ((left -= weights[i]) < 0) break;
  }
  return last;
}

function moveFloor(state: GameState, won: boolean): void {
  const { hunt } = state;
  if (won) {
    hunt.wins++;
    if (hunt.wins < hunt.need || (hunt.locked && hunt.floor >= hunt.home)) return;
    hunt.floor++;
    hunt.need = WINS_TO_CLIMB;
  } else if (hunt.floor > 1) {
    hunt.floor--;
    hunt.need = WINS_AFTER_LOSS;
  }
  hunt.wins = 0;
}

export function mergeReports(a: Report | null, b: Report): Report {
  if (!a) return structuredClone(b);
  const levels = { ...a.levels };
  for (const [cls, gained] of Object.entries(b.levels) as [Hero["cls"], number][]) levels[cls] = (levels[cls] ?? 0) + gained;
  return {
    seconds: a.seconds + b.seconds,
    kills: a.kills + b.kills,
    gold: a.gold + b.gold,
    losses: a.losses + b.losses,
    golden: a.golden + b.golden,
    floorFrom: a.floorFrom,
    floorTo: b.floorTo,
    levels,
    items: a.items.map((row, kind) => row.map((count, tier) => count + b.items[kind][tier])),
    capped: a.capped || b.capped,
  };
}
