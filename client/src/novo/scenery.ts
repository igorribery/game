// O que flutua no ar de cada masmorra: poeira, brasas, neve e vaga-lumes.
import type { HuntId } from "../../../shared/dungeons.js";

type Air = readonly [color: string, speed: number];

const AIR: Readonly<Record<HuntId, Air>> = {
  rotworms: ["#e8c07a", -3],
  bugs: ["#8dffb0", -5],
  rats: ["#ffcf8a", 5],
  crypt: ["#c8b8ff", 3],
  sewer: ["#b8f08a", -4],
  emberNest: ["#ff9a4a", -14],
  glacier: ["#ffffff", 9],
  ossuary: ["#ece4c4", 4],
  mine: ["#ffdc84", -2],
  swamp: ["#c8ff8a", -4],
  trolls: ["#a8c4ff", 4],
  chapel: ["#ffeeb8", 3],
  quarry: ["#f0dcaa", 6],
  orcs: ["#ff9a4a", -14],
  frozenPass: ["#ffffff", 12],
  catacombs: ["#ccb0e0", 4],
  minotaurs: ["#c8d8f5", 4],
  lostForge: ["#ff8a3c", -18],
  arena: ["#fce8b4", 6],
  stormTower: ["#ffe45c", 16],
  sunkenHoard: ["#d8fff4", -14],
  ravine: ["#ffb050", -20],
  dragons: ["#ff7a2b", -20],
  shrine: ["#ffb0c8", -4],
  deadKingVault: ["#ffe27a", 4],
  abyss: ["#e08aff", -16],
  eternalPeak: ["#ffffff", 14],
  brokenThrone: ["#ffb08a", -5],
  buriedCity: ["#e8c890", 5],
  livingCrater: ["#ff7a2b", -22],
  hydraTemple: ["#b0ffc8", -5],
  glassCathedral: ["#e8d8ff", 3],
  titanVault: ["#ffd070", -3],
  stormSea: ["#bfe4ff", 18],
  frozenRoot: ["#ffffff", 11],
  sunPalace: ["#ffe9a0", -4],
};

/** Cor e velocidade vertical. */
export const airOf = (hunt: HuntId): Air => AIR[hunt];
