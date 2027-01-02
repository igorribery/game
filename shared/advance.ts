// Passagem do tempo: joga luta por luta, ou treina, e o rei trabalha, até agora. A conta é a mesma com o jogo aberto ou fechado.
import { ROLES, worthOf } from "./waves.js";
import { earlyXp, mob, skillCost, xpShare, xpToNext } from "./balance.js";
import { BOSS_DROPS, HUNT_DROPS, kindOf, slotsOf, TIERS, type ClassId, type Kind, type Rank, type SkillId, type Tier } from "./catalog.js";
import { DIFFICULTIES, ELEMENT_BOSSES, LORD, oddsOf, paysInFull, pieceRank, prizeOf, type BossId, type Difficulty } from "./bosses.js";
import { benchLimit, benchXpAt, bonusOf, cents } from "./buildings.js";
import { bossEssence, FLOORS, foeOf, GOLDEN_RATE, HUNT_TYPES, huntById, lineupOf, powerOn, countsForBosses, rankIn, type HuntDef, wingAt } from "./dungeons.js";
import { step } from "./rng.js";
import { extractOf, type MaterialId } from "./materials.js";
import { xpBoost } from "./potions.js";
import { bestLevel, drinkAll, emptyItems, faceAgain, fightNow, HUNT_TRAINING, nextHunt, nextRandom, openFloor, payOf, settleFight, spendCall, startTraining, trainedSkills, trainingRate, wearPotions, type BossChest, type ChestSource, type GameState, type Hero, type Report, type Tally, type Training } from "./state.js";
import { SECONDS_PER_CHARGE, spendCharges, trainedBy, wandRate } from "./wands.js";
import { advanceWork } from "./work.js";

const HOUR_MS = 3_600_000;
/** Até quanto o jogo fechado rende: o time na masmorra, depois o treino, e o treino de quem tem varinha com carga. Aberto, não há limite. */
export const AWAY = { dungeon: 12 * HOUR_MS, training: 24 * HOUR_MS, wand: 7 * 24 * HOUR_MS } as const;
export const CHEST_AFTER_MS = 5 * 60_000;
/** Chance por monstro de cada material da masmorra. O chefe tenta várias vezes. */
export const MATERIAL_CHANCE = 0.1;
/** Chance do extrato do elemento da ala: cai em toda masmorra, cinco vezes mais raro que o material base dela. */
export const EXTRACT_CHANCE = 0.02;
/** Chance por monstro comum de cair a chave do boss. No limite do time, perto de uma a cada 2 horas. */
export const KEY_CHANCE = 1 / 800;
/** O boss paga XP e ouro como este tanto de monstros comuns do andar 10. */
export const BOSS_WORTH = 150;
/** Chance de o capitão soltar um baú, com uma peça pronta. */
export const BOSS_PIECE_CHANCE = 0.05;
/** Peças prontas de cada monstro dourado. */
export const GOLDEN_PIECES = 2;
const DROP_FALLOFF = 1.06;
export const GOLDEN_GOLD = 10;
/** O treino anda em trechos iguais, para render o mesmo com o jogo aberto ou fechado. */
const TRAINING_STEP_SECONDS = 10;
/** Sobra de arredondamento: menos que isto de treino não gasta carga. */
const SPARE_SECONDS = 1e-4;

/** As chances do tipo da masmorra: a de Itens solta mais. `building`: o bônus do prédio das Masmorras. A ficha mostra as mesmas. */
export const materialChance = (hunt: HuntDef, building = 0): number => MATERIAL_CHANCE * HUNT_TYPES[hunt.type].materialBoost * (1 + building);
export const extractChance = (building = 0): number => EXTRACT_CHANCE * (1 + building);
export const captainPieceChance = (hunt: HuntDef, building = 0): number => BOSS_PIECE_CHANCE * HUNT_TYPES[hunt.type].pieceBoost * (1 + building);

export const newReport = (floor: number): Report => ({
  seconds: 0, kills: 0, gold: 0, losses: 0, golden: 0, keys: {}, slain: 0, essence: 0, chests: [], floorFrom: floor, floorTo: floor, bosses: 0, trainingSeconds: 0, levels: {}, skills: {}, items: emptyItems(),
  materials: {}, elixirs: 0, potions: 0, wands: {}, wandChests: {}, work: {}, rested: false,
});

/** Uma contagem de antes do dano por herói recomeça, para o total não sair menor que o tempo dela. */
function tallyOf(state: GameState): Tally {
  if (!state.tally?.damage) state.tally = { seconds: 0, kills: 0, gold: 0, xp: 0, damage: {}, items: emptyItems(), materials: {}, keys: 0 };
  return state.tally;
}

