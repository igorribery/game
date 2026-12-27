// Espaços de peça: a moldura da cor da raridade, o desenho, o nível e a quantidade.
import { ITEM_LEVELS, kindOf, PIECES, placeName, placeOf, rankOf, slotAt, slotOf, slotsOf, TIERS, type ClassId, type Kind, type Place, type Tier } from "../../../shared/catalog.js";
import type { Hero, Worn } from "../../../shared/state.js";
import { whole } from "./format.js";
import { placeIn } from "./pieces.js";

/** Onde está o desenho da peça: uma folha por classe, com os sete níveis de cada espaço em linhas seguidas e uma coluna por raridade. */
export function itemArt(kind: Kind): { file: string; row: number; rows: number } {
  const { cls } = PIECES[kind];
  const slots = slotsOf(cls); // os espaços de uma classe não são vizinhos em SLOTS
  return { file: `pecas/${cls}.png`, row: slots.indexOf(slotOf(kind)) * ITEM_LEVELS.length + rankOf(kind), rows: slots.length * ITEM_LEVELS.length };
}
export function itemIcon(kind: Kind, tier: Tier): string {
  const { file, row, rows } = itemArt(kind);
  return `<span class="ic" style="background-image:url(/assets/novo/${file});background-size:${TIERS.length * 100}% ${rows * 100}%;background-position:${(tier / (TIERS.length - 1)) * 100}% ${(row / (rows - 1)) * 100}%"></span>`;
}

export const itemName = (kind: Kind, tier: Tier): string => `${PIECES[kind].name} (${TIERS[tier].name})`;
const placeNameOf = (kind: Kind): string => placeName(PIECES[kind].cls, placeIn(kind));
/** Ex.: "Capacete: Elmo Aberto, Incomum, nível 1". */
export const slotLabel = (kind: Kind, tier: Tier, owned?: number): string =>
  `${placeNameOf(kind)}: ${PIECES[kind].name}, ${TIERS[tier].name}, nível ${PIECES[kind].level}${owned === undefined ? "" : `, ${whole(owned)} ${owned === 1 ? "guardada" : "guardadas"}`}`;

const inside = (kind: Kind, tier: Tier, count?: number): string =>
  `${itemIcon(kind, tier)}<b class="l">${PIECES[kind].level}</b>${count === undefined ? "" : `<b class="n">${whole(count)}</b>`}`;

/** Peça que só aparece, sem clique. */
export const stillSlot = (kind: Kind, tier: Tier, count?: number): string =>
  `<span class="slot" role="img" aria-label="${slotLabel(kind, tier, count)}" title="${itemName(kind, tier)}" style="--c:${TIERS[tier].color}">${inside(kind, tier, count)}</span>`;

/** Peça guardada que pode ser escolhida. Sem nenhuma, fica apagada. */
export const stackKey = (action: string, kind: Kind, tier: Tier): string => `${action}-${kind}-${tier}`;
export const stackSlot = (kind: Kind, tier: Tier, owned: number, pressed: boolean, action: string): string =>
  `<button class="slot${owned ? "" : " none"}" style="--c:${TIERS[tier].color}" aria-label="${slotLabel(kind, tier, owned)}" title="${itemName(kind, tier)}" aria-pressed="${pressed}"
    data-key="${stackKey(action, kind, tier)}" data-do="${action}" data-kind="${kind}" data-tier="${tier}">${inside(kind, tier, owned)}</button>`;

/** Lugar vazio que só aparece, com o desenho da peça comum quase apagado. */
export const emptySlot = (cls: ClassId, place: Place): string => `<span class="slot bare">${itemIcon(kindOf(slotAt(cls, place)!, 0), 0)}</span>`;

/** A arma de duas mãos ocupa este lugar: não há o que escolher, então não é um botão. */
const twoHands = (cls: ClassId, words: boolean): string =>
  `<div class="slot two" title="A arma usa as duas mãos">${itemIcon(kindOf(slotAt(cls, "weapon")!, 0), 0)}${words ? "<span>2 mãos</span>" : ""}</div>`;

/** Um lugar do corpo do herói: a peça vestida, vazio ou ocupado pela arma de duas mãos. `words`: escreve "2 mãos" dentro dele. */
export function wornSlot({ cls, gear }: Hero, place: Place, pressed: boolean, words = false): string {
  const slot = slotAt(cls, place);
  if (slot === null) return twoHands(cls, words);
  const worn: Worn | undefined = gear[slot];
  const label = worn ? slotLabel(worn.kind, worn.tier) : `${placeName(cls, placeOf(slot))}: vazio`;
  return `<button class="slot${worn ? "" : " bare"}" ${worn ? `style="--c:${TIERS[worn.tier].color}"` : ""} aria-label="${label}" title="${worn ? itemName(worn.kind, worn.tier) : label}" aria-pressed="${pressed}"
    data-key="worn-${cls}-${place}" data-do="worn" data-cls="${cls}" data-place="${place}">${worn ? inside(worn.kind, worn.tier) : itemIcon(kindOf(slot, 0), 0)}</button>`;
}
