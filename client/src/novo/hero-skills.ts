// Maestrias do herói: nível, o que elas valem, foco do treino e arma de treino.
import { drainAt, penetrationAt, powerAt, reach, skillCost, throughGuard } from "../../../shared/balance.js";
import { CLASSES, SKILLS, type SkillId, type WandId } from "../../../shared/catalog.js";
import { trainingRate, type Hero } from "../../../shared/state.js";
import { ELEMENTAL_LIMIT } from "../../../shared/stats.js";
import type { GameView } from "../../../shared/view.js";
import { chargesOf, SECONDS_PER_CHARGE, trainerName, WAND_POINTS_PER_MINUTE, wandOf } from "../../../shared/wands.js";
import { duration, percent, whole } from "./format.js";
import { art, wandIcon } from "./icons.js";
import { bar, elementIcon, toggle } from "./ui.js";

const PLAIN_ICONS: Readonly<Partial<Record<SkillId, Parameters<typeof art>[0]>>> = { blessing: "life", lifesteal: "life", penetration: "attack" };
export const skillIcon = (id: SkillId): string => {
  const { element } = SKILLS[id];
  return element ? elementIcon(element) : art(PLAIN_ICONS[id] ?? "defense", true);
};

const isHunting = (view: GameView, { cls }: Hero): boolean => view.team.includes(cls) && view.activity === "dungeon";
export const trainingNote = (view: GameView, hero: Hero): string => (isHunting(view, hero) ? "Na masmorra: ganha XP, não treina" : "Treinando na vila");

function focusButton({ cls, focus }: Hero, id: SkillId): string {
  const on = focus === id;
  return toggle(on, on ? "Focada" : "Focar", `focus-${id}`, "focus", `data-cls="${cls}" data-skill="${id}"`, `aria-label="Focar o treino em ${SKILLS[id].name}"`);
}

/** Sem cargas, o botão leva à loja. */
function wandButton({ cls, wand }: Hero, id: WandId, charges: number): string {
  const name = trainerName(id);
  if (charges <= 0) return `<button class="btn sm" data-key="to-shop-${id}" data-do="shop" data-cls="${cls}" aria-label="Comprar ${name}">Comprar</button>`;
  const on = wand === id;
  return toggle(on, on ? "Em uso" : "Usar", `wand-${id}`, "wand", `data-cls="${cls}" data-skill="${id}"`, `aria-label="Usar ${name}"`);
}

/** O que a maestria vale agora, ou o dano base de agora e do próximo nível: antes da arma, das peças e da fraqueza do monstro. */
function worth({ level }: Hero, id: SkillId, skill: number): string {
  if (id === "resistance") return `Segura <b>${percent(Math.min(ELEMENTAL_LIMIT, 1 - throughGuard(skill)))}</b>, máx. ${percent(ELEMENTAL_LIMIT)} com as peças.`;
  if (id === "defense") return `Segura <b>${percent(1 - throughGuard(skill))}</b>.`;
  if (id === "penetration") return `Ignora <b>${percent(penetrationAt(skill))}</b>.`;
  if (id === "lifesteal") return `Devolve <b>${percent(drainAt(skill))}</b> da vida por segundo.`;
  if (id === "blessing") return `Está em <b>${percent(reach(skill))}</b> da força máxima.`;
  return `Dano base <b>${whole(powerAt(level, skill))}</b>, no próximo nível <b>${whole(powerAt(level, skill + 1))}</b>.`;
}

/** Tempo até o próximo nível, no ritmo de agora. */
function pace(view: GameView, hero: Hero, id: SkillId, charges: number): string {
  const { level, points } = hero.skills[id]!;
  const boosted = hero.wand === wandOf(id) && charges > 0;
  const rate = trainingRate(hero, id) + (boosted ? WAND_POINTS_PER_MINUTE : 0);
  if (isHunting(view, hero)) return "Espera o herói voltar à vila";
  return rate ? `Próximo nível em ${duration(((skillCost(level) - points) / rate) * 60)}` : "Parada: o foco está em outra";
}

/** A arma que sobe a maestria. A Defesa não tem a sua: mostra a do Ataque, sem botão. */
function wandLine(hero: Hero, skill: SkillId, charges: number): string {
  const id = wandOf(skill);
  if (id !== skill) return `<div class="row wand-line">${wandIcon(id, 1)}<small>Sobe junto com a ${trainerName(id)}</small></div>`;
  const stock = charges > 0 ? `<b>${whole(Math.ceil(charges))}</b> cargas, ${duration(charges * SECONDS_PER_CHARGE)}` : `Sem ${trainerName(id)}`;
  return `<div class="row wand-line">${wandIcon(id, 1)}<small>${stock}</small>${wandButton(hero, id, charges)}</div>`;
}

function skillRow(view: GameView, hero: Hero, id: SkillId): string {
  const { name, about } = SKILLS[id];
  const { level, points } = hero.skills[id]!;
  const charges = chargesOf(view, hero, wandOf(id));
  return `<li><div class="row apart"><span>${skillIcon(id)} <b>${name} ${level}</b></span>${focusButton(hero, id)}</div>
    ${bar(points / skillCost(level), "--skill")}<small>${pace(view, hero, id, charges)}</small><small class="mut">${about} ${worth(hero, id, level)}</small>
    ${wandLine(hero, id, charges)}</li>`;
}

export function skillList(view: GameView, hero: Hero): string {
  const all = toggle(hero.focus === null, "Treinar todas juntas", `all-${hero.cls}`, "all", `data-cls="${hero.cls}"`);
  return `<div class="row">${all}</div><ul class="skills">${CLASSES[hero.cls].skills.map((id) => skillRow(view, hero, id)).join("")}</ul>`;
}
