// Joga uma conta simulada fora da linha principal, para as contas correrem ao mesmo tempo.
import { parentPort, workerData } from "node:worker_threads";
import { runBot } from "./player-bot.js";

const { seed, days, solo, wands, until, atLeast } = workerData;
/** Horas de masmorra que o jogo leva para ganhar o ouro guardado, nos dias 3, 7 e 25. */
const hoards: Record<string, number> = {};
let floor25 = 0;
let earned = 0, last = 0, hours = 0, dayBefore = 0;
const reached = runBot({ seed, days, solo, wands, enough: (got, day) => got[until] !== undefined && day > atLeast, watch({ gold, record }, day) {
  if (day <= 25) floor25 = record;
  earned += Math.max(0, gold - last);
  last = gold;
  hours++;
  for (const mark of [3, 7, 25]) {
    if (day < mark - 1) dayBefore = earned, hours = 0;
    else if (day < mark) break;
    else { hoards[`hoard${mark}`] ??= gold / ((earned - dayBefore) / (hours / 2)); continue; }
    break;
  }
} });
parentPort!.postMessage({ ...reached, ...hoards, floor25 });
