// Espaços de peça: a moldura da cor da raridade, o desenho, o nível e a quantidade.
import { ITEM_LEVELS, kindOf, PIECES, placeName, placeOf, rankOf, slotAt, slotOf, slotsOf, TIERS, type ClassId, type Kind, type Place, type Tier } from "../../../shared/catalog.js";
import type { Hero, Worn } from "../../../shared/state.js";
import { whole } from "./format.js";
import { placeIn } from "./pieces.js";

/** Onde está o desenho da peça: uma folha por classe, com os níveis de cada espaço em linhas seguidas e uma coluna por raridade. */
export function itemArt(kind: Kind): { file: string; row: number; rows: number } {
  const { cls } = PIECES[kind];
  const slots = slotsOf(cls); // os espaços de uma classe não são vizinhos em SLOTS
  return { file: `pecas/${cls}.webp`, row: slots.indexOf(slotOf(kind)) * ITEM_LEVELS.length + rankOf(kind), rows: slots.length * ITEM_LEVELS.length };
}
export function itemIcon(kind: Kind, tier: Tier): string {
  const { file, row, rows } = itemArt(kind);
  return `<span class="ic" style="background-image:url(/assets/novo/${file});background-size:${TIERS.length * 100}% ${rows * 100}%;background-position:${(tier / (TIERS.length - 1)) * 100}% ${(row / (rows - 1)) * 100}%"></span>`;
}

/** Ex.: " +3". Vazio em quem não foi refinada. */
export const plusText = (plus = 0): string => (plus ? ` +${plus}` : "");
export const itemName = (kind: Kind, tier: Tier, plus = 0): string => `${PIECES[kind].name}${plusText(plus)} (${TIERS[tier].name})`;
/** Valor de `data-item`, que abre a janelinha da peça. */
const itemData = (kind: Kind, tier: Tier, plus = 0): string => `${kind}:${tier}${plus ? `:${plus}` : ""}`;
const placeNameOf = (kind: Kind): string => placeName(PIECES[kind].cls, placeIn(kind));
/** Ex.: "Capacete: Elmo Aberto, Incomum, nível 1". */
export const slotLabel = (kind: Kind, tier: Tier, owned?: number, plus = 0): string =>
  `${placeNameOf(kind)}: ${PIECES[kind].name}${plusText(plus)}, ${TIERS[tier].name}, nível ${PIECES[kind].level}${owned === undefined ? "" : `, ${whole(owned)} ${owned === 1 ? "guardada" : "guardadas"}`}`;

const inside = (kind: Kind, tier: Tier, count?: number, plus = 0): string =>
  `${itemIcon(kind, tier)}<b class="l">${PIECES[kind].level}</b>${plus ? `<b class="p">+${plus}</b>` : ""}${count === undefined || (plus && count === 1) ? "" : `<b class="n">${whole(count)}</b>`}`;

/** Peça que só aparece, sem clique. */
export const stillSlot = (kind: Kind, tier: Tier, count?: number, plus = 0): string =>
  `<span class="slot" role="img" aria-label="${slotLabel(kind, tier, count, plus)}" data-item="${itemData(kind, tier, plus)}" style="--c:${TIERS[tier].color}">${inside(kind, tier, count, plus)}</span>`;

/** Peça guardada que pode ser escolhida. Sem nenhuma, fica apagada. */
export const stackKey = (action: string, kind: Kind, tier: Tier, plus = 0): string => `${action}-${kind}-${tier}${plus ? `-${plus}` : ""}`;
export const stackSlot = (kind: Kind, tier: Tier, owned: number, pressed: boolean, action: string, plus = 0, drags = false): string =>
  `<button class="slot${owned ? "" : " none"}"${drags ? ' draggable="true"' : ""} style="--c:${TIERS[tier].color}" aria-label="${slotLabel(kind, tier, owned, plus)}" data-item="${itemData(kind, tier, plus)}" aria-pressed="${pressed}"
    data-key="${stackKey(action, kind, tier, plus)}" data-do="${action}" data-kind="${kind}" data-tier="${tier}"${plus ? ` data-plus="${plus}"` : ""}>${inside(kind, tier, owned, plus)}</button>`;

/** Lugar vazio que só aparece, com o desenho da peça comum quase apagado. */
export const emptySlot = (cls: ClassId, place: Place): string => `<span class="slot bare">${itemIcon(kindOf(slotAt(cls, place)!, 0), 0)}</span>`;

/** A arma de duas mãos ocupa este lugar: não há o que escolher, então não é um botão. */
const twoHands = (cls: ClassId): string =>
  `<div class="slot two" title="A arma usa as duas mãos">${itemIcon(kindOf(slotAt(cls, "weapon")!, 0), 0)}</div>`;

/** Um lugar do corpo do herói: a peça vestida, vazio ou ocupado pela arma de duas mãos. */
export function wornSlot({ cls, gear }: Hero, place: Place, pressed: boolean, drags = false): string {
  const slot = slotAt(cls, place);
  if (slot === null) return twoHands(cls);
  const worn: Worn | undefined = gear[slot];
  const label = worn ? slotLabel(worn.kind, worn.tier, undefined, worn.plus) : `${placeName(cls, placeOf(slot))}: vazio`;
  return `<button class="slot${worn ? "" : " bare"}"${drags && worn ? ' draggable="true"' : ""} ${worn ? `style="--c:${TIERS[worn.tier].color}"` : ""} aria-label="${label}" ${worn ? `data-item="${itemData(worn.kind, worn.tier, worn.plus)}"` : `title="${label}"`} aria-pressed="${pressed}"
    data-key="worn-${cls}-${place}" data-do="worn" data-cls="${cls}" data-place="${place}">${worn ? inside(worn.kind, worn.tier, undefined, worn.plus) : itemIcon(kindOf(slot, 0), 0)}</button>`;
}
