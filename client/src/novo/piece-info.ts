// O que uma peça dá: força, atributos e a diferença para a que está em uso.
import { masteryOf, PIECES, type Kind, type Tier } from "../../../shared/catalog.js";
import { wornAttack, wornHealth, type Hero, type Worn } from "../../../shared/state.js";
import { STAT_IDS, STATS, wornStats, type Points, type StatId, type Stats } from "../../../shared/stats.js";
import { decimal } from "./format.js";
import { plusText, stillSlot } from "./slots.js";
import { tierName } from "./ui.js";


/** Os valores fixos da peça, que somam ao herói. */
const FLAT: readonly { name: string; about: string; of(worn: Worn): number }[] = [
  { name: "Ataque", about: "Soma ao dano base dos golpes, das habilidades e da cura.", of: wornAttack },
  { name: "Vida", about: "Soma à vida do herói.", of: wornHealth },
  { name: "Maestria de ataque", about: "Soma às maestrias que atacam, além do que foi treinado. Não encarece o treino.", of: ({ kind, tier }) => masteryOf(kind, tier) },
];

/** Ganho em verde, perda em vermelho. */
function change(gain: number, show: (value: number) => string): string {
  if (Math.abs(gain) < 5e-4) return '<em class="same">igual</em>';
  return `<em class="${gain > 0 ? "up" : "down"}">${gain > 0 ? "▲" : "▼"} ${show(Math.abs(gain))}</em>`;
}

const statRow = (id: StatId, value: string, more: string): string =>
  `<li title="${STATS[id].about}"><span>${STATS[id].name}</span><b>${value} ${more}</b></li>`;
const listed = (stats: Stats | Points): StatId[] => STAT_IDS.filter((id) => stats[id]);

/** Os valores fixos da peça e os pontos que ela dá. Com um herói, compara com o que ele usa no espaço. */
export const pieceStats = (piece: Worn, rival?: Hero): string => compared(piece, rival !== undefined, rival?.gear[PIECES[piece.kind].slot]);

/** Como `pieceStats`, mas contra outra peça. Sem `versus`, só os valores. `show`: como escrever os números. */
export function compared(piece: Worn, versus: boolean, worn?: Worn, show = decimal): string {
  const stats = wornStats(piece);
  const now: Points = worn ? wornStats(worn) : {};
  const flat = FLAT.flatMap(({ name, about, of }) => {
    const value = of(piece), before = worn ? of(worn) : 0;
    return value || (versus && before) ? [`<li title="${about}"><span>${name}</span><b>+${show(value)} ${versus ? change(value - before, show) : ""}</b></li>`] : [];
  });
  return `<ul class="stats">${flat.join("")}
    ${listed(stats).map((id) => statRow(id, `+${show(stats[id]!)} <small>pts</small>`, versus ? change(stats[id]! - (now[id] ?? 0), show) : "")).join("")}</ul>`;
}

/** Nome, raridade por escrito e nível, ao lado do desenho. */
export const pieceHead = (kind: Kind, tier: Tier, more = "", plus = 0): string =>
  `<div class="piece-head">${stillSlot(kind, tier, undefined, plus)}<div><b>${PIECES[kind].name}${plusText(plus)}</b><br>${tierName(tier)} · nível ${PIECES[kind].level}${more}</div></div>`;
