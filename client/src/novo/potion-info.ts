// O que as telas dizem das poções: o efeito, quem aproveita e quanto falta.
import { HEAVY_AIR } from "../../../shared/balance.js";
import { CLASSES, ELEMENTS } from "../../../shared/catalog.js";
import { POTION_SECONDS, POTIONS, suits, type PotionId, type PotionUse } from "../../../shared/potions.js";
import type { Hero } from "../../../shared/state.js";
import { duration, percent } from "./format.js";
import { flask } from "./icons.js";

/** Ex.: "20% menos dano". */
export const AIR_LOSS = `${percent(1 - HEAVY_AIR)} menos dano`;
export const USES: Readonly<Record<PotionUse, string>> = { attack: "Ataque", guard: "Defesa", xp: "XP" };
export const POTION_TIME = duration(POTION_SECONDS);

/** Ex.: "+5%" ou "−4%". */
export const amountOf = (id: PotionId): string => `${POTIONS[id].use === "guard" ? "−" : "+"}${percent(POTIONS[id].part)}`;
export function effectOf(id: PotionId): string {
  const { use, element } = POTIONS[id];
  if (use === "xp") return `${amountOf(id)} de XP para o herói`;
  const { name } = ELEMENTS[element!];
  return use === "attack" ? `${amountOf(id)} de dano de ${name}` : `${amountOf(id)} de dano recebido de ${name}`;
}
export const potionIcon = (id: PotionId): string => flask(POTIONS[id].element, POTIONS[id].use, POTIONS[id].size ?? 2);

/** Horas e minutos em pouco espaço. Ex.: "1h20". */
const short = (seconds: number): string => {
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  return minutes >= 60 ? `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, "0")}` : `${minutes}min`;
};

function buffItem({ buffs }: Hero, use: PotionUse): string {
  const buff = buffs[use];
  if (!buff) return `<li class="none" title="${USES[use]}: nenhuma poção">${flask(null, use, 0)}<small>${USES[use]}</small></li>`;
  return `<li title="${POTIONS[buff.id].name}: ${effectOf(buff.id)}. Falta ${duration(buff.left)} de caçada.">${potionIcon(buff.id)}<b>${amountOf(buff.id)}</b><small>${short(buff.left)}</small></li>`;
}

/** As poções em efeito no herói e o botão que o deixa beber sozinho. */
export function buffRow(hero: Hero): string {
  const { cls, autoPotions } = hero;
  const { name } = CLASSES[cls];
  return `<div class="buffs"><ul aria-label="Poções de ${name}">${(["attack", "guard", "xp"] as const).map((use) => buffItem(hero, use)).join("")}</ul>
    <button class="btn sm ${autoPotions ? "go" : ""}" data-key="auto-${cls}" data-do="auto-potions" data-cls="${cls}" data-on="${!autoPotions}" aria-pressed="${autoPotions}" aria-label="Poções automáticas: ${name}" title="${autoPotions ? "Ligado" : "Desligado"}. Ligado, ele bebe sozinho a poção mais forte que serve ao andar, uma de cada tipo, enquanto houver estoque">Auto</button></div>`;
}

/** Os heróis da conta que aproveitam a poção. */
export const takersOf = (heroes: readonly Hero[], id: PotionId): Hero[] => heroes.filter(({ cls }) => suits(id, cls));
