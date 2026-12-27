// O que a tela diz dos monstros: a que são fracos, o que aguentam e quem protege o time deles.
import { GUARD, matchup } from "../../../shared/balance.js";
import { CLASSES, ELEMENT_RULES, SKILLS, type ClassId, type Element } from "../../../shared/catalog.js";
import { areaName, type HuntId, type WingFoe } from "../../../shared/dungeons.js";
import type { GameView } from "../../../shared/view.js";
import { decimal, percent } from "./format.js";
import { cardOf } from "./stages.js";

export const times = (value: number): string => `×${decimal(value)}`;

/** Cenário da luta como fundo de cartão. */
export const backdrop = (id: HuntId): string => `background-image:url(${cardOf(id)})`;

export interface Guard {
  guardian: ClassId;
  inTeam: boolean;
  owned: boolean;
  /** Quanto o time recebe dos golpes do elemento, com ou sem o guardião. */
  taken: string;
}
export function guardOf(element: Element, { team, heroes }: GameView): Guard {
  const { guardian } = ELEMENT_RULES[element];
  const inTeam = team.includes(guardian);
  return { guardian, inTeam, owned: heroes.some(({ cls }) => cls === guardian), taken: times(inTeam ? GUARD.with : GUARD.without) };
}

/** O que chega a quem está atrás, além dos tiros. */
export const areaNote = ({ monster, element, area }: WingFoe): string =>
  (area ? `Em área: ${areaName(monster)}, ${percent(area)} do ataque (${element === "fisico" ? "armadura" : "defesa elemental"})` : "");

/** O monstro é imune ao próprio elemento. O físico só resiste. */
export const isImmune = (foe: WingFoe): boolean => matchup(foe.resist!, foe) === 0;

/** Quem está no time e não consegue ferir o monstro. */
export const uselessNames = (foe: WingFoe, { team }: GameView): string =>
  team.filter((cls) => CLASSES[cls].skills.every((id) => { const { element } = SKILLS[id]; return !element || !matchup(element, foe); })).map((cls) => CLASSES[cls].name).join(", ");
