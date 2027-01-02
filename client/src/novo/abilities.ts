// As quatro habilidades e a passiva do herói, e a escolha das duas que ele leva para a luta.
import { ABILITIES, ABILITY_SLOTS, choiceInfo, choicesOf, isPassive, type AbilityDef, type AbilityId, type ChoiceId } from "../../../shared/abilities.js";
import { passiveAt, powerIn, type Fighter } from "../../../shared/balance.js";
import { CLASSES, SKILLS, type ClassId } from "../../../shared/catalog.js";
import { PASSIVES, type PassiveId } from "../../../shared/passives.js";
import { chosenAbilities, swapTime, toFighter, type Hero } from "../../../shared/state.js";
import { heroIn } from "./classes.js";
import { decimal, percent, whole } from "./format.js";
import { skillIcon } from "./hero-skills.js";
import { abilityIcon } from "./icons.js";
import type { Store } from "./store.js";
import { say, send, toggle, tags } from "./ui.js";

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
  const { execute, stun, slow, teamGuard, ownGuard, ownDamage, ownHaste, drain, cost } = def;
  const others = def.wide ? "em todos os outros" : "em quem está junto";
  return [
    hit && `<b>${whole(hit)}</b> de dano${splash ? `, <b>${whole(splash)}</b> ${others}` : ""}`,
    burn && `Mais <b>${whole(burn)}</b> por segundo${burnSplash ? `, <b>${whole(burnSplash)}</b> ${others}` : ""}, ${time(def.burn!.seconds)}`,
    execute && `Dano ×${decimal(execute.times)} abaixo de ${share(execute.below)} da vida`,
    stun && `Atordoa ${stun.all ? "o grupo do alvo" : "o alvo"} por ${time(stunned)}, chefes e boss pela metade`,
    slow && lasting(slow, (part) => `Monstros batem ${part} menos`),
    teamGuard && lasting(teamGuard, (part) => `Time recebe ${part} menos dano`),
    ownGuard && lasting(ownGuard, (part) => `Recebe ${part} menos dano`),
    ownDamage && lasting(ownDamage, (part) => `Causa ${part} mais dano`),
    ownHaste && lasting(ownHaste, (part) => `Atira ${part} mais rápido`),
    immune && `Imune por ${time(immune)}`,
    healAll && `Cura <b>${whole(healAll)}</b> de vida de cada um`,
    healOne && `Cura <b>${whole(healOne)}</b> de vida de um herói`,
    drain && `Devolve ${percent(drain * strength)} da vida de cada um do time`,
    revive && `Volta com <b>${whole(revive)}</b> de vida`,
    cost && `Custa ${share(cost)} da própria vida`,
    ...paceFacts({ cooldown, cast }),
  ].filter((fact): fact is string => Boolean(fact));
}

/** O que a passiva vale com o nível e a maestria do herói. */
function passiveFacts(id: PassiveId, { level, skills }: Fighter): string[] {
  const { lastStand, blessing, manaShield, regen, drain, steal, bossDamage } = passiveAt(id, level, Math.max(...PASSIVES[id].skills.map((skill) => skills[skill] ?? 0)));
  return [
    lastStand && `Abaixo de ${share(lastStand.below)} da vida, recebe ${percent(lastStand.guard)} menos dano`,
    blessing && `Time causa ${percent(blessing.damage)} mais dano e recebe ${percent(blessing.guard)} menos`,
    manaShield && `Acima de ${share(manaShield.above)} da vida, recebe ${percent(manaShield.guard)} menos dano`,
    regen && `Recupera ${fine(regen)} da vida por segundo`,
    drain && `Devolve ${fine(drain)} da vida por segundo ao mais ferido`,
    steal && `Cada flecha recupera ${fine(steal)} da vida dele`,
    bossDamage && `Causa ${percent(bossDamage)} mais dano em chefes e no boss`,
  ].filter((fact): fact is string => Boolean(fact));
}

type SwapTime = ReturnType<typeof swapTime>;
const SWAP_NOTES: Readonly<Record<SwapTime, readonly string[]>> = {
  now: [],
  wave: ["A troca vale na próxima onda", "Quem entra começa recarregando"],
  never: ["Na luta com chefe não dá para trocar"],
};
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

