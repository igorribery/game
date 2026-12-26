// Jogador simulado, para medir o ritmo com o motor real.
import { advance } from "../../shared/advance.js";
import { HUNTS, type ClassId, type HuntId, type Kind, type Tier } from "../../shared/catalog.js";
import { equipBest, fuse, FUSE_PIECES, fuseCost, sell, slotsOf } from "../../shared/items.js";
import { newGame, nextUnlock, setHunt, setTeam, unlockHero, type GameState } from "../../shared/state.js";

const HALF_HOUR = 30 * 60_000;
const DAY = 24 * 3_600_000;
const HOURS_PER_DAY = 14;
const TRIO: ClassId[] = ["warrior", "mage", "paladin"];
const PLAIN_HUNTS: HuntId[] = ["dragons", "trolls", "rats"];

/** Dia em que cada marco foi atingido. As primeiras 6 horas contam como jogo contínuo. */
export type Milestones = Partial<Record<string, number>>;

export function runBot(opts: { seed: number; solo?: ClassId; days: number }): Milestones {
  const classes = opts.solo ? [opts.solo] : TRIO;
  const state = newGame(classes[0], 0, opts.seed);
  const reached: Milestones = {};
  for (let played = HALF_HOUR / 30; ; played += played < 6 * 3_600_000 ? HALF_HOUR / 30 : HALF_HOUR) {
    const day = calendarDay(played);
    if (day > opts.days) return reached;
    advance(state, played);
    state.chest = null;
    manage(state, classes);
    note(state, day, reached);
  }
}

/** Converte horas de caça em dias de calendário. */
function calendarDay(played: number): number {
  const firstSession = 6 * 3_600_000;
  return played <= firstSession ? played / DAY : 0.25 + ((played - firstSession) / DAY) * (24 / HOURS_PER_DAY);
}

function manage(state: GameState, classes: ClassId[]): void {
  const next = classes[state.heroes.length];
  const level = nextUnlock(state);
  if (next && level && state.heroes.some((h) => h.level >= level)) {
    unlockHero(state, next);
    setTeam(state, state.heroes.map((h) => h.cls), state.seenAt);
  }
  const hunt = PLAIN_HUNTS.find((id) => HUNTS.find((h) => h.id === id)!.record <= state.record)!;
  if (hunt !== state.hunt.id) setHunt(state, hunt, Math.min(state.hunt.floor, state.record), false, state.seenAt);
  equipBest(state);
  for (let tier = 0 as Tier; tier < 6; tier++) for (let kind = 0 as Kind; kind < 6; kind++) fuseStack(state, kind, tier);
  equipBest(state);
}

function fuseStack(state: GameState, kind: Kind, tier: Tier): void {
  while (state.bag[kind][tier] >= FUSE_PIECES) {
    if (state.gold >= fuseCost(tier)) fuse(state, kind, tier, 0, false);
    else if (!sellUnused(state, tier)) return;
  }
}

/** Paga a taxa vendendo uma peça que ninguém do grupo usa. */
function sellUnused(state: GameState, below: Tier): boolean {
  const used = new Set(state.heroes.flatMap((h) => slotsOf(h.cls)));
  for (let tier = below; tier >= 0; tier--) {
    for (let kind = 0 as Kind; kind < 6; kind++) {
      if (!used.has(kind) && state.bag[kind][tier] > 0) return sell(state, kind, tier as Tier, 1) > 0;
    }
  }
  return false;
}

function note(state: GameState, day: number, reached: Milestones): void {
  const level = Math.max(...state.heroes.map((h) => h.level));
  for (const target of [2, 8, 20, 50, 100, 200]) if (level >= target) reached[`level${target}`] ??= day;
  const byKind = state.bag.map((row, kind) => Math.max(row.findLastIndex((n) => n > 0), ...state.heroes.map((h) => h.gear[kind as Kind] ?? -1)));
  const [best, , , typical] = byKind.sort((a, b) => b - a);
  for (const [tier, name] of [[3, "Legendary"], [4, "Mythic"], [5, "Divine"], [6, "Celestial"]] as const) {
    if (best >= tier) reached[`first${name}`] ??= day;
    if (typical >= tier) reached[`typical${name}`] ??= day;
  }
}