/** A parte de um herói na contagem. Na que já corria antes de ela existir, ele começa com a média do time. */
function shareOf(state: GameState, cls: ClassId): { seconds: number; xp: number } {
  const tally = tallyOf(state);
  tally.heroes ??= Object.fromEntries(state.team.map((one) => [one, { seconds: tally.seconds, xp: tally.xp }]));
  return (tally.heroes[cls] ??= { seconds: 0, xp: 0 });
}

export function advance(state: GameState, now: number): Report {
  const report = newReport(state.hunt.floor);
  const away = now - state.seenAt;
  if (away < 0) {
    state.clock = state.seenAt = state.work.clock = now;
    return report;
  }
  const stopped = playUntil(state, now, report);
  advanceWork(state, now, report); // a fila da Alquimia tem fim próprio
  report.seconds = ((stopped ? state.clock : now) - state.seenAt) / 1000;
  report.floorTo = state.hunt.floor;
  if (stopped) state.clock = now;
  state.seenAt = now;
  if (away > CHEST_AFTER_MS && state.activity !== "idle") state.chest = mergeReports(state.chest, report);
  return report;
}

/** Luta ou treina até `end`. Devolve se tudo parou antes, porque o tempo de ausência acabou. */
function playUntil(state: GameState, end: number, report: Report): boolean {
  const leavesAt = state.seenAt + AWAY.dungeon;
  const closedAt = state.clock; // quem está fora do time treina desde já
  let teamSince = closedAt;
  // Escolhe a cada passo: o time que treinava volta ao treino depois da luta com um chefe.
  for (;;) {
    if (state.activity === "idle") return false;
    if (state.activity === "training") {
      const heroes = stillTraining(state, closedAt, teamSince);
      if (!heroes.length) return true;
      if (!playTraining(state, end, heroes, report)) return false;
    } else if (state.clock < leavesAt) {
      if (!playFight(state, end, report)) return false;
      teamSince = state.clock;
    } else {
      startTraining(state, state.clock);
      report.rested = true;
    }
  }
}

/** Quem ainda treina: cada herói no prazo dele, que é maior com varinha em uso. */
const stillTraining = ({ clock, heroes, team }: GameState, closedAt: number, teamSince: number): readonly Hero[] =>
  heroes.filter(({ cls, wand }) => clock - (team.includes(cls) ? teamSince : closedAt) < (wand ? AWAY.wand : AWAY.training));

function playTraining(state: GameState, end: number, heroes: readonly Hero[], report: Report): boolean {
  const finishedAt = state.clock + TRAINING_STEP_SECONDS * 1000;
  if (finishedAt > end) return false;
  state.clock = finishedAt;
  report.trainingSeconds += TRAINING_STEP_SECONDS;
  trainHeroes(state, heroes, TRAINING_STEP_SECONDS, report);
  return true;
}

/** Joga a próxima luta, se ela terminar até `end`. */
function playFight(state: GameState, end: number, report: Report): boolean {
  // O sorteio só é gasto se a luta terminar: assim o resultado não depende de quando se pergunta.
  const { hunt } = state;
  const def = huntById(hunt.id);
  const result = fightNow(state);
  const finishedAt = state.clock + result.seconds * 1000;
  if (finishedAt > end) return false;

  state.seed = step(state.seed).seed;
  state.clock = finishedAt;
  for (const cls of state.team) shareOf(state, cls).seconds += result.seconds;
  tallyOf(state).seconds += result.seconds;
  const { damage } = tallyOf(state);
  state.team.forEach((cls, i) => { damage[cls] = (damage[cls] ?? 0) + result.damage[i]; });
  const fought = (hero: Hero): boolean => state.team.includes(hero.cls);
  trainHeroes(state, state.heroes.filter((hero) => !fought(hero)), result.seconds, report);
  for (const hero of state.heroes.filter(fought)) train(hero, (result.seconds / 60) * HUNT_TRAINING * (1 + bonusOf(state, "training")), report);
  if (!result.win) report.losses++;
  else if (hunt.summon) winSummon(state, hunt.summon, report);
  else if (hunt.challenge) slayBoss(state, def, report);
  else collectRewards(state, report);
  wearPotions(state, result.seconds);
  state.hunt = nextHunt(hunt, result.win, result.vitals);
  settleFight(state);
  if (hunt.repeat) faceAgain(state);
  if (hunt.summon?.training) state.activity = "training";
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
  const building = bonusOf(state, "gate");
  for (const hero of state.heroes) {
    if (!state.team.includes(hero.cls)) continue;
    const gained = share * earlyXp(hero.level) * xpBoost(hero.buffs, building);
    shareOf(state, hero.cls).xp += gained;
    tallyOf(state).xp += gained / state.team.length;
    raise(hero, gained, Infinity, report);
  }
  // O banco vem depois: o teto dele segue o mais forte. Poção só vale para quem luta.
  const limit = benchLimit(bestLevel(state)), part = benchXpAt(state.buildings.training) * (1 + building);
  for (const hero of state.heroes) {
    if (!state.team.includes(hero.cls) && hero.level < limit) raise(hero, share * part * earlyXp(hero.level), limit, report);
  }
}

