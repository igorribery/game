// O herói escolhido: XP, boneco com os 8 lugares, números e lugar no time.
import { bestSkill, damage, life, matchup, xpToNext } from "../../../shared/balance.js";
import { CLASSES, MAX_TEAM, placeName, SKILLS, slotAt, type ClassId } from "../../../shared/catalog.js";
import { foeOf, huntById } from "../../../shared/dungeons.js";
import { bestLevel, toFighter, type Hero } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import type { Chosen } from "./bag-piece.js";
import { arrivalNote, canCall, guards, ROLES } from "./classes.js";
import { whole } from "./format.js";
import { figure } from "./icons.js";
import { DOLL } from "./pieces.js";
import { wornSlot } from "./slots.js";
import { bar, elementIcon, elementTag } from "./ui.js";

export const heroXp = ({ xp, level }: Hero): string =>
  `<div class="row apart"><small><b>Nível ${level}</b> <span class="mut">· XP</span></small><small>${whole(xp)} de ${whole(xpToNext(level))}</small></div>${bar(xp / xpToNext(level), "--xp")}`;

export const dollColumn = (hero: Hero, side: keyof typeof DOLL, chosen: Chosen | null): string => DOLL[side].map((place) => {
  const label = slotAt(hero.cls, place) === null ? "2 mãos" : placeName(hero.cls, place);
  return `<div>${wornSlot(hero, place, chosen !== null && "place" in chosen && chosen.place === place)}<span aria-hidden="true">${label}</span></div>`;
}).join("");

/** Quem ainda não chegou aparece como silhueta. */
export const dollBody = (cls: ClassId, present: boolean): string => `<span class="${present ? "" : "shade"}">${figure(cls, null, "stand")}</span>`;

const number = (label: string, value: string): string => `<div><small class="mut">${label}</small><b>${value}</b></div>`;

/** O golpe que o herói usa na ala atual, e como o monstro reage a ele. */
export function heroNumbers(hero: Hero, view: GameView): string {
  const foe = foeOf(huntById(view.hunt.id), view.hunt.floor);
  const fighter = toFighter(hero);
  const id = bestSkill(fighter, foe);
  const { element, name } = SKILLS[id];
  const edge = matchup(element!, foe);
  const label = edge > 1 ? "Dano, na fraqueza" : edge === 0 ? "Dano, imune" : edge < 1 ? "Dano, resiste" : "Dano";
  return `${number(label, whole(damage(fighter, foe)))}${number("Vida", whole(life(fighter)))}${number("Usa", `${elementIcon(element!)} ${name}`)}${number("Protege de", elementTag(guards(hero.cls)))}`;
}
export const absentNumbers = (cls: ClassId): string => `<p>${ROLES[cls]} Protege o time de ${elementTag(guards(cls))}.</p>`;

/** Entrar no time, sair ou trocar de lugar com alguém. */
export function teamButtons({ team }: GameView, { cls }: Hero): string {
  const inside = team.includes(cls), alone = inside && team.length === 1;
  const label = inside ? "Tirar do time" : team.length < MAX_TEAM ? "Levar" : "Levar no lugar de…";
  return `<button class="btn" data-key="team" data-do="team" data-cls="${cls}" ${alone ? 'disabled aria-describedby="team-why"' : ""}>${label}</button>
    ${alone ? '<small class="mut" id="team-why">O time precisa de 1 herói</small>' : ""}`;
}
export const callButton = (view: GameView, cls: ClassId): string => canCall(view)
  ? `<button class="btn go" data-key="unlock" data-do="unlock" data-cls="${cls}">Chamar ${CLASSES[cls].name}</button>`
  : `<p>${arrivalNote(view)}. O seu mais forte está no ${bestLevel(view)}.</p>`;
