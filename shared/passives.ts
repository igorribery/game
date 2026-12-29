// Passivas: uma por vocação. Entra na escolha com as habilidades: só vale para quem a leva, e ocupa um dos lugares.
// Só o Sacerdote fortalece o time. As outras valem para o próprio herói ou enfraquecem os monstros.
// Os números daqui são tetos: quanto deles vale vem do nível e da maestria do herói, em `passiveAt` (balance.ts).
import type { ClassId, SkillId } from "./catalog.js";

export type PassiveId = "lastStand" | "blessing" | "manaShield" | "livingBark" | "vampiricTouch" | "barbedTips" | "bossHunt";

export interface PassiveDef {
  name: string;
  about: string;
  cls: ClassId;
  /** A maestria que a fortalece. Com mais de uma, conta a mais alta. */
  skills: readonly SkillId[];
  /** Com menos vida que `below`, ele recebe menos dano. */
  lastStand?: { below: number; guard: number };
  /** O que o time ganha. */
  blessing?: { damage: number; guard: number };
  /** Com mais vida que `above`, ele recebe menos dano. */
  manaShield?: { above: number; guard: number };
  /** Parte da vida que ele recupera por segundo. */
  regen?: number;
  /** Parte da vida que ele devolve ao mais ferido por segundo. */
  drain?: number;
  /** Os monstros batem menos e recebem mais dano. */
  slow?: number;
  armorBreak?: number;
  /** Dano a mais que ele causa no chefe. */
  bossDamage?: number;
}

export const PASSIVES: Readonly<Record<PassiveId, PassiveDef>> = {
  lastStand: { name: "Última Defesa", about: "Ferido, ele aguenta mais.", cls: "warrior", skills: ["defense"], lastStand: { below: 0.5, guard: 0.4 } },
  blessing: { name: "Bênção", about: "Fortalece o time inteiro, um pouco.", cls: "priest", skills: ["blessing"], blessing: { damage: 0.2, guard: 0.2 } },
  manaShield: { name: "Escudo de Mana", about: "Enquanto ele está bem, a mana segura boa parte dos golpes.", cls: "mage", skills: ["fire", "lightning"], manaShield: { above: 0.5, guard: 0.65 } },
  livingBark: { name: "Casca Viva", about: "Recupera a própria vida sem parar.", cls: "druid", skills: ["earth"], regen: 0.0067 },
  vampiricTouch: { name: "Toque Vampírico", about: "Rouba vida dos monstros para o mais ferido.", cls: "warlock", skills: ["lifesteal"], drain: 0.015 },
  barbedTips: { name: "Pontas Farpadas", about: "As flechas deixam os monstros lentos e rasgam a armadura.", cls: "archer", skills: ["bow"], slow: 0.13, armorBreak: 0.105 },
  bossHunt: { name: "Caça ao Chefe", about: "Bate muito mais forte em capitães e no boss.", cls: "arbalist", skills: ["crossbow"], bossDamage: 0.53 },
};
