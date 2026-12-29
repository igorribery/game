// O que uma peça dá: força, atributos e a diferença para a que está em uso.
import { rhythmOf } from "../../../shared/balance.js";
import { attackOf, CLASSES, healthOf, masteryOf, PIECES, type Kind, type Tier } from "../../../shared/catalog.js";
import { toFighter, type Hero, type Worn } from "../../../shared/state.js";
import { effectsOf, STAT_IDS, STAT_LIMITS, STATS, statsOf, type Points, type StatId, type Stats } from "../../../shared/stats.js";
import { decimal, percent } from "./format.js";
import { stillSlot } from "./slots.js";
import { tierName } from "./ui.js";

/** Atributos que encurtam um tempo: quanto maior, menor a espera. */
const SHORTENS: readonly StatId[] = ["cooldown", "cast"];
const signOf = (id: StatId): string => (SHORTENS.includes(id) ? "−" : "+");

/** Os valores fixos da peça, que somam ao herói. */
const FLAT: readonly { name: string; about: string; of(kind: Kind, tier: Tier): number }[] = [
  { name: "Ataque", about: "Soma ao dano base dos golpes, das habilidades e da cura.", of: attackOf },
  { name: "Vida", about: "Soma à vida do herói.", of: healthOf },
  { name: "Maestria de ataque", about: "Soma às maestrias que atacam, além do que foi treinado. Não encarece o treino.", of: masteryOf },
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
export function pieceStats(kind: Kind, tier: Tier, rival?: Hero): string {
  const stats = statsOf(kind, tier);
  const worn = rival?.gear[PIECES[kind].slot];
  const now: Points = worn ? statsOf(worn.kind, worn.tier) : {};
  const flat = FLAT.flatMap(({ name, about, of }) => {
    const value = of(kind, tier), before = worn ? of(worn.kind, worn.tier) : 0;
    return value || (rival && before) ? [`<li title="${about}"><span>${name}</span><b>+${decimal(value)} ${rival ? change(value - before, decimal) : ""}</b></li>`] : [];
  });
  return `<ul class="stats">${flat.join("")}
    ${listed(stats).map((id) => statRow(id, `+${decimal(stats[id]!)} <small>pts</small>`, rival ? change(stats[id]! - (now[id] ?? 0), decimal) : "")).join("")}</ul>`;
}

/** Nome, raridade por escrito e nível, ao lado do desenho. */
export const pieceHead = (kind: Kind, tier: Tier, more = ""): string =>
  `<div class="piece-head">${stillSlot(kind, tier)}<div><b>${PIECES[kind].name}</b><br>${tierName(tier)} · nível ${PIECES[kind].level}${more}</div></div>`;

const wornPieces = (hero: Hero): Worn[] => Object.values(hero.gear).filter((worn) => worn !== undefined);

/** O máximo vale para todas as fontes juntas: peças, poções, prédios e maestrias. */
const limitOf = (id: StatId): string => `<small class="mut" title="O máximo. Quanto mais pontos, mais perto dele">/ ${percent(STAT_LIMITS[id])}</small>`;
const strikesOf = (hero: Hero): string => `<li><span>Golpes por segundo</span><b>${decimal(1 / rhythmOf(toFighter(hero), CLASSES[hero.cls].skills[0]).every)}</b></li>`;

/** O ritmo dos golpes e quanto valem os pontos de todas as peças do herói, com o máximo de cada atributo. */
export function statSheet(hero: Hero): string {
  const stats = effectsOf(wornPieces(hero).map(({ kind, tier }) => statsOf(kind, tier)));
  return strikesOf(hero) + listed(stats).map((id) => statRow(id, signOf(id) + percent(stats[id]!), limitOf(id))).join("");
}
