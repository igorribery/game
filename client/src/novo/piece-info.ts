// O que uma peça dá: força, atributos e a diferença para a que está em uso.
import { attackSkills, CLASSES, masteryOf, PIECES, SKILLS, type Kind, type Tier } from "../../../shared/catalog.js";
import { wornAttack, wornHealth, type Hero, type Worn } from "../../../shared/state.js";
import { STAT_IDS, STATS, wornStats, type Points, type StatId, type Stats } from "../../../shared/stats.js";
import { decimal } from "./format.js";
import { plusText, stillSlot } from "./slots.js";
import { tierName } from "./ui.js";


/** A maestria que a peça fortalece, com o nome que o dono dela conhece. Em quem ataca com duas, as duas ganham. */
function masteryName(kind: Kind): string {
  const names = attackSkills(PIECES[kind].cls).map((id) => SKILLS[id].name);
  return `${names.length > 1 ? "Maestrias" : "Maestria"}: ${names.join(" e ")}`;
}

/** Só quem treina a maestria de cura cura com o ataque das peças. */
const attackAbout = (kind: Kind): string =>
  CLASSES[PIECES[kind].cls].skills.includes("healing") ? "Soma ao dano base dos golpes, das habilidades e da cura." : "Soma ao dano base dos golpes e das habilidades.";

/** Os valores fixos da peça, que somam ao herói. */
const FLAT: readonly { name(kind: Kind): string; about(kind: Kind): string; of(worn: Worn): number }[] = [
  { name: () => "Dano base", about: attackAbout, of: wornAttack },
  { name: () => "Vida", about: () => "Soma à vida do herói.", of: wornHealth },
  { name: masteryName, about: () => "Soma à maestria, além do que foi treinado. Não encarece o treino.", of: ({ kind, tier }) => masteryOf(kind, tier) },
];

/** Ganho em verde, perda em vermelho. */
function change(gain: number, show: (value: number) => string): string {
  if (Math.abs(gain) < 5e-4) return '<em class="same">igual</em>';
  return `<em class="${gain > 0 ? "up" : "down"}">${gain > 0 ? "▲" : "▼"} ${show(Math.abs(gain))}</em>`;
}

const statRow = (id: StatId, value: string, more: string): string =>
  `<li title="${STATS[id].about}"><span>${STATS[id].name}</span><b>${value} ${more}</b></li>`;
/** Quanto do valor vem do refino, entre parênteses. Vazio em quem não foi refinada. */
const fromRefine = (gain: number): string =>
  gain > 0 ? `<span class="refine-gain" title="Parte do valor que vem do refino">(+${gain.toLocaleString("pt-BR", { maximumFractionDigits: 2 })})</span> ` : "";

const listed = (stats: Stats | Points): StatId[] => STAT_IDS.filter((id) => stats[id]);

/** Os valores fixos da peça e os pontos que ela dá. Com um herói, compara com o que ele usa no espaço. */
export const pieceStats = (piece: Worn, rival?: Hero): string => compared(piece, rival !== undefined, rival?.gear[PIECES[piece.kind].slot]);

/** Como `pieceStats`, mas contra outra peça. Sem `versus`, só os valores. `show`: como escrever os números.
 *  `shown`: de quem são os valores escritos (o refino mostra a peça de agora e, na seta, o que o próximo nível soma). */
export function compared(piece: Worn, versus: boolean, worn?: Worn, show = decimal, shown = piece): string {
  const stats = wornStats(piece), written = wornStats(shown);
  const plain: Worn = { kind: piece.kind, tier: piece.tier };
  const base: Points = wornStats(plain);
  const now: Points = worn ? wornStats(worn) : {};
  const flat = FLAT.flatMap(({ name, about, of }) => {
    const value = of(piece), before = worn ? of(worn) : 0;
    return value || (versus && before) ? [`<li title="${about(piece.kind)}"><span>${name(piece.kind)}</span><b>+${show(of(shown))} ${fromRefine(of(shown) - of(plain))}${versus ? change(value - before, show) : ""}</b></li>`] : [];
  });
  return `<ul class="stats">${flat.join("")}
    ${listed(stats).map((id) => statRow(id, `+${show(written[id]!)} <small>pts</small> ${fromRefine(written[id]! - (base[id] ?? 0))}`, versus ? change(stats[id]! - (now[id] ?? 0), show) : "")).join("")}</ul>`;
}

/** Nome, raridade por escrito e nível, ao lado do desenho. */
export const pieceHead = (kind: Kind, tier: Tier, more = "", plus = 0): string =>
  `<div class="piece-head">${stillSlot(kind, tier, undefined, plus)}<div><b>${PIECES[kind].name}${plusText(plus)}</b><br>${tierName(tier)} · nível ${PIECES[kind].level}${more}</div></div>`;
