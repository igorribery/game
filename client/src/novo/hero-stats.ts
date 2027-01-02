// A aba Atributos: o valor atual de cada número do herói, somando nível, maestrias e peças.
import { CRIT, damage, elementalDefense, life, bestSkill, penetrationAt, plainDamage, rhythmOf, throughGuard } from "../../../shared/balance.js";
import { CLASSES, ELEMENTS, SKILLS } from "../../../shared/catalog.js";
import { toFighter, type Hero } from "../../../shared/state.js";
import { ELEMENTAL_LIMIT, guardAgainst, STAT_LIMITS, STATS, type ResistId, type StatId } from "../../../shared/stats.js";
import { decimal, percent, whole } from "./format.js";

/** `max`: o teto do atributo, quando há um. */
const row = (name: string, value: string, about: string, max?: number): string =>
  `<li title="${about}"><span>${name}</span><b>${value}${max === undefined ? "" : ` <small class="mut">/ ${percent(max)}</small>`}</b></li>`;
const group = (title: string, rows: string[]): string => `<div><h3>${title}</h3><ul class="stats">${rows.join("")}</ul></div>`;

/** Os tetos valem para todas as fontes juntas. Sem monstro, passivas nem ajuda do grupo na conta. */
export function statSheet(hero: Hero): string {
  const fighter = toFighter(hero);
  const { skills } = CLASSES[hero.cls];
  const { hit, every, crit, critPower } = rhythmOf(fighter, bestSkill(fighter));
  const of = (id: StatId): number => Math.min(STAT_LIMITS[id], fighter.stats?.[id] ?? 0);
  /** Só o que aumenta leva sinal: redução e proteção já dizem isso no nome. Zero não leva. */
  const bonus = (id: StatId, sign = "", name = STATS[id].name): string => row(name, (of(id) ? sign : "") + percent(of(id)), STATS[id].about, STAT_LIMITS[id]);
  const pierced = skills.includes("penetration") ? penetrationAt(fighter.level, fighter.skills.penetration ?? 0) : 0;

  const total = damage(fighter), blows = plainDamage(fighter);

  const attack = [
    row("Dano por segundo", whole(total), "Golpes e habilidades em um alvo sem defesa."),
    row("Parte dos golpes", percent(blows / total), "Quanto do dano por segundo vem dos golpes comuns."),
    row("Parte das habilidades", percent(1 - blows / total), "Quanto do dano por segundo vem das habilidades levadas."),
    row("Dano por golpe", whole(hit), "Um golpe comum, sem crítico."),
    row("Golpes por segundo", decimal(1 / every), STATS.attackSpeed.about),
    row("Dano base das peças", decimal(fighter.attack), "Já está somado no dano."),
    row("Chance de crítico", percent(crit), STATS.crit.about, CRIT.chance + STAT_LIMITS.crit),
    row("Dano do crítico", percent(critPower), "Quanto o crítico vale do golpe comum.", 1 + CRIT.bonus + STAT_LIMITS.critDamage),
    bonus("attackSpeed", "+"),
    row(STATS.pierce.name, percent(Math.min(STAT_LIMITS.pierce, of("pierce") + pierced)), STATS.pierce.about, STAT_LIMITS.pierce),
    bonus("cooldown", "", "Redução de recarga"),
    bonus("cast", "", "Redução de lançamento"),
  ];
  if (skills.includes("healing")) attack.push(bonus("heal", "+"));
  if (skills.includes("lifesteal")) attack.push(bonus("drain", "+"));

  /** Só o Guerreiro treina defesa: nos outros, tudo vem das peças. */
  const trained = (id: "defense" | "resistance"): string => (skills.includes(id) ? ` e pela maestria ${SKILLS[id].name}` : "");
  const physical = 1 - throughGuard(fighter.skills.defense ?? 0) * (1 - guardAgainst(fighter.stats ?? {}, "fisico"));
  const defense = [
    row("Vida", whole(life(fighter)), "Nível, peças e classe."),
    row("Proteção física", percent(physical), `Parte do golpe físico que é bloqueada pela Armadura das peças${trained("defense")}.`),
    ...(Object.keys(ELEMENTS).filter((id) => id !== "fisico") as ResistId[]).map((id) =>
      row(`Proteção contra ${ELEMENTS[id].name.toLowerCase()}`, percent(elementalDefense(fighter, id)), `Parte do golpe que é bloqueada pelas peças${trained("resistance")}.`, ELEMENTAL_LIMIT)),
    bonus("speed", "+"),
  ];
  return group("Ataque", attack) + group("Defesa e movimento", defense);
}
