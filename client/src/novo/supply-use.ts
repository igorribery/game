// Clicar em um material, elixir, chave ou varinha leva ao lugar que o usa: Forja, Fusão, Alquimia, Masmorras ou Treino.
import { CLASS_IDS, FIRST_CRAFT_RANK, ITEM_LEVELS, kindOf, slotAt, TIERS, type ClassId, type Kind, type Tier } from "../../../shared/catalog.js";
import { extractElement, materialsOf, type ForgeMaterial, type MaterialId } from "../../../shared/materials.js";
import type { GameView } from "../../../shared/view.js";
import { CRAFT_CAP, PIECE_RECIPES } from "../../../shared/work.js";
import type { PotionId } from "../../../shared/potions.js";
import { openAlchemy, openGrade, openPotion } from "./alchemy.js";
import { heroIn } from "./classes.js";
import { openForgeWith, openRecipe } from "./forge.js";
import { openGateBoss } from "./gate.js";
import { goTo } from "./nav.js";
import { placesOf } from "./pieces.js";
import type { HuntId } from "../../../shared/dungeons.js";

export interface PieceRef { kind: Kind; tier: Tier }

/** Os heróis do time vêm primeiro. */
const classesFor = (view: GameView): ClassId[] => [...view.team, ...CLASS_IDS.filter((cls) => !view.team.includes(cls))];

/** Uma peça do nível do material, ou do primeiro que a forja cria, cuja receita o leva: a raridade mais baixa que o usa. */
export function forgeFor(view: GameView, id: ForgeMaterial): PieceRef {
  const rank = Math.max(FIRST_CRAFT_RANK, Number(id.at(-1)));
  for (const cls of classesFor(view)) {
    for (const [tier, { amounts }] of PIECE_RECIPES.slice(0, CRAFT_CAP[rank] + 1).entries()) {
      const place = placesOf(cls).find((one) => materialsOf(cls, one, rank, amounts.length).includes(id));
      if (place) return { kind: kindOf(slotAt(cls, place)!, rank), tier: tier as Tier };
    }
  }
  throw new Error(`Nenhuma peça leva ${id}.`);
}

const FIRST_SCALE_TIER = TIERS.findIndex((tier) => tier.fuseScales > 0) as Tier;

/** A maior pilha que já pede escama. Sem nenhuma, a arma do primeiro herói na primeira raridade que pede. */
export function fusionFor(view: GameView): PieceRef {
  let best: (PieceRef & { owned: number }) | null = null;
  view.bag.forEach((tiers, kind) => tiers.forEach((owned, tier) => {
    // A última raridade não funde.
    if (tier >= FIRST_SCALE_TIER && tier < TIERS.length - 1 && owned > (best?.owned ?? 0)) best = { kind, tier: tier as Tier, owned };
  }));
  if (best) {
    const { kind, tier } = best as PieceRef;
    return { kind, tier };
  }
  const cls = view.team[0];
  const level = heroIn(view, cls)?.level ?? 1;
  return { kind: kindOf(slotAt(cls, "weapon")!, ITEM_LEVELS.findLastIndex((needed) => needed <= level)), tier: FIRST_SCALE_TIER };
}

function useMaterial(view: GameView, id: MaterialId): void {
  if (id === "slime" || id === "horn") return openAlchemy(view, id);
  if (id === "scale") {
    const { kind, tier } = fusionFor(view);
    return openForgeWith(kind, tier);
  }
  const element = extractElement(id);
  if (element) return openPotion(`attack_${element}_0`);
  const { kind, tier } = forgeFor(view, id as ForgeMaterial);
  openRecipe(kind, tier);
}

/** Verdadeiro quando o clique era de algo que se usa em outro lugar. */
export function useSupply(view: GameView, action: string, data: Readonly<Record<string, string | undefined>>): boolean {
  if (action === "use-material") useMaterial(view, data.id as MaterialId);
  else if (action === "use-elixir") openGrade(Number(data.grade));
  else if (action === "use-potion") openPotion(data.potion as PotionId);
  else if (action === "use-key") openGateBoss(data.keyOf as HuntId);
  else if (action === "use-wand") goTo("training");
  else return false;
  return true;
}
