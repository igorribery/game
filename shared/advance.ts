// Passagem do tempo: joga luta por luta, ou treina, e o rei trabalha, até agora. A conta é a mesma com o jogo aberto ou fechado.
import { ROLES, worthOf } from "./waves.js";
import { earlyXp, forceOf, mob, skillCost, xpShare, xpToNext } from "./balance.js";
import { kindOf, slotsOf, TIERS, type Kind, type Rank, type SkillId, type Tier } from "./catalog.js";
import { fight } from "./combat.js";
import { foeOf, GOLDEN_RATE, HUNT_TYPES, huntById, lineupOf, rankIn, type HuntDef } from "./dungeons.js";
import { step } from "./rng.js";
import { drinkElixir, emptyItems, fighters, nextHunt, nextRandom, trainedSkills, trainingRate, type GameState, type Hero, type Report, type Training } from "./state.js";
import { POINTS_PER_CHARGE, spendCharges, trainedBy } from "./wands.js";
import { advanceWork } from "./work.js";

export const OFFLINE_CAP_MS = 12 * 3_600_000;
export const CHEST_AFTER_MS = 5 * 60_000;
const LUCK_SPREAD = 0.05;
/** Chance por monstro de cada material da masmorra. O chefe tenta várias vezes. */
const MATERIAL_CHANCE = 0.05;
/** Chance de o chefe soltar uma peça pronta, incomum ou melhor. */
export const BOSS_PIECE_CHANCE = 0.025;
/** Peças prontas de cada monstro dourado. */
export const GOLDEN_PIECES = 2;
const DROP_FALLOFF = 1.06;
export const GOLDEN_GOLD = 10;
/** O treino anda em trechos iguais, para render o mesmo com o jogo aberto ou fechado. */
const TRAINING_STEP_SECONDS = 10;

export const newReport = (floor: number): Report => ({
  seconds: 0, kills: 0, gold: 0, losses: 0, golden: 0, floorFrom: floor, floorTo: floor, bosses: 0, trainingSeconds: 0, levels: {}, skills: {}, items: emptyItems(),
  materials: {}, made: emptyItems(), elixirs: 0, wands: {}, work: {}, capped: false,
});

export function advance(state: GameState, now: number): Report {
  const report = newReport(state.hunt.floor);
  const away = now - state.seenAt;
  if (away < 0) {
    state.clock = state.seenAt = state.work.clock = now;
    return report;
  }
  const end = Math.min(now, state.seenAt + OFFLINE_CAP_MS);
  const play = state.activity === "training" ? playTraining : playFight;
  while (play(state, end, report));
  advanceWork(state, end, report);

  report.capped = away > OFFLINE_CAP_MS;
  report.seconds = (end - state.seenAt) / 1000;
  report.floorTo = state.hunt.floor;
  if (report.capped) state.clock = state.work.clock = now;
  state.seenAt = now;
  if (away > CHEST_AFTER_MS) state.chest = mergeReports(state.chest, report);
  return report;
}

function playTraining(state: GameState, end: number, report: Report): boolean {
  const finishedAt = state.clock + TRAINING_STEP_SECONDS * 1000;
  if (finishedAt > end) return false;
  state.clock = finishedAt;
  report.trainingSeconds += TRAINING_STEP_SECONDS;
  trainHeroes(state, state.heroes, TRAINING_STEP_SECONDS, report);
  return true;
}

/** Joga a próxima luta, se ela terminar até `end`. */
function playFight(state: GameState, end: number, report: Report): boolean {
  // O sorteio só é gasto se a luta terminar: assim o resultado não depende de quando se pergunta.
  const luck = step(state.seed);
  const { hunt } = state;
  const def = huntById(hunt.id);
  const force = forceOf(fighters(state), foeOf(def, hunt.floor), HUNT_TYPES[def.type].heavyAir && !hunt.shielded);
  // Os críticos saem de uma semente própria: a luta inteira gasta um sorteio só.
  let crits = luck.seed;
  const roll = (): number => {
    const next = step(crits);
    crits = next.seed;
    return next.value;
  };
  const result = fight(force, hunt.floor, hunt.wave, { luck: 1 + (luck.value * 2 - 1) * LUCK_SPREAD, roll, vitals: hunt.vitals });
  const finishedAt = state.clock + result.seconds * 1000;
  if (finishedAt > end) return false;

  state.seed = luck.seed;
  state.clock = finishedAt;
  trainHeroes(state, state.heroes.filter((hero) => !state.team.includes(hero.cls)), result.seconds, report);
  if (result.win) collectRewards(state, report);
  else report.losses++;
  state.hunt = nextHunt(hunt, result.win, result.vitals);
  if (state.hunt.wave === 0) {
    advanceWork(state, finishedAt, report); // só conta o elixir que ficou pronto antes do andar
    drinkElixir(state);
  }
  return true;
}

