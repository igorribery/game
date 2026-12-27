// A passiva do herói, as quatro habilidades e a escolha das duas que ele leva para a luta.
import { ABILITIES, ABILITY_SLOTS, abilitiesOf, type AbilityDef, type AbilityId } from "../../../shared/abilities.js";
import { drainAt, groupPassives, powerIn, type Fighter } from "../../../shared/balance.js";
import { CLASSES, SKILLS, type ClassId } from "../../../shared/catalog.js";
import { PASSIVES } from "../../../shared/passives.js";
import { toFighter, type Hero } from "../../../shared/state.js";
import { heroIn } from "./classes.js";
import { decimal, percent, whole } from "./format.js";
import { skillIcon } from "./hero-skills.js";
import { abilityIcon } from "./icons.js";
import type { Store } from "./store.js";
import { say, send, toggle } from "./ui.js";

const time = (seconds: number): string => `${decimal(seconds)}\u00a0s`;
const share = (part: number): string => `${Math.round(part * 100)}%`;

/** O que não depende do herói: o ritmo da habilidade. Sem tempo de lançamento, ela sai na hora. */
const paceFacts = ({ cooldown, cast }: Pick<AbilityDef, "cooldown" | "cast">): string[] =>
  [`Recarga ${time(cooldown)}`, ...(cast ? [`Lança em ${time(cast)}`] : [])];

/** O que a habilidade faz com as maestrias e as peças de agora, contra um monstro sem fraqueza. */
function powerFacts(fighter: Fighter, id: AbilityId): string[] {
  const { def, hit, splash, burn, burnSplash, strength, cooldown, cast } = powerIn(fighter, id);
  const lasting = (effect: { part: number; seconds: number }, text: (part: string) => string): string => `${text(share(effect.part * strength))} por ${time(effect.seconds)}`;
  const { execute, stun, slow, mark, teamGuard, ownGuard, ownDamage, ownHaste, immune, healAll, drain, revive, cost } = def;
  return [
    hit && `<b>${whole(hit)}</b> de dano${splash ? `, <b>${whole(splash)}</b> nos outros` : ""}`,
    burn && `Mais <b>${whole(burn)}</b> por segundo${burnSplash ? `, <b>${whole(burnSplash)}</b> nos outros` : ""}, ${time(def.burn!.seconds)}`,
    execute && `Dano ×${decimal(execute.times)} abaixo de ${share(execute.below)} da vida`,
    stun && `Atordoa ${stun.all ? "todos" : "o alvo"} por ${time(stun.seconds)}, o chefe pela metade`,
    slow && lasting(slow, (part) => `Monstros batem ${part} menos`),
    mark && lasting(mark, (part) => `Alvo recebe ${part} mais dano dele`),
    teamGuard && lasting(teamGuard, (part) => `Time recebe ${part} menos dano`),
    ownGuard && lasting(ownGuard, (part) => `Recebe ${part} menos dano`),
    ownDamage && lasting(ownDamage, (part) => `Causa ${part} mais dano`),
    ownHaste && lasting(ownHaste, (part) => `Atira ${part} mais rápido`),
    immune && `Imune por ${time(immune)}`,
    healAll && `Cura ${share(healAll * strength)} da vida de cada um`,
    drain && `Devolve ${share(drain * strength)} da vida ao mais ferido`,
    revive && `Volta com ${share(revive * strength)} da vida`,
    cost && `Custa ${share(cost)} da própria vida`,
    ...paceFacts({ cooldown, cast }),
  ].filter((fact): fact is string => Boolean(fact));
}

