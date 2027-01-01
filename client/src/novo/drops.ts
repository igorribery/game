// O baú da ficha das Masmorras: as peças prontas que caem ali, com a chance de cada uma e de cada raridade.
import { dropFalloff, dropOdds, GOLDEN_PIECES, type DropSource } from "../../../shared/advance.js";
import { CLASSES, kindOf, PIECES, slotsOf, TIERS, type Tier } from "../../../shared/catalog.js";
import { HUNT_TYPES, rankIn, type HuntDef } from "../../../shared/dungeons.js";
import { openFloor } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { pieceChance, type Kind } from "./creatures.js";
import { byId, paint } from "./dom.js";
import { odds } from "./format.js";
import { itemIcon } from "./slots.js";
import { openDialog } from "./ui.js";

const SHOWN_TIER: Tier = 0;

/** Raridades que a peça pronta pode ter, com a parte de cada uma. */
function rarities(hunt: HuntDef, source: DropSource): string {
  const weights = dropOdds(hunt, source);
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  return `<ul class="rarities">${TIERS.map((tier, i) => (weights[i] ? `<li><span class="tier" style="--c:${tier.color}">${tier.name}</span><b>${odds(weights[i] / total)}</b></li>` : "")).join("")}</ul>`;
}

/** A peça é sorteada entre todos os espaços dos heróis da conta, com a mesma chance. */
export function dropsBody(hunt: HuntDef, floor: number, view: GameView, kind: Kind | "boss"): string {
  const rank = rankIn(hunt);
  const chance = kind === "boss" ? "" : odds(pieceChance(hunt, kind, dropFalloff(hunt, floor, openFloor(view, hunt.id)), view));
  const source = kind === "boss" ? "O boss solta 1 baú a cada vitória, com 1 peça."
    : kind === "golden" ? `O dourado solta ${GOLDEN_PIECES} peças, sempre.`
    : kind === "captain" ? `Chance do chefe soltar 1 baú, com 1 peça: <b>${chance}</b>.`
    : `Só se o monstro vier dourado (<b>${chance}</b>): aí caem ${GOLDEN_PIECES} peças.`;
  const share = odds(1 / view.heroes.reduce((sum, { cls }) => sum + slotsOf(cls).length, 0));
  const heroes = view.heroes.map(({ cls }) => `<h3>${CLASSES[cls].name}</h3><ul class="drop-list">${slotsOf(cls).map((slot) => {
    const piece = kindOf(slot, rank);
    return `<li data-item="${piece}:${SHOWN_TIER}">${itemIcon(piece, SHOWN_TIER)}<span>${PIECES[piece].name}</span><small>${share}</small></li>`;
  }).join("")}</ul>`);
  return `<p>${source}</p><h3>Raridade</h3>${rarities(hunt, kind === "boss" ? "boss" : "hunt")}${heroes.join("")}`;
}

export function showDrops(hunt: HuntDef, floor: number, view: GameView, kind: Kind | "boss"): void {
  byId("drops-title").textContent = `Peças: ${hunt.name}`;
  paint(byId("drops-body"), dropsBody(hunt, floor, view, kind));
  openDialog(byId<HTMLDialogElement>("drops"));
}