function collectRewards(state: GameState, report: Report): void {
  const { floor, wave } = state.hunt;
  const hunt = huntById(state.hunt.id);
  const enemy = mob(floor);
  const foes = lineupOf(hunt, floor, wave);
  const pays = HUNT_TYPES[hunt.type];
  grantXp(state, enemy.xp * worthOf(foes) * pays.xp, report);
  for (const role of foes) {
    if (role === "boss") lootBoss(state, hunt, enemy.gold * pays.gold, report);
    else lootMob(state, hunt, enemy.gold * pays.gold, ROLES[role].worth, report);
  }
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

function trainHeroes(state: GameState, heroes: readonly Hero[], seconds: number, report: Report): void {
  for (const hero of heroes) {
    train(hero, seconds / 60, report);
    trainWithWand(state, hero, seconds, report);
  }
}

/** A arma de treino soma com o treino normal, só nas maestrias dela. */
function trainWithWand(state: GameState, hero: Hero, seconds: number, report: Report): void {
  const { wand } = hero;
  if (!wand) return;
  const used = spendCharges(state, hero, seconds);
  report.wands[hero.cls] = (report.wands[hero.cls] ?? 0) + used;
  for (const id of trainedBy(wand)) gain(hero, id, used * POINTS_PER_CHARGE, report);
}

/** Sem foco, todas sobem no mesmo ritmo. Em foco, uma só recebe o treino inteiro. */
function train(hero: Hero, minutes: number, report: Report): void {
  for (const id of trainedSkills(hero)) gain(hero, id, minutes * trainingRate(hero, id), report);
}

function gain(hero: Hero, id: SkillId, points: number, report: Report): void {
  const gained = addPoints(hero.skills[id]!, points);
  if (!gained) return;
  const levels = (report.skills[hero.cls] ??= {});
  levels[id] = (levels[id] ?? 0) + gained;
}

/** Devolve quantos níveis a skill subiu. */
function addPoints(skill: Training, points: number): number {
  const before = skill.level;
  skill.points += points;
  while (skill.points >= skillCost(skill.level)) {
    skill.points -= skillCost(skill.level);
    skill.level++;
  }
  return skill.level - before;
}

/** `worth`: quantos monstros comuns ele vale. */
function lootMob(state: GameState, hunt: HuntDef, baseGold: number, worth: number, report: Report): void {
  countKill(state, report);
  const golden = nextRandom(state) < GOLDEN_RATE * worth;
  earnGold(state, baseGold * worth * (golden ? GOLDEN_GOLD : 1), report);
  dropMaterial(state, hunt, report, worth);
  if (!golden) return;
  report.golden++;
  for (let i = 0; i < GOLDEN_PIECES; i++) dropItem(state, hunt, report);
}

/** O chefe paga como vários monstros comuns, com uma chance de cada material por cada um. */
function lootBoss(state: GameState, hunt: HuntDef, baseGold: number, report: Report): void {
  countKill(state, report);
  report.bosses++;
  state.record = Math.max(state.record, state.hunt.floor);
  earnGold(state, baseGold * ROLES.boss.worth, report);
  for (let i = 0; i < ROLES.boss.worth; i++) dropMaterial(state, hunt, report);
  if (nextRandom(state) < BOSS_PIECE_CHANCE * falloff(state)) dropItem(state, hunt, report);
}

function countKill(state: GameState, report: Report): void {
  state.kills++;
  report.kills++;
}

function earnGold(state: GameState, gold: number, report: Report): void {
  state.gold += gold;
  report.gold += gold;
}

/** Andares muito abaixo do recorde quase não soltam nada. */
const falloff = (state: GameState): number => Math.min(1, DROP_FALLOFF ** (state.hunt.floor - state.record));

function dropMaterial(state: GameState, { materials }: HuntDef, report: Report, worth = 1): void {
  for (const id of materials) {
    if (nextRandom(state) >= MATERIAL_CHANCE * worth * falloff(state)) continue;
    state.materials[id]++;
    report.materials[id] = (report.materials[id] ?? 0) + 1;
  }
}

function dropItem(state: GameState, hunt: HuntDef, report: Report): void {
  const { kind, tier } = rollItem(state, HUNT_TYPES[hunt.type].maxTier, rankIn(hunt));
  state.bag[kind][tier]++;
  report.items[kind][tier]++;
}

const LOWEST_READY_TIER = 1;

/** Peça pronta: de um herói da conta, do nível da masmorra, de Incomum até `maxTier`. */
export function rollItem(state: GameState, maxTier: Tier, rank: Rank): { kind: Kind; tier: Tier } {
  const slots = state.heroes.flatMap(({ cls }) => slotsOf(cls));
  const kind = kindOf(slots[pick(state, slots.map(() => 1))], rank);
  const tier = pick(state, TIERS.map((t, k) => (k < LOWEST_READY_TIER || k > maxTier ? 0 : t.drop))) as Tier;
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

type Counts = Partial<Record<string, number>>;

function addCounts(a: Counts, b: Counts): Counts {
  const sum = { ...a };
  for (const [key, gained] of Object.entries(b)) sum[key] = (sum[key] ?? 0) + gained!;
  return sum;
}

const addItems = (a: number[][], b: number[][]): number[][] => a.map((row, kind) => row.map((count, tier) => count + b[kind][tier]));

export function mergeReports(a: Report | null, b: Report): Report {
  if (!a) return structuredClone(b);
  const skills = { ...a.skills };
  for (const [cls, gained] of Object.entries(b.skills) as [Hero["cls"], Counts][]) skills[cls] = addCounts(skills[cls] ?? {}, gained);
  return {
    seconds: a.seconds + b.seconds,
    kills: a.kills + b.kills,
    gold: a.gold + b.gold,
    losses: a.losses + b.losses,
    golden: a.golden + b.golden,
    floorFrom: a.floorFrom,
    floorTo: b.floorTo,
    bosses: a.bosses + b.bosses,
    trainingSeconds: a.trainingSeconds + b.trainingSeconds,
    levels: addCounts(a.levels, b.levels),
    skills,
    items: addItems(a.items, b.items),
    materials: addCounts(a.materials, b.materials),
    made: addItems(a.made, b.made),
    elixirs: a.elixirs + b.elixirs,
    wands: addCounts(a.wands, b.wands),
    work: addCounts(a.work, b.work),
    capped: a.capped || b.capped,
  };
}
