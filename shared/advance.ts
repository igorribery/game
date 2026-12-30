// Passagem do tempo: joga luta por luta, ou treina, e o rei trabalha, até agora. A conta é a mesma com o jogo aberto ou fechado.
import { BOSS_STAGE, ROLES, worthOf } from "./waves.js";
import { earlyXp, forceOf, mob, skillCost, xpShare, xpToNext } from "./balance.js";
import { BOSS_DROPS, HUNT_DROPS, kindOf, slotsOf, TIERS, type Kind, type Rank, type SkillId, type Tier } from "./catalog.js";
import { fight } from "./combat.js";
import { bossEssence, FLOORS, foeOf, GOLDEN_RATE, HUNT_TYPES, huntById, lineupOf, powerOn, rankIn, type HuntDef, wingAt } from "./dungeons.js";
import { step } from "./rng.js";
import { extractOf, type MaterialId } from "./materials.js";
import { xpBoost } from "./potions.js";
import { drinkAll, emptyItems, fighters, nextHunt, nextRandom, openFloor, payOf, trainedSkills, trainingRate, wearPotions, type GameState, type Hero, type Report, type Tally, type Training } from "./state.js";
import { POINTS_PER_CHARGE, spendCharges, trainedBy } from "./wands.js";
import { advanceWork } from "./work.js";

export const OFFLINE_CAP_MS = 12 * 3_600_000;
export const CHEST_AFTER_MS = 5 * 60_000;
const LUCK_SPREAD = 0.05;
/** Chance por monstro de cada material da masmorra. O chefe tenta várias vezes. */
export const MATERIAL_CHANCE = 0.1;
/** Chance do extrato do elemento da ala: cai em toda masmorra, cinco vezes mais raro que o material base dela. */
export const EXTRACT_CHANCE = 0.02;
/** Chance por monstro comum de cair a chave do boss. No limite do time, perto de uma a cada 2 horas. */
export const KEY_CHANCE = 1 / 800;
/** Chance de o capitão soltar uma peça pronta, incomum ou melhor. */
/** O boss paga XP e ouro como este tanto de monstros comuns do andar 10. */
export const BOSS_WORTH = 300;
export const BOSS_PIECE_CHANCE = 0.05;
/** Peças prontas de cada monstro dourado. */
export const GOLDEN_PIECES = 2;
const DROP_FALLOFF = 1.06;
export const GOLDEN_GOLD = 10;
/** O treino anda em trechos iguais, para render o mesmo com o jogo aberto ou fechado. */
const TRAINING_STEP_SECONDS = 10;

/** As chances do tipo da masmorra: a de Itens solta mais. A ficha mostra as mesmas. */
export const materialChance = (hunt: HuntDef): number => MATERIAL_CHANCE * HUNT_TYPES[hunt.type].materialBoost;
export const captainPieceChance = (hunt: HuntDef): number => BOSS_PIECE_CHANCE * HUNT_TYPES[hunt.type].pieceBoost;

export const newReport = (floor: number): Report => ({
  seconds: 0, kills: 0, gold: 0, losses: 0, golden: 0, keys: {}, slain: 0, essence: 0, floorFrom: floor, floorTo: floor, bosses: 0, trainingSeconds: 0, levels: {}, skills: {}, items: emptyItems(),
  materials: {}, made: emptyItems(), elixirs: 0, potions: 0, wands: {}, work: {}, capped: false,
});

/** Uma contagem de antes do dano por herói recomeça, para o total não sair menor que o tempo dela. */
function tallyOf(state: GameState): Tally {
  if (!state.tally?.damage) state.tally = { seconds: 0, kills: 0, gold: 0, xp: 0, damage: {}, items: emptyItems(), materials: {}, keys: 0 };
  return state.tally;
}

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
  const result = fight(force, hunt.floor, hunt.challenge ? BOSS_STAGE : hunt.wave, { luck: 1 + (luck.value * 2 - 1) * LUCK_SPREAD, roll, vitals: hunt.vitals });
  const finishedAt = state.clock + result.seconds * 1000;
  if (finishedAt > end) return false;

  state.seed = luck.seed;
  state.clock = finishedAt;
  tallyOf(state).seconds += result.seconds;
  const { damage } = tallyOf(state);
  state.team.forEach((cls, i) => { damage[cls] = (damage[cls] ?? 0) + result.damage[i]; });
  trainHeroes(state, state.heroes.filter((hero) => !state.team.includes(hero.cls)), result.seconds, report);
  if (!result.win) report.losses++;
  else if (hunt.challenge) slayBoss(state, def, report);
  else collectRewards(state, report);
  wearPotions(state, result.seconds);
  state.hunt = nextHunt(hunt, result.win, result.vitals);
  if (state.hunt.wave === 0) {
    advanceWork(state, finishedAt, report); // só conta o elixir que ficou pronto antes do andar
    drinkAll(state);
  }
  return true;
}

function collectRewards(state: GameState, report: Report): void {
  const { floor, wave } = state.hunt;
  const hunt = huntById(state.hunt.id);
  const enemy = mob(powerOn(hunt, floor));
  const foes = lineupOf(hunt, floor, wave);
  const pays = HUNT_TYPES[hunt.type], part = payOf(state);
  const gold = enemy.gold * pays.gold * part;
  grantXp(state, enemy.xp * worthOf(foes) * pays.xp * part, report);
  for (const role of foes) {
    if (role === "captain") lootCaptain(state, hunt, gold, report);
    else lootMob(state, hunt, gold, ROLES[role].worth, report);
  }
}

