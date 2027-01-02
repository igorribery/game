// O que as duas fusões mostram igual: chance, garantia, custo, essência e botões.
import { ITEM_LEVELS, rankOf, TIERS, type Kind, type Tier } from "../../../shared/catalog.js";
import { boostCost, boostPoints, fuseChance, fuseCost, maxBoost, piecesToFuse } from "../../../shared/items.js";
import type { GameView } from "../../../shared/view.js";
import { decimal, whole } from "./format.js";
import { guarantee } from "./guarantee.js";
import { art } from "./icons.js";
import { button, materialIcon, toggle } from "./ui.js";
import { costTile, goldTile } from "./workshop.js";

function missingPrice(view: GameView, kind: Kind, tier: Tier, boost: number): string {
  if (view.gold < fuseCost(kind, tier)) return "Falta ouro.";
  if (view.materials.scale < TIERS[tier].fuseScales) return "Falta escama.";
  return view.essence < boostCost(tier, boost) ? "Falta essência para este reforço." : "";
}

const boostRow = (tier: Tier, boost: number): string => Array.from({ length: maxBoost(tier) + 1 }, (_, i) =>
  toggle(i === boost, i ? `+${decimal(boostPoints(tier, i))}% ${art("essence", true)}${whole(boostCost(tier, i))}` : "sem", `boost-${i}`, "boost", `data-boost="${i}"`)).join("");

interface FusionSheet {
  kind: Kind;
  tier: Tier;
  boost: number;
  /** As peças que entram e a que sai. */
  pieces: string;
  /** As peças que entram já estão completas, e as guardadas dão para repetir. */
  ready: boolean;
  enough: boolean;
  /** O que falta de peças. Vazio: o botão apagado já diz. */
  short?: string;
}

export function fusionSheet(view: GameView, { kind, tier, boost, pieces, ready, enough, short = "" }: FusionSheet): string {
  const { fuseScales } = TIERS[tier];
  const unpaid = missingPrice(view, kind, tier, boost);
  const chance = fuseChance(view, kind, tier, boost), next = (tier + 1) as Tier;
  return `<div class="tile">${pieces}
    <div class="odds"><div class="odds-box"><span class="chance">${decimal(chance)}%</span><b style="color:${TIERS[next].color}">${TIERS[next].name.toUpperCase()}</b></div>
      ${guarantee(view.pity[rankOf(kind)][tier], chance, next, ITEM_LEVELS[rankOf(kind)])}</div></div>
    <p class="alert" title="Fundir é na hora e não treina a forja. “Fusão de tudo” repete a tentativa, com a mesma essência, enquanto der."><i aria-hidden="true">!</i>Se falhar, você perde as ${piecesToFuse(kind)} peças.</p>
    <div class="tile"><h3>Custo</h3><ul class="cost">${goldTile(view.gold, fuseCost(kind, tier))}${fuseScales ? costTile(materialIcon("scale"), "Escamas", view.materials.scale, fuseScales, 'data-material="scale"') : ""}</ul></div>
    <div class="tile"><h3>Essência</h3><div class="rail" role="group" aria-label="Reforço com essência">${boostRow(tier, boost)}</div></div>
    <div class="tile"><div class="row">${button(`${art("forge", true)}Fusão`, "fuse", "fuse", { kind: "main", size: "big", off: !ready || !!unpaid })}
      ${button("Fusão de tudo que der", "fuseall", "fuseall", { off: !enough || !!unpaid })}<span class="missing">${enough ? unpaid : short}</span></div></div>`;
}