/** Soma a XP e sobe os níveis que ela paga. No nível `limit` o herói para, e a sobra se perde. */
function raise(hero: Hero, gained: number, limit: number, report: Report): void {
  hero.xp += gained;
  while (hero.xp >= xpToNext(hero.level)) {
    hero.xp -= xpToNext(hero.level);
    hero.level++;
    report.levels[hero.cls] = (report.levels[hero.cls] ?? 0) + 1;
    if (hero.level >= limit) hero.xp = 0;
  }
}

function trainHeroes(state: GameState, heroes: readonly Hero[], seconds: number, report: Report): void {
  const worth = 1 + bonusOf(state, "training");
  for (const hero of heroes) {
    const left = trainWithWand(state, hero, seconds, worth, report);
    if (left > SPARE_SECONDS) train(hero, (left / 60) * worth, report);
  }
}

/** Com uma arma de treino em uso, só as maestrias dela sobem. Devolve os segundos que sobraram sem arma. `worth`: quanto cada ponto rende com o Centro de Treinamento. */
function trainWithWand(state: GameState, hero: Hero, seconds: number, worth: number, report: Report): number {
  let left = seconds;
  // Acabando uma arma no meio do trecho, a próxima usa o tempo que sobrou.
  while (hero.wand && left > SPARE_SECONDS) {
    const { wand } = hero;
    const used = spendCharges(state, hero, left);
    left -= used * SECONDS_PER_CHARGE;
    report.wands[hero.cls] = (report.wands[hero.cls] ?? 0) + used;
    for (const id of trainedBy(wand)) gain(hero, id, ((used * SECONDS_PER_CHARGE) / 60) * wandRate(hero, wand, id) * worth, report);
  }
  return left;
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
  countKill(state, hunt, report);
  dropKey(state, hunt, report, worth);
  const golden = nextRandom(state) < GOLDEN_RATE * worth;
  earnGold(state, baseGold * worth * (golden ? GOLDEN_GOLD : 1), report);
  dropMaterial(state, hunt, report, worth);
  if (!golden) return;
  report.golden++;
  for (let i = 0; i < GOLDEN_PIECES; i++) dropItem(state, hunt, report);
}

/** O boss paga XP, ouro, essência e um baú com uma peça rara ou melhor. */
function slayBoss(state: GameState, hunt: HuntDef, report: Report): void {
  countKill(state, hunt, report);
  const { xp, gold } = mob(powerOn(hunt, FLOORS)), pays = HUNT_TYPES[hunt.type], part = BOSS_WORTH * payOf(state);
  grantXp(state, xp * pays.xp * part, report);
  earnGold(state, gold * pays.gold * part, report);
  state.slain[hunt.id] = (state.slain[hunt.id] ?? 0) + 1;
  state.essence += bossEssence(hunt);
  report.slain++;
  report.essence += bossEssence(hunt);
  dropChest(state, hunt, hunt.id, "boss", report);
}

/** O chefe invocado paga essência e, quando vale por inteiro, baú e Coração Elemental. Sem XP e sem ouro: o ritmo não muda. */
function winSummon(state: GameState, { boss, difficulty }: { boss: BossId; difficulty: Difficulty }, report: Report): void {
  const { essence, hearts } = prizeOf(boss, difficulty);
  spendCall(state, boss, difficulty); // perder não custa nada: só a vitória gasta os abates
  state.essence += essence;
  report.essence += essence;
  report.slain++;
  // Antes do baú de varinhas, que anota a primeira vitória.
  if (paysInFull(state.firstWins, boss, difficulty)) {
    if (hearts) {
      state.materials.heart += hearts;
      report.materials.heart = (report.materials.heart ?? 0) + hearts;
    }
    gainChest(state, report, { from: `${boss}:${difficulty}`, ...rollItem(state, oddsOf(boss, difficulty), pieceRank(bestLevel(state), difficulty)) });
  }
  if (boss !== LORD) markBeaten(state, boss, difficulty);
  winWands(state, boss, difficulty, report);
}

