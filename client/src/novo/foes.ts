// O que a tela diz dos monstros: quem protege o time deles.
import { GUARD } from "../../../shared/balance.js";
import { ELEMENT_RULES, type ClassId, type Element } from "../../../shared/catalog.js";
import type { HuntId } from "../../../shared/dungeons.js";
import type { GameView } from "../../../shared/view.js";
import { decimal } from "./format.js";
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
