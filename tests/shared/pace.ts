import assert from "node:assert/strict";
import { availableParallelism } from "node:os";
import { Worker } from "node:worker_threads";
import type { ClassId } from "../../shared/catalog.js";

const SEEDS = 11;
/** Uma rodada de contas: quantas, por quantos dias, e o marco que encerra cada uma depois do dia `atLeast`. */
interface Round { seeds: number; days: number; until: string; atLeast: number }
/** O tesouro e o recorde são medidos no dia 25. */
const LAST_MEASURE = 25.1;
/** O primeiro raro e o primeiro lendário são quase só sorte: com 11 jogadores a mediana varia demais. Muitos jogos curtos dão a medida certa. */
const LUCKY = ["firstRare", "firstLegendary"];
const LUCK: Round = { seeds: 66, days: 3, until: "firstLegendary", atLeast: 0 };
/** O recorde do dia 25 cai quase meio a meio em duas forças (78,8 ou 84,6): a mediana vira cara ou coroa. Por isso ele é a média de 44 jogadores. */
const RECORD = "floor25";
const CROWD: Round = { seeds: 44, days: 25.2, until: "level50", atLeast: LAST_MEASURE };
/** Contas ao mesmo tempo em cada arquivo. Metade da máquina, porque os testes de ritmo correm juntos. */
const AT_ONCE = Math.max(1, Math.floor(availableParallelism() / 2) - 1);
const median = (values: number[]) => values.sort((a, b) => a - b)[values.length >> 1];
const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
type Run = Record<string, number | undefined>;

const play = (seed: number, { days, until, atLeast }: Round, solo?: ClassId, wands = false): Promise<Run> => new Promise((resolve, reject) => {
  const worker = new Worker(new URL("./pace-worker.ts", import.meta.url), { workerData: { seed, days, until, atLeast, solo, wands }, execArgv: ["--import", "tsx"] });
  worker.once("message", resolve);
  worker.once("error", reject);
});

/** Joga as contas da rodada, pulando as `skip` primeiras. */
async function playAll(round: Round, solo?: ClassId, wands = false, skip = 0): Promise<Run[]> {
  const seeds = Array.from({ length: round.seeds - skip }, (_, i) => (i + skip) * 7919 + 1);
  const runs: Run[] = [];
  const line = async (): Promise<void> => {
    for (let seed = seeds.shift(); seed !== undefined; seed = seeds.shift()) runs.push(await play(seed, round, solo, wands));
  };
  await Promise.all(Array.from({ length: AT_ONCE }, line));
  return runs;
}

/** Compara a mediana de vários jogadores simulados com os limites, em dias. O recorde do dia 25 é a média, em força. */
export async function checkPace(days: number, solo: ClassId | undefined, limits: Record<string, [number, number]>, wands = false): Promise<void> {
  const runs = await playAll({ seeds: SEEDS, days, until: "level100", atLeast: LAST_MEASURE }, solo, wands);
  const short = LUCKY.some((key) => key in limits) ? await playAll(LUCK, solo, wands) : [];
  // As 11 contas longas já passaram pelo dia 25: só faltam as outras.
  const crowd = RECORD in limits ? [...runs, ...(await playAll(CROWD, solo, wands, SEEDS))] : [];
  const measure = (key: string): number =>
    key === RECORD ? average(crowd.map((r) => r[key] ?? 0)) : median((LUCKY.includes(key) ? short : runs).map((r) => r[key] ?? Infinity));
  const rows = Object.entries(limits).map(([key, [min, max]]) => ({ key, min, max, got: measure(key) }));
  if (process.env.PACE) console.log(solo ?? "trio", wands ? "com varinha" : "", rows.map(({ key, got }) => `${key} ${got.toFixed(2)}`).join(", "));
  assert.deepEqual(rows.filter((r) => r.got < r.min || r.got > r.max), []);
}

/** 25% para cima ou para baixo da meta do desenho. */
export const around = (goal: number): [number, number] => [goal * 0.75, goal * 1.25];
