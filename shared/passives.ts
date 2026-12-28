// Passivas: uma por vocação. Entra na escolha com as habilidades: só vale para quem a leva, e ocupa um dos lugares.
// Só o Sacerdote fortalece o time. As outras valem para o próprio herói ou enfraquecem os monstros.
import type { ClassId } from "./catalog.js";

export type PassiveId = "lastStand" | "blessing" | "manaShield" | "livingBark" | "vampiricTouch" | "barbedTips" | "bossHunt";

export interface PassiveDef {
  name: string;
  about: string;
  cls: ClassId;
  /** Com menos vida que `below`, ele recebe menos dano. */
  lastStand?: { below: number; guard: number };
  /** Teto do que o time ganha. A maestria Bênção chega perto dele aos poucos. */
  blessing?: { damage: number; guard: number };
  /** Com mais vida que `above`, ele recebe menos dano. */
  manaShield?: { above: number; guard: number };
  /** Parte da vida que ele recupera por segundo. */
  regen?: number;
  /** Teto da parte da vida que ele devolve ao mais ferido por segundo. A maestria Roubo de Vida chega perto dele aos poucos. */
  drain?: number;
  /** Os monstros batem menos e recebem mais dano. */
  slow?: number;
  armorBreak?: number;
  /** Dano a mais que ele causa no chefe. */
  bossDamage?: number;
}

export const PASSIVES: Readonly<Record<PassiveId, PassiveDef>> = {
  lastStand: { name: "Última Defesa", about: "Ferido, ele aguenta mais.", cls: "warrior", lastStand: { below: 0.5, guard: 0.3 } },
  blessing: { name: "Bênção", about: "Fortalece o time inteiro, um pouco.", cls: "priest", blessing: { damage: 0.2, guard: 0.2 } },
  manaShield: { name: "Escudo de Mana", about: "Enquanto ele está bem, a mana segura metade dos golpes.", cls: "mage", manaShield: { above: 0.5, guard: 0.5 } },
  livingBark: { name: "Casca Viva", about: "Recupera a própria vida sem parar.", cls: "druid", regen: 0.005 },
  vampiricTouch: { name: "Toque Vampírico", about: "Rouba vida dos monstros para o mais ferido.", cls: "warlock", drain: 0.015 },
  barbedTips: { name: "Pontas Farpadas", about: "As flechas deixam os monstros lentos e rasgam a armadura.", cls: "archer", slow: 0.1, armorBreak: 0.08 },
  bossHunt: { name: "Caça ao Chefe", about: "Bate muito mais forte em capitães e no boss.", cls: "arbalist", bossDamage: 0.4 },
};
