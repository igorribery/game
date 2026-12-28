// O baú da ficha das Masmorras: as peças prontas que caem ali, com a chance de cada uma e de cada raridade.
import { dropFalloff, GOLDEN_PIECES } from "../../../shared/advance.js";
import { CLASSES, kindOf, PIECES, slotsOf, TIERS, type Tier } from "../../../shared/catalog.js";
import { HUNT_TYPES, rankIn, type HuntDef } from "../../../shared/dungeons.js";
import { openFloor } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { pieceChance, type Kind } from "./creatures.js";
import { byId, paint } from "./dom.js";
import { odds } from "./format.js";
import { itemIcon } from "./slots.js";
import { openDialog } from "./ui.js";

const SHOWN_TIER: Tier = 1;

/** Raridades que a peça pronta pode ter, com a parte de cada uma. */
function rarities(hunt: HuntDef): string {
  const open = TIERS.filter((tier, i) => i >= 1 && i <= HUNT_TYPES[hunt.type].maxTier && tier.drop > 0);
  const total = open.reduce((sum, tier) => sum + tier.drop, 0);
  return `<ul class="rarities">${open.map((tier) => `<li><span class="tier" style="--c:${tier.color}">${tier.name}</span><b>${odds(tier.drop / total)}</b></li>`).join("")}</ul>`;
}

/** A peça é sorteada entre todos os espaços dos heróis da conta, com a mesma chance. */
export function dropsBody(hunt: HuntDef, floor: number, view: GameView, kind: Kind): string {
  const rank = rankIn(hunt);
  const chance = odds(pieceChance(kind, dropFalloff(hunt, floor, openFloor(view, hunt.id))));
  const source = kind === "golden" ? `O dourado solta ${GOLDEN_PIECES} peças, sempre.`
    : kind === "captain" ? `Chance do capitão soltar uma: <b>${chance}</b>.`
    : `Só se o monstro vier dourado (<b>${chance}</b>): aí caem ${GOLDEN_PIECES} peças.`;
  const share = odds(1 / view.heroes.reduce((sum, { cls }) => sum + slotsOf(cls).length, 0));
  const heroes = view.heroes.map(({ cls }) => `<h3>${CLASSES[cls].name}</h3><ul class="drop-list">${slotsOf(cls).map((slot) => {
    const piece = kindOf(slot, rank);
    return `<li>${itemIcon(piece, SHOWN_TIER)}<span>${PIECES[piece].name}</span><small>${share}</small></li>`;
  }).join("")}</ul>`);
  return `<p>${source}</p><h3>Raridade</h3>${rarities(hunt)}${heroes.join("")}`;
}

export function showDrops(hunt: HuntDef, floor: number, view: GameView, kind: Kind): void {
  byId("drops-title").textContent = `Baú: ${hunt.name}`;
  paint(byId("drops-body"), dropsBody(hunt, floor, view, kind));
  openDialog(byId<HTMLDialogElement>("drops"));
}