function grantXp(state: GameState, xp: number, report: Report): void {
  const share = xp * xpShare(state.team.length);
  for (const hero of state.heroes) {
    if (!state.team.includes(hero.cls)) continue;
    const gained = share * earlyXp(hero.level) * xpBoost(hero.buffs);
    tallyOf(state).xp += gained / state.team.length;
    hero.xp += gained;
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
  dropKey(state, hunt, report, worth);
  const golden = nextRandom(state) < GOLDEN_RATE * worth;
  earnGold(state, baseGold * worth * (golden ? GOLDEN_GOLD : 1), report);
  dropMaterial(state, hunt, report, worth);
  if (!golden) return;
  report.golden++;
  for (let i = 0; i < GOLDEN_PIECES; i++) dropItem(state, hunt, report);
}

/** O boss paga XP, ouro, essência e uma peça rara ou melhor. */
function slayBoss(state: GameState, hunt: HuntDef, report: Report): void {
  countKill(state, report);
  const { xp, gold } = mob(powerOn(hunt, FLOORS)), pays = HUNT_TYPES[hunt.type], part = BOSS_WORTH * payOf(state);
  grantXp(state, xp * pays.xp * part, report);
  earnGold(state, gold * pays.gold * part, report);
  state.slain[hunt.id] = (state.slain[hunt.id] ?? 0) + 1;
  state.essence += bossEssence(hunt);
  report.slain++;
  report.essence += bossEssence(hunt);
  dropItem(state, hunt, report, "boss");
}

/** A chave é da masmorra em que o monstro caiu. */
function dropKey(state: GameState, hunt: HuntDef, report: Report, worth: number): void {
  if (nextRandom(state) >= KEY_CHANCE * worth * falloff(state)) return;
  state.keys[hunt.id] = (state.keys[hunt.id] ?? 0) + 1;
  report.keys[hunt.id] = (report.keys[hunt.id] ?? 0) + 1;
  tallyOf(state).keys++;
}

/** O capitão paga como vários monstros comuns, com uma chance de cada material por cada um. */
function lootCaptain(state: GameState, hunt: HuntDef, baseGold: number, report: Report): void {
  countKill(state, report);
  report.bosses++;
  state.record = Math.max(state.record, powerOn(hunt, state.hunt.floor));
  state.cleared[hunt.id] = Math.max(state.cleared[hunt.id] ?? 0, state.hunt.floor);
  dropKey(state, hunt, report, ROLES.captain.worth);
  earnGold(state, baseGold * ROLES.captain.worth, report);
  for (let i = 0; i < ROLES.captain.worth; i++) dropMaterial(state, hunt, report);
  if (nextRandom(state) < captainPieceChance(hunt) * falloff(state)) dropItem(state, hunt, report);
}

function countKill(state: GameState, report: Report): void {
  state.kills++;
  report.kills++;
  tallyOf(state).kills++;
}

function earnGold(state: GameState, gold: number, report: Report): void {
  state.gold += gold;
  report.gold += gold;
  tallyOf(state).gold += gold;
}

/** Andares muito abaixo do último aberto da masmorra quase não soltam nada. */
function falloff(state: GameState): number {
  const hunt = huntById(state.hunt.id);
  return dropFalloff(hunt, state.hunt.floor, openFloor(state, hunt.id));
}

/** Parte das chances de queda que sobra no andar, para o último aberto. A ficha da masmorra mostra a mesma conta. */
export const dropFalloff = (hunt: HuntDef, floor: number, open: number): number => Math.min(1, DROP_FALLOFF ** (powerOn(hunt, floor) - powerOn(hunt, open)));

function dropMaterial(state: GameState, hunt: HuntDef, report: Report, worth = 1): void {
  const left = worth * falloff(state);
  const roll = (id: MaterialId, chance: number): void => {
    if (nextRandom(state) >= chance * left) return;
    state.materials[id]++;
    report.materials[id] = (report.materials[id] ?? 0) + 1;
    const { materials: dropped } = tallyOf(state);
    dropped[id] = (dropped[id] ?? 0) + 1;
  };
  for (const id of hunt.materials) roll(id, materialChance(hunt));
  const [, element] = hunt.wings[wingAt(state.hunt.floor)];
  roll(extractOf(element), EXTRACT_CHANCE);
}

function dropItem(state: GameState, hunt: HuntDef, report: Report, source: DropSource = "hunt"): void {
  const { kind, tier } = rollItem(state, dropOdds(hunt, source), rankIn(hunt));
  state.bag[kind][tier]++;
  report.items[kind][tier]++;
  tallyOf(state).items[kind][tier]++;
}

export type DropSource = "hunt" | "boss";

/** Peso de cada raridade ali. A masmorra de ouro para no Incomum, mesmo no boss. */
export function dropOdds(hunt: HuntDef, source: DropSource): number[] {
  const { maxTier } = HUNT_TYPES[hunt.type];
  const odds = (source === "boss" ? BOSS_DROPS : HUNT_DROPS).slice(0, maxTier + 1);
  return odds.some((weight) => weight > 0) ? odds : TIERS.slice(0, maxTier + 1).map((_, tier) => (tier === maxTier ? 100 : 0));
}

/** Peça pronta: de um herói da conta, do nível da masmorra, com a raridade sorteada em `odds`. */
export function rollItem(state: GameState, odds: readonly number[], rank: Rank): { kind: Kind; tier: Tier } {
  const slots = state.heroes.flatMap(({ cls }) => slotsOf(cls));
  const kind = kindOf(slots[pick(state, slots.map(() => 1))], rank);
  const tier = pick(state, [...odds]) as Tier;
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
    keys: addCounts(a.keys, b.keys),
    slain: a.slain + b.slain,
    essence: a.essence + b.essence,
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
    potions: a.potions + b.potions,
    wands: addCounts(a.wands, b.wands),
    work: addCounts(a.work, b.work),
    capped: a.capped || b.capped,
  };
}