/** A ficha da habilidade: a mesma na aba Heróis e no balão da Caçada. */
function abilitySheet(id: ChoiceId, fighter?: Fighter): string {
  const { name, about } = choiceInfo(id);
  return `<div class="row apart"><b>${name}</b>${kindTag(id)}</div>
      <small>${about}</small>${factsLine(factsOf(id, fighter))}`;
}

/** O balão da habilidade no quadro do herói. */
export function abilityCard(hero: Hero, id: ChoiceId, time: SwapTime): string {
  const carried = chosenAbilities(hero).includes(id);
  return `<div class="piece-head">${abilityIcon(id)}<div>${abilitySheet(id, toFighter(hero))}</div></div>
    ${tags(...(time === "never" ? [] : [carried ? "Clique nela e na que entra no lugar" : "Clique nela e na que sai"]), ...SWAP_NOTES[time])}`;
}

/** Um botão por lugar. O ligado mostra onde a habilidade está. */
const slotButtons = (hero: Hero, id: ChoiceId, time: SwapTime): string => Array.from({ length: ABILITY_SLOTS }, (_, slot) => {
  const chosen = chosenAbilities(hero), on = chosen[slot] === id;
  const { name } = choiceInfo(id);
  const label = on ? `${name} está no lugar ${slot + 1}` : `Usar ${name} no lugar ${slot + 1}, que hoje é de ${choiceInfo(chosen[slot]).name}`;
  return toggle(on, String(slot + 1), `ability-${id}-${slot}`, "ability", `data-cls="${hero.cls}" data-ability="${id}" data-slot="${slot}" aria-label="${label}" title="${label}"`, { size: "small", off: time === "never" });
}).join("");

/** Sem herói (quem ainda não chegou, ou a escolha do primeiro), só o que ela faz e o ritmo. `time`: quando a troca dele vale. */
export function abilityList(cls: ClassId, hero?: Hero, time: SwapTime = "now"): string {
  const fighter = hero && toFighter(hero);
  return `${time === "now" ? "" : tags(...SWAP_NOTES[time])}<ul class="abilities">${choicesOf(cls).map((id) => {
    const { name } = choiceInfo(id);
    return `<li class="${hero && chosenAbilities(hero).includes(id) ? "on" : ""}">${abilityIcon(id)}<div>${abilitySheet(id, fighter)}</div>${hero ? `<div class="use rail" role="group" aria-label="Lugar de ${name}">${slotButtons(hero, id, time)}</div>` : ""}</li>`;
  }).join("")}</ul>`;
}

/** Troca a habilidade de um lugar. Se ela já está no outro, as duas trocam. */
export async function useAbility(store: Store, { cls, ability, slot }: DOMStringMap): Promise<void> {
  const hero = heroIn(store.view!, cls as ClassId)!;
  const id = ability as ChoiceId, place = Number(slot);
  const old = chosenAbilities(hero)[place];
  if (old === id) return;
  const waits = swapTime(store.view!, hero.cls) === "wave";
  if (await send(store, "/ability", { cls, slot: place, ability: id })) say(`${CLASSES[hero.cls].name}${waits ? ", na próxima onda," : ""} usa ${choiceInfo(id).name} no lugar ${place + 1}, onde estava ${choiceInfo(old).name}.`, "good");
}

/** A primeira habilidade clicada no quadro do herói, à espera da que troca com ela. */
let picked: { cls: ClassId; id: ChoiceId } | null = null;
export const isPicked = (cls: ClassId, id: ChoiceId): boolean => picked?.cls === cls && picked.id === id;
export function resetPick(): void {
  picked = null;
}

/** Dois cliques trocam duas habilidades de lugar. Entre duas que ficaram de fora não há troca: a última clicada vale. */
export async function pickAbility(store: Store, { cls, ability }: DOMStringMap): Promise<void> {
  const last = picked, next = { cls: cls as ClassId, id: ability as ChoiceId };
  picked = null;
  if (swapTime(store.view!, next.cls) === "never") return say("Na luta com chefe não dá para trocar de habilidade.", "bad");
  if (last?.cls === next.cls && last.id === next.id) return;
  const chosen = chosenAbilities(heroIn(store.view!, next.cls)!);
  const [from, to] = [last?.cls === next.cls ? chosen.indexOf(last.id) : -1, chosen.indexOf(next.id)];
  if (last?.cls !== next.cls || (from < 0 && to < 0)) {
    picked = next;
    return;
  }
  await useAbility(store, from < 0 ? { cls, ability: last.id, slot: String(to) } : { cls, ability, slot: String(from) });
}
