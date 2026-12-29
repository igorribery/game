// As quatro habilidades e a passiva do herói, e a escolha das duas que ele leva para a luta.
import { ABILITIES, ABILITY_SLOTS, choiceInfo, choicesOf, isPassive, type AbilityDef, type AbilityId, type ChoiceId } from "../../../shared/abilities.js";
import { passiveAt, powerIn, type Fighter } from "../../../shared/balance.js";
import { CLASSES, SKILLS, type ClassId } from "../../../shared/catalog.js";
import { PASSIVES, type PassiveId } from "../../../shared/passives.js";
import { toFighter, type Hero } from "../../../shared/state.js";
import { heroIn } from "./classes.js";
import { decimal, percent, whole } from "./format.js";
import { skillIcon } from "./hero-skills.js";
import { abilityIcon } from "./icons.js";
import type { Store } from "./store.js";
import { say, send, toggle } from "./ui.js";

const time = (seconds: number): string => `${decimal(seconds)}\u00a0s`;
const share = (part: number): string => `${Math.round(part * 100)}%`;
/** Para o que vale menos de 2%: com uma casa só, a maestria pareceria parada. */
const fine = (part: number): string => `${(part * 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;

/** O que não depende do herói: o ritmo da habilidade. Sem tempo de lançamento, ela sai na hora. */
const paceFacts = ({ cooldown, cast }: Pick<AbilityDef, "cooldown" | "cast">): string[] =>
  [`Recarga ${time(cooldown)}`, ...(cast ? [`Lança em ${time(cast)}`] : [])];

/** O que a habilidade faz com as maestrias e as peças de agora, contra um monstro sem fraqueza. */
function powerFacts(fighter: Fighter, id: AbilityId): string[] {
  const { def, hit, splash, burn, burnSplash, strength, stun: stunned, immune, cooldown, cast, healOne, healAll, revive } = powerIn(fighter, id);
  const lasting = (effect: { part: number; seconds: number }, text: (part: string) => string): string => `${text(percent(effect.part * strength))} por ${time(effect.seconds)}`;
  const { execute, stun, slow, mark, teamGuard, ownGuard, ownDamage, ownHaste, drain, cost } = def;
  return [
    hit && `<b>${whole(hit)}</b> de dano${splash ? `, <b>${whole(splash)}</b> nos outros` : ""}`,
    burn && `Mais <b>${whole(burn)}</b> por segundo${burnSplash ? `, <b>${whole(burnSplash)}</b> nos outros` : ""}, ${time(def.burn!.seconds)}`,
    execute && `Dano ×${decimal(execute.times)} abaixo de ${share(execute.below)} da vida`,
    stun && `Atordoa ${stun.all ? "todos" : "o alvo"} por ${time(stunned)}, capitães e boss pela metade`,
    slow && lasting(slow, (part) => `Monstros batem ${part} menos`),
    mark && lasting(mark, (part) => `Alvo recebe ${part} mais dano dele`),
    teamGuard && lasting(teamGuard, (part) => `Time recebe ${part} menos dano`),
    ownGuard && lasting(ownGuard, (part) => `Recebe ${part} menos dano`),
    ownDamage && lasting(ownDamage, (part) => `Causa ${part} mais dano`),
    ownHaste && lasting(ownHaste, (part) => `Atira ${part} mais rápido`),
    immune && `Imune por ${time(immune)}`,
    healAll && `Cura <b>${whole(healAll)}</b> de vida de cada um`,
    healOne && `Cura <b>${whole(healOne)}</b> de vida de um herói`,
    drain && `Devolve ${percent(drain * strength)} da vida ao mais ferido`,
    revive && `Volta com <b>${whole(revive)}</b> de vida`,
    cost && `Custa ${share(cost)} da própria vida`,
    ...paceFacts({ cooldown, cast }),
  ].filter((fact): fact is string => Boolean(fact));
}

/** O que a passiva vale com o nível e a maestria do herói. */
function passiveFacts(id: PassiveId, { level, skills }: Fighter): string[] {
  const { lastStand, blessing, manaShield, regen, drain, slow, armorBreak, bossDamage } = passiveAt(id, level, Math.max(...PASSIVES[id].skills.map((skill) => skills[skill] ?? 0)));
  return [
    lastStand && `Abaixo de ${share(lastStand.below)} da vida, recebe ${percent(lastStand.guard)} menos dano`,
    blessing && `Time causa ${percent(blessing.damage)} mais dano e recebe ${percent(blessing.guard)} menos`,
    manaShield && `Acima de ${share(manaShield.above)} da vida, recebe ${percent(manaShield.guard)} menos dano`,
    regen && `Recupera ${fine(regen)} da vida por segundo`,
    drain && `Devolve ${fine(drain)} da vida por segundo ao mais ferido`,
    slow && `Monstros batem ${percent(slow)} menos`,
    armorBreak && `Recebem ${percent(armorBreak)} mais dano`,
    bossDamage && `Causa ${percent(bossDamage)} mais dano em capitães e no boss`,
  ].filter((fact): fact is string => Boolean(fact));
}

const LOCKED = "Saia da masmorra para trocar as habilidades.";
const factsLine = (facts: readonly string[]): string => `<small class="facts-line">${facts.map((fact) => `<span>${fact}</span>`).join("")}</small>`;

const factsOf = (id: ChoiceId, fighter?: Fighter): string[] => {
  if (isPassive(id)) return fighter ? passiveFacts(id, fighter) : [];
  return fighter ? powerFacts(fighter, id) : paceFacts(ABILITIES[id]);
};

/** A passiva se diz passiva. As outras mostram a maestria que as fortalece. */
function kindTag(id: ChoiceId): string {
  if (isPassive(id)) {
    const { skills } = PASSIVES[id];
    return `<small class="mut" title="Vale a luta toda, sem lançar nem recarregar. Fica mais forte com o nível e a maestria ${skills.map((skill) => SKILLS[skill].name).join(" ou ")}">Passiva · ${skills.map(skillIcon).join("")}</small>`;
  }
  const { skill } = ABILITIES[id];
  return `<small class="mut" title="Fica mais forte com o nível e a maestria ${SKILLS[skill].name}">${skillIcon(skill)} ${SKILLS[skill].name}</small>`;
}

/** Um botão por lugar. O ligado mostra onde a habilidade está. Na masmorra eles só informam. */
const slotButtons = (hero: Hero, id: ChoiceId, locked: boolean): string => Array.from({ length: ABILITY_SLOTS }, (_, slot) => {
  const on = hero.abilities[slot] === id;
  const { name } = choiceInfo(id);
  const label = on ? `${name} está no lugar ${slot + 1}` : `Usar ${name} no lugar ${slot + 1}, que hoje é de ${choiceInfo(hero.abilities[slot]).name}`;
  return toggle(on, String(slot + 1), `ability-${id}-${slot}`, "ability", `data-cls="${hero.cls}" data-ability="${id}" data-slot="${slot}"`, `aria-label="${label}" title="${locked ? LOCKED : label}" ${locked ? "disabled" : ""}`);
}).join("");

/** Sem herói (quem ainda não chegou, ou a escolha do primeiro), só o que ela faz e o ritmo. `locked`: ele está na masmorra. */
export function abilityList(cls: ClassId, hero?: Hero, locked = false): string {
  const fighter = hero && toFighter(hero);
  return `${locked ? `<p class="mut">${LOCKED}</p>` : ""}<ul class="abilities">${choicesOf(cls).map((id) => {
    const { name, about } = choiceInfo(id);
    return `<li class="${hero?.abilities.includes(id) ? "on" : ""}">${abilityIcon(id)}<div><div class="row apart"><b>${name}</b>${kindTag(id)}</div>
      <small>${about}</small>${factsLine(factsOf(id, fighter))}</div>${hero ? `<div class="use" role="group" aria-label="Lugar de ${name}">${slotButtons(hero, id, locked)}</div>` : ""}</li>`;
  }).join("")}</ul>`;
}

/** Troca a habilidade de um lugar. Se ela já está no outro, as duas trocam. */
export async function useAbility(store: Store, { cls, ability, slot }: DOMStringMap): Promise<void> {
  const hero = heroIn(store.view!, cls as ClassId)!;
  const id = ability as ChoiceId, place = Number(slot);
  const old = hero.abilities[place];
  if (old === id) return;
  if (await send(store, "/ability", { cls, slot: place, ability: id })) say(`${CLASSES[hero.cls].name} usa ${choiceInfo(id).name} no lugar ${place + 1}, onde estava ${choiceInfo(old).name}.`, "good");
}
