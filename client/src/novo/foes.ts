// O que a tela diz dos monstros: o multiplicador escrito e o cenário.
import type { HuntId } from "../../../shared/dungeons.js";
import { decimal } from "./format.js";
import { cardOf } from "./stages.js";

export const times = (value: number): string => `×${decimal(value)}`;

/** Cenário da luta como fundo de cartão. */
export const backdrop = (id: HuntId): string => `background-image:url(${cardOf(id)})`;
