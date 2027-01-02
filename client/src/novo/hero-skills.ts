// Maestrias do herói: nível, o que elas valem, foco do treino e arma de treino.
import { ABILITIES } from "../../../shared/abilities.js";
import { passiveAt, penetrationAt, powerAt, skillCost, steadyEffectAt, throughGuard, throughResistance } from "../../../shared/balance.js";
import { CLASSES, SKILLS, type SkillId, type WandId } from "../../../shared/catalog.js";
import { bonusOf } from "../../../shared/buildings.js";
import { extraMastery, HUNT_TRAINING, isInDungeon, trainingRate, type Hero } from "../../../shared/state.js";
import { ELEMENTAL_LIMIT } from "../../../shared/stats.js";
import type { GameView } from "../../../shared/view.js";
import { chargesOf, SECONDS_PER_CHARGE, trainerName, WAND_POINTS_PER_MINUTE, wandOf } from "../../../shared/wands.js";
import { duration, percent, whole } from "./format.js";
import { art, wandIcon } from "./icons.js";
import { bar, elementIcon, toggle, button } from "./ui.js";

const PLAIN_ICONS: Readonly<Partial<Record<SkillId, Parameters<typeof art>[0]>>> = { blessing: "life", lifesteal: "life", penetration: "attack" };
export const skillIcon = (id: SkillId): string => {
  const { element } = SKILLS[id];
  return element ? elementIcon(element) : art(PLAIN_ICONS[id] ?? "defense", true);
};

/** Com a arma de treino em uso, só ela fica marcada: as outras escolhas apagam até ela acabar ou ser guardada. */
function focusButton({ cls, focus, wand }: Hero, id: SkillId): string {
  const on = !wand && focus === id;
  return toggle(on, on ? "Focada" : "Focar", `focus-${id}`, "focus", `data-cls="${cls}" data-skill="${id}" aria-label="Focar o treino em ${SKILLS[id].name}"`, { size: "small", off: !!wand });
}

/** Sem cargas, o botão leva à loja. */
function wandButton({ cls, wand }: Hero, id: WandId, charges: number): string {
  const name = trainerName(id);
  if (charges <= 0) return button("Comprar", `to-shop-${id}`, "shop", { size: "small", attrs: `data-cls="${cls}" aria-label="Comprar ${name}"` });
  const on = wand === id;
  return toggle(on, on ? "Em uso" : "Usar", `wand-${id}`, "wand", `data-cls="${cls}" data-skill="${id}" aria-label="Usar ${name}"`, { size: "small", off: !!wand && !on });
}

/** A passiva soma ao dano do time e tira do dano recebido a mesma parte; a Égide só protege. */
function blessingWorth(level: number, skill: number): string {
  const passive = (next: number): string => percent(passiveAt("blessing", level, next).blessing!.guard);
  const aegis = (next: number): string => percent(ABILITIES.aegis.teamGuard!.part * steadyEffectAt(level, next));
  return `Passiva: time causa <b>+${passive(skill)}</b> de dano e recebe <b>${passive(skill)}</b> menos (no próximo nível ${passive(skill + 1)}). Égide Sagrada: <b>${aegis(skill)}</b> menos dano recebido (no próximo ${aegis(skill + 1)}).`;
}

const baseWorth = (level: number, skill: number): string => `Dano base <b>${whole(powerAt(level, skill))}</b>, no próximo nível <b>${whole(powerAt(level, skill + 1))}</b>.`;

/** O que a maestria vale agora, ou o dano base de agora e do próximo nível: antes do ataque das peças e da fraqueza do monstro. */
function worth({ level }: Hero, id: SkillId, skill: number): string {
  if (id === "resistance") return `Segura <b>${percent(Math.min(ELEMENTAL_LIMIT, 1 - throughResistance(skill)))}</b>, máx. ${percent(ELEMENTAL_LIMIT)} com as peças.`;
  if (id === "defense") return `Segura <b>${percent(1 - throughGuard(skill))}</b>.`;
  if (id === "penetration") return `${baseWorth(level, skill)} Ignora <b>${percent(penetrationAt(level, skill))}</b> da defesa.`;
  if (id === "lifesteal") return `${baseWorth(level, skill)} Com a passiva, devolve <b>${percent(passiveAt("vampiricTouch", level, skill).drain!)}</b> da vida por segundo.`;
  if (id === "blessing") return blessingWorth(level, skill);
  return baseWorth(level, skill);
}

/** A maestria treinada, e em verde o que as peças somam. */
function levelTag(hero: Hero, id: SkillId): string {
  const extra = extraMastery(hero, id);
  return `${hero.skills[id]!.level}${extra ? ` <span class="up" title="Das peças">+${extra}</span>` : ""}`;
}

