// Peça escolhida na tela Heróis: ficha, equipar, forja, vender e desmontar.
import { CLASSES, EMPTY_POWER, PIECES, placeName, slotAt, TIERS, type ClassId, type Kind, type Place, type Tier } from "../../../shared/catalog.js";
import type { GameView } from "../../../shared/view.js";
import { MATERIALS, type MaterialId } from "../../../shared/materials.js";
import { salvage } from "../../../shared/work.js";
import { heroIn } from "./classes.js";
import { factor, whole } from "./format.js";
import { equipButton, takeOffButton } from "./gear.js";
import { art } from "./icons.js";
import { pieceHead, pieceStats } from "./piece-info.js";
import { emptySlot } from "./slots.js";

export type Chosen = { kind: Kind; tier: Tier } | { cls: ClassId; place: Place };

/** Quantidade pedida, dentro do que há na pilha. */
export const clampCount = (count: number, owned: number): number => Math.max(1, Math.min(owned, Math.floor(count) || 1));
export const goldFor = (tier: Tier, amount: number): string => `${whole(TIERS[tier].sell * amount)} de ouro`;
/** Ex.: "24 de essência, 8 de couro curtido". */
export const meltYield = (kind: Kind, tier: Tier, amount: number): string =>
  [`${whole(TIERS[tier].melt * amount)} de essência`, ...Object.entries(salvage(kind, tier, amount)).filter(([, back]) => back).map(([id, back]) => `${whole(back)} de ${MATERIALS[id as MaterialId].name.toLowerCase()}`)].join(", ");
export const sellLabel = (tier: Tier, amount: number): string => `Vender por ${goldFor(tier, amount)}`;
export const meltLabel = (kind: Kind, tier: Tier, amount: number): string => `Desmontar: ${meltYield(kind, tier, amount)}`;

function storedPiece(view: GameView, kind: Kind, tier: Tier, count: number): string {
  const { cls } = PIECES[kind];
  const owned = view.bag[kind][tier];
  const amount = clampCount(count, owned);
  return `${pieceHead(kind, tier, `<br><small class="mut">Só ${CLASSES[cls].name} usa. Você tem ${whole(owned)}.</small>`)}
    ${pieceStats(kind, tier, heroIn(view, cls))}${equipButton(view, kind, tier, "wide")}
    ${TIERS[tier].fuse ? `<button class="btn wide" data-key="forge" data-do="forge">${art("forge", true)}Levar à forja</button>` : ""}
    <div class="row"><label for="count">Quantidade</label><input id="count" class="count" data-key="count" type="number" inputmode="numeric" min="1" max="${owned}" value="${amount}">
      <button class="btn sm" data-key="all" data-do="all">Todas</button></div>
    <button class="btn wide" data-key="sell" data-do="sell">${art("gold", true)}<span id="sell">${sellLabel(tier, amount)}</span></button>
    <button class="btn wide" data-key="melt" data-do="melt">${art("essence", true)}<span id="melt">${meltLabel(kind, tier, amount)}</span></button>`;
}

function wornPiece(view: GameView, cls: ClassId, place: Place): string {
  const worn = heroIn(view, cls)!.gear[slotAt(cls, place)!];
  const owner = CLASSES[cls].name;
  if (worn) return `${pieceHead(worn.kind, worn.tier, `<br><small class="mut">${owner} está usando</small>`)}${pieceStats(worn.kind, worn.tier)}${takeOffButton(cls, place, "wide")}`;
  return `<div class="piece-head">${emptySlot(cls, place)}<div><b>${placeName(cls, place)} de ${owner}</b><br>Vazio</div></div><p>Conta como ×${factor(EMPTY_POWER)} e não dá atributos.</p>
    <button class="btn wide" data-key="see" data-main data-do="see" data-cls="${cls}" data-place="${place}">Ver peças</button>`;
}

/** Nada é escolhido sozinho: um clique repetido em "Vender" não pode cair em outra peça. */
export function chosenPiece(view: GameView, chosen: Chosen | null, count: number): string {
  if (!chosen) return '<p class="mut">Escolha uma peça para equipar, vender ou desmontar.</p>';
  return "kind" in chosen ? storedPiece(view, chosen.kind, chosen.tier, count) : wornPiece(view, chosen.cls, chosen.place);
}
