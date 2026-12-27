// Passivas: uma por vocação, sempre ativa, sem ocupar lugar de habilidade.
// Só o Sacerdote fortalece o time. As outras valem para o próprio herói ou enfraquecem os monstros.
import type { ClassId } from "./catalog.js";

export interface PassiveDef {
  name: string;
  about: string;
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

export const PASSIVES: Readonly<Record<ClassId, PassiveDef>> = {
  warrior: { name: "Última Defesa", about: "Ferido, ele aguenta mais.", lastStand: { below: 0.5, guard: 0.1 } },
  priest: { name: "Bênção", about: "Fortalece o time inteiro, um pouco.", blessing: { damage: 0.2, guard: 0.2 } },
  mage: { name: "Escudo de Mana", about: "Enquanto ele está bem, a mana segura parte dos golpes.", manaShield: { above: 0.5, guard: 0.3 } },
  druid: { name: "Casca Viva", about: "Recupera a própria vida sem parar.", regen: 0.005 },
  warlock: { name: "Toque Vampírico", about: "Rouba vida dos monstros para o mais ferido.", drain: 0.015 },
  archer: { name: "Pontas Farpadas", about: "As flechas deixam os monstros lentos e rasgam a armadura.", slow: 0.1, armorBreak: 0.08 },
  arbalist: { name: "Caça ao Chefe", about: "Bate mais forte em chefes.", bossDamage: 0.12 },
};
