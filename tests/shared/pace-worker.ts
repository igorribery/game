// Joga uma conta simulada fora da linha principal, para as contas correrem ao mesmo tempo.
import { parentPort, workerData } from "node:worker_threads";
import { runBot } from "./player-bot.js";

const { seed, days, solo, wands, until, atLeast } = workerData;
/** Horas de masmorra que o jogo leva para ganhar o ouro guardado, nos dias 3 e 7 e na semana que acaba no dia 25. */
const hoards: Record<string, number> = {};
let floor25 = 0;
/** No dia 25 o jogador junta para uma Mítica, e a renda cai sempre que ele vai buscar material: um dia só dá de 0 a 40 horas. A média da semana é estável. */
const WEEK = { from: 19, to: 25 };
const week = { gold: 0, earned: 0 };
let earned = 0, last = 0, hours = 0, dayBefore = 0;
const reached = runBot({ seed, days, solo, wands, enough: (got, day) => got[until] !== undefined && day > atLeast, watch({ gold, record }, day) {
  if (day <= 25) floor25 = record;
  const gain = Math.max(0, gold - last);
  if (day >= WEEK.from && day < WEEK.to) week.gold += gold, week.earned += gain;
  earned += gain;
  last = gold;
  hours++;
  for (const mark of [3, 7]) {
    if (day < mark - 1) dayBefore = earned, hours = 0;
    else if (day < mark) break;
    else { hoards[`hoard${mark}`] ??= gold / ((earned - dayBefore) / (hours / 2)); continue; }
    break;
  }
} });
// Cada sessão é meia hora de masmorra.
if (week.earned) hoards.hoard25 = week.gold / (2 * week.earned);
parentPort!.postMessage({ ...reached, ...hoards, floor25 });
