// Peça escolhida na tela Heróis: ficha, equipar, forja, vender e desmontar.
import { CLASSES, PIECES, placeName, slotAt, TIERS, type ClassId, type Kind, type Place, type Tier } from "../../../shared/catalog.js";
import type { GameView } from "../../../shared/view.js";
import { canMelt, meltEssence, ownedOf } from "../../../shared/items.js";
import { piecePrice } from "../../../shared/prices.js";
import { MAX_PLUS } from "../../../shared/refine.js";
import type { Worn } from "../../../shared/state.js";
import { heroIn } from "./classes.js";
import { whole } from "./format.js";
import { equipButton, takeOffButton } from "./gear.js";
import { art } from "./icons.js";
import { pieceHead, pieceStats } from "./piece-info.js";
import { emptySlot } from "./slots.js";
import { stepper, emptyState, button } from "./ui.js";

export type Chosen = { kind: Kind; tier: Tier; plus?: number } | { cls: ClassId; place: Place };

/** Quantidade pedida, dentro do que há na pilha. */
export const clampCount = (count: number, owned: number): number => Math.max(1, Math.min(owned, Math.floor(count) || 1));
export const goldFor = (kind: Kind, tier: Tier, amount: number): string => `${whole(piecePrice(kind, tier) * amount)} de ouro`;
export const meltYield = (view: GameView, tier: Tier, amount: number): string => `${whole(meltEssence(view, tier, amount))} de essência`;
export const sellLabel = (kind: Kind, tier: Tier, amount: number): string => `Vender por ${goldFor(kind, tier, amount)}`;
export const meltLabel = (view: GameView, tier: Tier, amount: number): string => `Desmontar por ${meltYield(view, tier, amount)}`;

function storedPiece(view: GameView, { kind, tier, plus = 0 }: Worn, count: number): string {
  const { cls } = PIECES[kind];
  const owned = ownedOf(view, { kind, tier, plus });
  const amount = clampCount(count, owned);
  return `${pieceHead(kind, tier, `<br><span class="tag">Só ${CLASSES[cls].name}</span> <span class="tag">Guardadas: ${whole(owned)}</span>`, plus)}
    ${pieceStats({ kind, tier, plus }, heroIn(view, cls))}${equipButton(view, { kind, tier, plus }, true)}
    ${plus < MAX_PLUS ? button(`${art("forge", true)}Refinar`, "refine", "refine", { wide: true }) : ""}
    ${TIERS[tier].fuse && !plus ? button(`${art("forge", true)}Fundir`, "forge", "forge", { wide: true }) : ""}
    <div class="row"><label for="count">Quantidade</label>${stepper("count", "count", amount, owned)}
      ${button("Todas", "all", "all")}</div>
    ${button(`${art("gold", true)}<span id="sell">${sellLabel(kind, tier, amount)}</span>`, "sell", "sell", { wide: true })}
    ${canMelt(tier) ? button(`${art("essence", true)}<span id="melt">${meltLabel(view, tier, amount)}</span>`, "melt", "melt", { wide: true }) : ""}`;
}

function wornPiece(view: GameView, cls: ClassId, place: Place): string {
  const worn = heroIn(view, cls)!.gear[slotAt(cls, place)!];
  const owner = CLASSES[cls].name;
  if (worn) return `${pieceHead(worn.kind, worn.tier, `<br><span class="tag">Em uso: ${owner}</span>`, worn.plus)}${pieceStats(worn)}
    ${button(`${art("forge", true)}Refinar`, "to-refine", "to-refine", { kind: "main", wide: true, attrs: `data-main data-cls="${cls}" data-place="${place}"` })}${takeOffButton(cls, place, true)}`;
  return `<div class="piece-head">${emptySlot(cls, place)}<div><b>${placeName(cls, place)} de ${owner}</b><br><span class="tag">Vazio</span></div></div>
    ${button("Ver peças", "see", "see", { wide: true, attrs: `data-main data-cls="${cls}" data-place="${place}"` })}`;
}

/** Nada é escolhido sozinho: um clique repetido em "Vender" não pode cair em outra peça. */
export function chosenPiece(view: GameView, chosen: Chosen | null, count: number): string {
  if (!chosen) return emptyState("Clique em uma peça");
  return "kind" in chosen ? storedPiece(view, chosen, count) : wornPiece(view, chosen.cls, chosen.place);
}
