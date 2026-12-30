// Peça escolhida na tela Heróis: ficha, equipar, forja, vender e desmontar.
import { CLASSES, PIECES, placeName, slotAt, TIERS, type ClassId, type Kind, type Place, type Tier } from "../../../shared/catalog.js";
import type { GameView } from "../../../shared/view.js";
import { meltEssence, ownedOf } from "../../../shared/items.js";
import type { Worn } from "../../../shared/state.js";
import { heroIn } from "./classes.js";
import { whole } from "./format.js";
import { equipButton, takeOffButton } from "./gear.js";
import { art } from "./icons.js";
import { pieceHead, pieceStats } from "./piece-info.js";
import { emptySlot } from "./slots.js";
import { stepper, emptyState } from "./ui.js";

export type Chosen = { kind: Kind; tier: Tier; plus?: number } | { cls: ClassId; place: Place };

/** Quantidade pedida, dentro do que há na pilha. */
export const clampCount = (count: number, owned: number): number => Math.max(1, Math.min(owned, Math.floor(count) || 1));
export const goldFor = (tier: Tier, amount: number): string => `${whole(TIERS[tier].sell * amount)} de ouro`;
export const meltYield = (view: GameView, tier: Tier, amount: number): string => `${whole(meltEssence(view, tier, amount))} de essência`;
export const sellLabel = (tier: Tier, amount: number): string => `Vender por ${goldFor(tier, amount)}`;
export const meltLabel = (view: GameView, tier: Tier, amount: number): string => `Desmontar por ${meltYield(view, tier, amount)}`;

function storedPiece(view: GameView, { kind, tier, plus = 0 }: Worn, count: number): string {
  const { cls } = PIECES[kind];
  const owned = ownedOf(view, { kind, tier, plus });
  const amount = clampCount(count, owned);
  return `${pieceHead(kind, tier, `<br><span class="tag">Só ${CLASSES[cls].name}</span> <span class="tag">Guardadas: ${whole(owned)}</span>`, plus)}
    ${pieceStats({ kind, tier, plus }, heroIn(view, cls))}${equipButton(view, { kind, tier, plus }, "wide")}
    ${TIERS[tier].fuse && !plus ? `<button class="btn wide" data-key="forge" data-do="forge">${art("forge", true)}Levar à forja</button>` : ""}
    <div class="row"><label for="count">Quantidade</label>${stepper("count", "count", amount, owned)}
      <button class="btn sm" data-key="all" data-do="all">Todas</button></div>
    <button class="btn wide" data-key="sell" data-do="sell">${art("gold", true)}<span id="sell">${sellLabel(tier, amount)}</span></button>
    <button class="btn wide" data-key="melt" data-do="melt">${art("essence", true)}<span id="melt">${meltLabel(view, tier, amount)}</span></button>`;
}

function wornPiece(view: GameView, cls: ClassId, place: Place): string {
  const worn = heroIn(view, cls)!.gear[slotAt(cls, place)!];
  const owner = CLASSES[cls].name;
  if (worn) return `${pieceHead(worn.kind, worn.tier, `<br><span class="tag">Em uso: ${owner}</span>`, worn.plus)}${pieceStats(worn)}
    <button class="btn go wide" data-key="to-refine" data-main data-do="to-refine" data-cls="${cls}" data-place="${place}">${art("forge", true)}Refinar</button>${takeOffButton(cls, place, "wide")}`;
  return `<div class="piece-head">${emptySlot(cls, place)}<div><b>${placeName(cls, place)} de ${owner}</b><br><span class="tag">Vazio</span></div></div>
    <button class="btn wide" data-key="see" data-main data-do="see" data-cls="${cls}" data-place="${place}">Ver peças</button>`;
}

/** Nada é escolhido sozinho: um clique repetido em "Vender" não pode cair em outra peça. */
export function chosenPiece(view: GameView, chosen: Chosen | null, count: number): string {
  if (!chosen) return emptyState("Clique em uma peça");
  return "kind" in chosen ? storedPiece(view, chosen, count) : wornPiece(view, chosen.cls, chosen.place);
}
