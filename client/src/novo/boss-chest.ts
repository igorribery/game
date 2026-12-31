// A janelinha do baú de um chefe: a chance de cada raridade nas peças e o que mais cai.
import { DIFFICULTIES, FIRST_WANDS, oddsOf, pieceRank, prizeOf, type BossId, type Difficulty } from "../../../shared/bosses.js";
import { ITEM_LEVELS, TIERS } from "../../../shared/catalog.js";
import { MONSTERS } from "../../../shared/dungeons.js";
import { MATERIALS } from "../../../shared/materials.js";
import { bestLevel } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { WAND_SIZES } from "../../../shared/wands.js";
import { odds, whole } from "./format.js";
import { art, wandIcon } from "./icons.js";
import { materialIcon } from "./ui.js";

const row = (label: string, value: string): string => `<li>${label}<b>${value}</b></li>`;

/** As varinhas da primeira vitória, enquanto não saíram. Nulo depois. */
export const firstWand = (firstWins: GameView["firstWins"], boss: BossId, difficulty: Difficulty): { icon: string; size: string } | null => {
  const size = DIFFICULTIES[difficulty].wand;
  // As maestrias são sorteadas na vitória: o cajado aqui só mostra o tamanho.
  return firstWins[difficulty]?.includes(boss) ? null : { icon: wandIcon("fire", size), size: WAND_SIZES[size].name };
};

/** A chance de cada raridade que pode vir. */
export function rarityRows(weights: readonly number[]): string {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  return TIERS.map((tier, i) => (weights[i] ? row(`<span class="tier" style="--c:${tier.color}">${tier.name}</span>`, odds(weights[i] / total)) : "")).join("");
}

export function bossChestCard(view: GameView, boss: BossId, difficulty: Difficulty): string {
  const { essence, hearts } = prizeOf(boss, difficulty);
  const wand = firstWand(view.firstWins, boss, difficulty);
  const rarities = rarityRows(oddsOf(boss, difficulty));
  return `<div class="piece-head">${art("chest")}<div><b>Baú: ${MONSTERS[boss]}</b><br><small>1 peça de nível ${ITEM_LEVELS[pieceRank(bestLevel(view), difficulty)]}</small></div></div>
    <ul class="chest-odds">${rarities}</ul>
    <ul class="chest-odds">${row(`${art("essence")}<span>Essência</span>`, whole(essence))}${hearts ? row(`${materialIcon("heart")}<span>${MATERIALS.heart.name}</span>`, whole(hearts)) : ""}${wand ? row(`${wand.icon}<span>${FIRST_WANDS} varinhas ${wand.size}</span>`, "1ª vitória") : ""}</ul>`;
}
