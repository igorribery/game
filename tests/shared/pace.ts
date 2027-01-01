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
/** Contas ao mesmo tempo, somando todos os testes de ritmo. Sobram dois núcleos para o resto do computador. */
const AT_ONCE = Math.max(1, availableParallelism() - 2);
const median = (values: number[]) => values.sort((a, b) => a - b)[values.length >> 1];
const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
type Run = Record<string, number | undefined>;
const LOADER = new URL("../ts-loader.mjs", import.meta.url).href;

let playing = 0;
const waiting: (() => void)[] = [];
/** Espera a vez na fila, que é uma só para todos os testes de ritmo. */
async function inTurn<T>(work: () => Promise<T>): Promise<T> {
  if (playing < AT_ONCE) playing++;
  else await new Promise<void>((go) => waiting.push(go)); // quem termina passa a vez direto
  try {
    return await work();
  } finally {
    const next = waiting.shift();
    if (next) next();
    else playing--;
  }
}

const play = (seed: number, { days, until, atLeast }: Round, solo?: ClassId, wands = false): Promise<Run> => new Promise((resolve, reject) => {
  const worker = new Worker(new URL("./pace-worker.ts", import.meta.url), { workerData: { seed, days, until, atLeast, solo, wands }, execArgv: ["--import", LOADER] });
  worker.once("message", resolve);
  worker.once("error", reject);
});

/** Joga as contas da rodada, pulando as `skip` primeiras. */
function playAll(round: Round, solo?: ClassId, wands = false, skip = 0): Promise<Run[]> {
  const seeds = Array.from({ length: round.seeds - skip }, (_, i) => (i + skip) * 7919 + 1);
  return Promise.all(seeds.map((seed) => inTurn(() => play(seed, round, solo, wands))));
}

/** Compara a mediana de vários jogadores simulados com os limites, em dias, e devolve o que mediu. O recorde do dia 25 é a média, em força. */
export async function checkPace(days: number, solo: ClassId | undefined, limits: Record<string, [number, number]>, wands = false): Promise<Record<string, number>> {
  const [runs, short, rest] = await Promise.all([
    playAll({ seeds: SEEDS, days, until: "level100", atLeast: LAST_MEASURE }, solo, wands),
    LUCKY.some((key) => key in limits) ? playAll(LUCK, solo, wands) : [],
    // As 11 contas longas também passam pelo dia 25: só faltam as outras.
    RECORD in limits ? playAll(CROWD, solo, wands, SEEDS) : [],
  ]);
  const crowd = [...runs, ...rest];
  const measure = (key: string): number =>
    key === RECORD ? average(crowd.map((r) => r[key] ?? 0)) : median((LUCKY.includes(key) ? short : runs).map((r) => r[key] ?? Infinity));
  const rows = Object.entries(limits).map(([key, [min, max]]) => ({ key, min, max, got: measure(key) }));
  if (process.env.PACE) console.log(solo ?? "trio", wands ? "com varinha" : "", rows.map(({ key, got }) => `${key} ${got.toFixed(2)}`).join(", "));
  assert.deepEqual(rows.filter((r) => r.got < r.min || r.got > r.max), []);
  return Object.fromEntries(rows.map(({ key, got }) => [key, got]));
}

/** 25% para cima ou para baixo da meta do desenho. */
export const around = (goal: number): [number, number] => [goal * 0.75, goal * 1.25];
