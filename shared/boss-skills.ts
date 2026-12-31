// O que os bosses fazem além de bater. São iguais para todos: muda quais cada um tem e quanto duram.
// Nenhuma fere sozinha: elas quebram o ritmo do time e deixam a luta mais longa, não mais mortal.
import type { Element } from "./catalog.js";

export type BossSkillId = "stun" | "silence" | "push" | "summon";

export interface BossSkillDef {
  name: string;
  about: string;
  /** Segundos no boss mais fraco e no mais forte. No empurrão, é a corrida de volta de um herói de passo comum. */
  seconds: readonly [number, number];
}

export const BOSS_SKILLS: Readonly<Record<BossSkillId, BossSkillDef>> = {
  stun: { name: "Rugido Atordoante", about: "O time inteiro fica atordoado", seconds: [3, 5] },
  silence: { name: "Voz do Silêncio", about: "O time só usa golpes comuns", seconds: [10, 20] },
  push: { name: "Impacto Colossal", about: "Joga o time para trás", seconds: [2.2, 2.2] },
  summon: { name: "Chamado da Horda", about: "Traz monstros para a luta", seconds: [0, 0] },
};

/** O que faz de um monstro um boss. */
export interface BossKit {
  /** Na ordem em que ele as usa, sempre em roda. */
  skills: readonly BossSkillId[];
  /** De 0 (o mais fraco) a 1: decide quanto duram. */
  might: number;
  /** Vida e ataque, em bosses de masmorra. */
  hp: number;
  atk: number;
}

/** Primeira habilidade da luta e o intervalo entre uma e outra. */
export const SKILL_FIRST = 8;
export const SKILL_EVERY = 13;
/** Quantos vêm em cada chamado, e quantos chamados cabem em uma luta: sem fim, um time fraco nunca chegaria ao boss. */
export const SUMMONED = 3;
export const MAX_SUMMONS = 4;

/** Passado este tempo, o golpe do boss cresce sem parar: um time que só se cura não segura a luta por horas. */
export const FURY = { after: 300, every: 20 };
export const furyAt = (seconds: number): number => 1 + Math.max(0, seconds - FURY.after) / FURY.every;

export const secondsOf = (id: BossSkillId, might: number): number => {
  const [least, most] = BOSS_SKILLS[id].seconds;
  return least + (most - least) * might;
};

/** As duas de cada elemento. Os Chefes somam uma terceira, e o Final Lord tem todas. */
export const ELEMENT_SKILLS: Readonly<Record<Element, readonly BossSkillId[]>> = {
  fisico: ["stun", "push"],
  fogo: ["summon", "push"],
  gelo: ["stun", "silence"],
  raio: ["push", "silence"],
  terra: ["summon", "stun"],
  luz: ["silence", "push"],
  trevas: ["summon", "silence"],
};