/** Pontos por minuto agora, com o Centro de Treinamento. Só na vila a arma de treino com cargas conta. */
function rateOf(view: GameView, hero: Hero, id: SkillId, charges: number): number {
  const wand = hero.wand === wandOf(id) && charges > 0 ? WAND_POINTS_PER_MINUTE : 0;
  const points = isInDungeon(view, hero.cls) ? trainingRate(hero, id) * HUNT_TRAINING : trainingRate(hero, id) + wand;
  return points * (1 + bonusOf(view, "training"));
}

/** Tempo até o próximo nível, no ritmo de agora. */
function pace(view: GameView, hero: Hero, id: SkillId, charges: number): string {
  const { level, points } = hero.skills[id]!;
  const rate = rateOf(view, hero, id, charges);
  return rate ? `Próximo nível em ${duration(((skillCost(level) - points) / rate) * 60)}` : "Parada: o foco está em outra";
}

/** Nível, barra, ritmo e o que a maestria vale. */
function skillInfo(view: GameView, hero: Hero, id: SkillId, action = ""): string {
  const { name, about } = SKILLS[id];
  const { level, points } = hero.skills[id]!;
  const charges = chargesOf(view, hero, wandOf(id));
  return `<div class="row apart"><span>${skillIcon(id)} <b>${name} ${levelTag(hero, id)}</b></span>${action}</div>
    ${bar(points / skillCost(level), "--skill")}<small>${pace(view, hero, id, charges)}</small><span class="tag" title="${about}">${worth(hero, id, level + extraMastery(hero, id))}</span>`;
}

/** Só para ver: o foco e as armas de treino ficam na tela Treino. */
export const masteryList = (view: GameView, hero: Hero): string =>
  `<ul class="skills">${CLASSES[hero.cls].skills.map((id) => `<li>${skillInfo(view, hero, id)}</li>`).join("")}</ul>${button("Mudar o foco em Treino", "to-training", "to-training")}`;

/** A arma que sobe a maestria, em um botão só. A Defesa não tem a sua: sobe com a do Ataque. */
function wandSlot(hero: Hero, skill: SkillId, charges: number): string {
  const id = wandOf(skill);
  if (id !== skill) return "";
  const stock = charges > 0 ? `${whole(Math.ceil(charges))} cargas, ${duration(charges * SECONDS_PER_CHARGE)}` : `Sem ${trainerName(id)}`;
  return `<span class="trainer-arm" title="${trainerName(id)}. ${stock}">${wandIcon(id, 1)}${charges > 0 ? `<small>${whole(Math.ceil(charges))}</small>` : ""}${wandButton(hero, id, charges)}</span>`;
}

/** A explicação fica no balão do nome, inclusive no toque. */
function skillName(hero: Hero, id: SkillId): string {
  const { name, about } = SKILLS[id];
  const tip = `${about} ${worth(hero, id, hero.skills[id]!.level + extraMastery(hero, id))}`.replace(/<\/?b>/g, "");
  return `<span class="skill-name" tabindex="0" data-tip="${tip}" data-tippy-touch="true" aria-description="${tip}">${skillIcon(id)} <b>${name} ${levelTag(hero, id)}</b></span>`;
}

/** Uma linha do Treino: nome, botões e a barra subindo. */
function trainingRow(view: GameView, hero: Hero, id: SkillId): string {
  const { level, points } = hero.skills[id]!;
  const charges = chargesOf(view, hero, wandOf(id));
  const rate = rateOf(view, hero, id, charges);
  const part = points / skillCost(level);
  const left = rate ? duration(((skillCost(level) - points) / rate) * 60) : "parada";
  return `<li class="${rate ? "on" : "idle"}"><div class="row apart">${skillName(hero, id)}<span class="row">${focusButton(hero, id)}${wandSlot(hero, id, charges)}</span></div>
    <div class="progress">${bar(part, "--skill")}<small><b>${Math.floor(part * 100)}%</b> · ${left}</small></div></li>`;
}

/** O que ele faz quando a arma de treino acabar. */
const nextButton = ({ cls, nextWand }: Hero): string =>
  toggle(!!nextWand, `Ao acabar: ${nextWand ? "próxima varinha" : "todas juntas"}`, `next-${cls}`, "next-wand", `data-cls="${cls}" data-on="${!nextWand}" title="Ligado: pega a próxima varinha que tiver. Sem outra, treina todas juntas"`);

export function trainingSkills(view: GameView, hero: Hero): string {
  const { cls, focus, wand } = hero;
  const all = toggle(!wand && focus === null, "Todas juntas", `all-${cls}`, "all", `data-cls="${cls}" title="Treinar todas juntas"`, { off: !!wand });
  return `<div class="row">${all}${wand ? nextButton(hero) : ""}</div><ul class="train">${CLASSES[hero.cls].skills.map((id) => trainingRow(view, hero, id)).join("")}</ul>`;
}