/** A primeira vitória sobre um chefe, em cada dificuldade, dá um baú de varinhas: o jogador escolhe quais. */
function winWands(state: GameState, boss: BossId, difficulty: Difficulty, report: Report): void {
  const won = state.firstWins[difficulty] ?? [];
  if (won.includes(boss)) return;
  state.firstWins[difficulty] = [...won, boss];
  const size = DIFFICULTIES[difficulty].wand;
  state.wandChests[size]++;
  report.wandChests[size] = (report.wandChests[size] ?? 0) + 1;
}

/** Vencer os 7 numa dificuldade vale uma invocação do Lord nela, e a conta recomeça. */
function markBeaten(state: GameState, boss: BossId, difficulty: Difficulty): void {
  const done = state.beaten[difficulty] ?? [];
  if (!done.includes(boss)) done.push(boss);
  const all = done.length === ELEMENT_BOSSES.length;
  state.beaten[difficulty] = all ? [] : done;
  if (all) state.lordCalls[difficulty] = (state.lordCalls[difficulty] ?? 0) + 1;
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
  countKill(state, hunt, report);
  report.bosses++;
  state.record = Math.max(state.record, powerOn(hunt, state.hunt.floor));
  state.cleared[hunt.id] = Math.max(state.cleared[hunt.id] ?? 0, state.hunt.floor);
  dropKey(state, hunt, report, ROLES.captain.worth);
  earnGold(state, baseGold * ROLES.captain.worth, report);
  for (let i = 0; i < ROLES.captain.worth; i++) dropMaterial(state, hunt, report);
  if (nextRandom(state) < captainPieceChance(hunt, bonusOf(state, "gate")) * falloff(state)) dropChest(state, hunt, `${hunt.id}:captain`, "hunt", report);
}

function countKill(state: GameState, hunt: HuntDef, report: Report): void {
  // Cada masmorra tem um elemento só: o abate conta para o chefe dele.
  const [, element] = hunt.wings[0];
  if (countsForBosses(hunt, bestLevel(state))) state.souls[element] = cents((state.souls[element] ?? 0) + 1 + bonusOf(state, "temple"));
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
  for (const id of hunt.materials) roll(id, materialChance(hunt, bonusOf(state, "gate")));
  const [, element] = hunt.wings[wingAt(state.hunt.floor)];
  roll(extractOf(element), extractChance(bonusOf(state, "gate")));
}

function dropItem(state: GameState, hunt: HuntDef, report: Report): void {
  gainPiece(state, report, rollItem(state, dropOdds("hunt"), rankIn(hunt)));
}

function dropChest(state: GameState, hunt: HuntDef, from: ChestSource, source: DropSource, report: Report): void {
  gainChest(state, report, { from, ...rollItem(state, dropOdds(source), rankIn(hunt)) });
}

/** A peça do boss e a do chefe ficam no baú até o jogador abrir. */
function gainChest(state: GameState, report: Report, chest: BossChest): void {
  state.bossChests.push(chest);
  report.chests.push(chest.from);
  const tally = tallyOf(state);
  tally.chests = (tally.chests ?? 0) + 1;
}

function gainPiece(state: GameState, report: Report, { kind, tier }: { kind: Kind; tier: Tier }): void {
  state.bag[kind][tier]++;
  report.items[kind][tier]++;
  tallyOf(state).items[kind][tier]++;
}

export type DropSource = "hunt" | "boss";

/** Peso de cada raridade: igual em todas as masmorras, muda só entre o boss e o resto. */
export function dropOdds(source: DropSource): number[] {
  return [...(source === "boss" ? BOSS_DROPS : HUNT_DROPS)];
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
    chests: [...a.chests, ...b.chests],
    floorFrom: a.floorFrom,
    floorTo: b.floorTo,
    bosses: a.bosses + b.bosses,
    trainingSeconds: a.trainingSeconds + b.trainingSeconds,
    levels: addCounts(a.levels, b.levels),
    skills,
    items: addItems(a.items, b.items),
    materials: addCounts(a.materials, b.materials),
    elixirs: a.elixirs + b.elixirs,
    potions: a.potions + b.potions,
    wands: addCounts(a.wands, b.wands),
    wandChests: addCounts(a.wandChests, b.wandChests),
    work: addCounts(a.work, b.work),
    rested: a.rested || b.rested,
  };
}
