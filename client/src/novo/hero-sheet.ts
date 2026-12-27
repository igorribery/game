// O herói escolhido: XP, boneco com os 8 lugares, números, peça escolhida e lugar no time.
import { bestSkill, damage, life, matchup, xpToNext } from "../../../shared/balance.js";
import { CLASSES, EMPTY_POWER, MAX_TEAM, PIECES, placeName, SKILLS, slotAt, type ClassId, type Kind, type Place, type Tier } from "../../../shared/catalog.js";
import { foeOf, huntById } from "../../../shared/dungeons.js";
import { bestLevel, toFighter, type Hero } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { arrivalNote, canCall, guards, ROLES } from "./classes.js";
import { factor, whole } from "./format.js";
import { equipButton, takeOffButton } from "./gear.js";
import { figure } from "./icons.js";
import { pieceStats } from "./piece-info.js";
import { DOLL } from "./pieces.js";
import { emptySlot, stillSlot, wornSlot } from "./slots.js";
import { bar, bestButton, elementIcon, elementTag, tierName } from "./ui.js";

/** Um lugar do boneco ou uma peça guardada. */
export type Picked = { place: Place } | { kind: Kind; tier: Tier };

export const heroXp = ({ xp, level }: Hero): string =>
  `<div class="row apart"><small class="mut">XP</small><small>${whole(xp)} de ${whole(xpToNext(level))}</small></div>${bar(xp / xpToNext(level), "--xp")}`;

export const dollColumn = (hero: Hero, side: keyof typeof DOLL, picked: Picked): string => DOLL[side].map((place) => {
  const label = slotAt(hero.cls, place) === null ? "2 mãos" : placeName(hero.cls, place);
  return `<div>${wornSlot(hero, place, "place" in picked && picked.place === place)}<span aria-hidden="true">${label}</span></div>`;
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

const pieceBox = (slot: string, title: string, body: string, action: string): string =>
  `${slot}<div class="told" tabindex="0" role="group" aria-label="Peça escolhida"><p>${title}</p>${body}</div><div>${action}</div>`;

function wornPiece(hero: Hero, place: Place): string {
  const name = placeName(hero.cls, place);
  const worn = hero.gear[slotAt(hero.cls, place)!];
  if (!worn) {
    return pieceBox(emptySlot(hero.cls, place), `<b>${name}</b>: vazio. Conta como ×${factor(EMPTY_POWER)} e não dá atributos.`, "",
      `<button class="btn sm" data-key="see" data-main data-do="see" data-place="${place}">Ver peças</button>`);
  }
  return pieceBox(stillSlot(worn.kind, worn.tier), pieceTitle(worn.kind, worn.tier), pieceStats(worn.kind, worn.tier), takeOffButton(hero.cls, place));
}
const pieceTitle = (kind: Kind, tier: Tier): string => `<b>${PIECES[kind].name}</b> ${tierName(tier)} · nível ${PIECES[kind].level}`;

/** A peça vestida ou, vinda da grade, a comparação dela com a que está em uso. */
export function pickedPiece(view: GameView, hero: Hero | undefined, picked: Picked): string {
  if ("place" in picked) return hero ? wornPiece(hero, picked.place) : "";
  const { kind, tier } = picked;
  return pieceBox(stillSlot(kind, tier), pieceTitle(kind, tier), pieceStats(kind, tier, hero), equipButton(view, kind, tier));
}

/** Entrar no time, sair ou trocar de lugar com alguém. */
export function teamButtons({ team }: GameView, { cls }: Hero): string {
  const inside = team.includes(cls), alone = inside && team.length === 1;
  const label = inside ? "Tirar do time" : team.length < MAX_TEAM ? "Levar" : "Levar no lugar de…";
  return `<button class="btn" data-key="team" data-do="team" data-cls="${cls}" ${alone ? 'disabled aria-describedby="team-why"' : ""}>${label}</button>
    ${alone ? '<small class="mut" id="team-why">O time precisa de 1 herói</small>' : ""}${bestButton()}`;
}
export const callButton = (view: GameView, cls: ClassId): string => canCall(view)
  ? `<button class="btn go" data-key="unlock" data-do="unlock" data-cls="${cls}">Chamar ${CLASSES[cls].name}</button>`
  : `<p>${arrivalNote(view)}. O seu mais forte está no ${bestLevel(view)}.</p>`;