/** O que a passiva vale. A Bênção e o Toque Vampírico crescem com a maestria: sem herói, fica só a descrição. */
function passiveFacts(cls: ClassId, fighter?: Fighter): string[] {
  const { lastStand, blessing, manaShield, regen, drain, slow, armorBreak, bossDamage } = PASSIVES[cls];
  const blessed = blessing && fighter && groupPassives([fighter]);
  return [
    lastStand && `Abaixo de ${share(lastStand.below)} da vida, recebe ${share(lastStand.guard)} menos dano`,
    blessed && `Time causa ${percent(blessed.bonus)} mais dano e recebe ${percent(1 - blessed.taken)} menos`,
    manaShield && `Acima de ${share(manaShield.above)} da vida, recebe ${share(manaShield.guard)} menos dano`,
    regen && `Recupera ${percent(regen)} da vida por segundo`,
    drain && fighter && `Devolve ${percent(drainAt(fighter.skills.lifesteal ?? 0))} da vida por segundo ao mais ferido`,
    slow && `Monstros batem ${share(slow)} menos`,
    armorBreak && `Recebem ${share(armorBreak)} mais dano`,
    bossDamage && `Causa ${share(bossDamage)} mais dano no chefe`,
  ].filter((fact): fact is string => Boolean(fact));
}

const LOCKED = "Saia da masmorra para trocar as habilidades.";
const factsLine = (facts: readonly string[]): string => `<small class="facts-line">${facts.map((fact) => `<span>${fact}</span>`).join("")}</small>`;

function passiveRow(cls: ClassId, fighter?: Fighter): string {
  const { name, about } = PASSIVES[cls];
  return `<div class="passive">${abilityIcon(cls)}<div><div class="row apart"><b>${name}</b><small class="mut">Passiva, sempre ativa</small></div><small class="about">${about}</small>${factsLine(passiveFacts(cls, fighter))}</div></div>`;
}

/** Um botão por lugar. O ligado mostra onde a habilidade está. Na masmorra eles só informam. */
const slotButtons = (hero: Hero, id: AbilityId, locked: boolean): string => Array.from({ length: ABILITY_SLOTS }, (_, slot) => {
  const on = hero.abilities[slot] === id;
  const label = on ? `${ABILITIES[id].name} está no lugar ${slot + 1}` : `Usar ${ABILITIES[id].name} no lugar ${slot + 1}, que hoje é de ${ABILITIES[hero.abilities[slot]].name}`;
  return toggle(on, String(slot + 1), `ability-${id}-${slot}`, "ability", `data-cls="${hero.cls}" data-ability="${id}" data-slot="${slot}"`, `aria-label="${label}" title="${locked ? LOCKED : label}" ${locked ? "disabled" : ""}`);
}).join("");

/** Sem herói (quem ainda não chegou, ou a escolha do primeiro), só o que ela faz e o ritmo. `locked`: ele está na masmorra. */
export function abilityList(cls: ClassId, hero?: Hero, locked = false): string {
  const fighter = hero && toFighter(hero);
  return `${locked ? `<p class="mut">${LOCKED}</p>` : ""}${passiveRow(cls, fighter)}<ul class="abilities">${abilitiesOf(cls).map((id) => {
    const def = ABILITIES[id];
    const facts = fighter ? powerFacts(fighter, id) : paceFacts(def);
    return `<li class="${hero?.abilities.includes(id) ? "on" : ""}">${abilityIcon(id)}<div><div class="row apart"><b>${def.name}</b><small class="mut" title="Fica mais forte com a maestria ${SKILLS[def.skill].name}">${skillIcon(def.skill)} ${SKILLS[def.skill].name}</small></div>
      <small>${def.about}</small>${factsLine(facts)}</div>${hero ? `<div class="use" role="group" aria-label="Lugar de ${def.name}">${slotButtons(hero, id, locked)}</div>` : ""}</li>`;
  }).join("")}</ul>`;
}

/** Troca a habilidade de um lugar. Se ela já está no outro, as duas trocam. */
export async function useAbility(store: Store, { cls, ability, slot }: DOMStringMap): Promise<void> {
  const hero = heroIn(store.view!, cls as ClassId)!;
  const id = ability as AbilityId, place = Number(slot);
  const old = hero.abilities[place];
  if (old === id) return;
  if (await send(store, "/ability", { cls, slot: place, ability: id })) say(`${CLASSES[hero.cls].name} usa ${ABILITIES[id].name} no lugar ${place + 1}, onde estava ${ABILITIES[old].name}.`, "good");
}
