// As ondas de cada andar: quantas são e quem vem em cada uma. O mesmo andar tem sempre as mesmas ondas.
import { step } from "./rng.js";

/** O que cada monstro faz na luta. */
/** "captain" fecha cada andar; "boss" é o do fim da masmorra. */
export type Role = "common" | "small" | "brute" | "shooter" | "caster" | "captain" | "boss";
/** Quem luta sozinho e é grande: atordoa pela metade, ataca em área e sofre o bônus contra chefes. */
export const isChief = (role: Role): boolean => role === "captain" || role === "boss";

/** Quem ataca de longe fica atrás e forma o outro grupo da onda. */
export const isRanged = (role: Role): boolean => role === "shooter" || role === "caster";

export interface RoleDef {
  name: string;
  about: string;
  /** Vida e ataque, em monstros comuns. */
  hp: number;
  atk: number;
  /** Quantos monstros comuns ele vale em XP, ouro e material. */
  worth: number;
}

export const ROLES: Readonly<Record<Role, RoleDef>> = {
  common: { name: "Comum", about: "Bate em quem está na frente.", hp: 1, atk: 1, worth: 1 },
  small: { name: "Filhote", about: "Fraco sozinho, mas vem em bando.", hp: 0.5, atk: 0.5, worth: 0.5 },
  brute: { name: "Bruto", about: "Aguenta mais e bate mais forte em quem está na frente.", hp: 2.2, atk: 1.4, worth: 1.5 },
  shooter: { name: "Atirador", about: "Fica atrás e atira em quem está na retaguarda.", hp: 0.8, atk: 1, worth: 1 },
  caster: { name: "Conjurador", about: "Enquanto vive, a onda ataca o time inteiro em área.", hp: 1, atk: 1, worth: 1 },
  captain: { name: "Chefe", about: "Espera sozinho no fim de cada andar.", hp: 6, atk: 4, worth: 6 },
  boss: { name: "Boss", about: "Espera no fim da masmorra, e só se abre com a chave dela.", hp: 20, atk: 1.6, worth: 0 },
};

export type Wave = readonly Role[];
/** Luta do chefe em qualquer andar, para quem não quer saber quantas ondas ele tem. */
export const CAPTAIN_STAGE = 99;
/** A luta do boss, que não faz parte de nenhum andar. */
export const BOSS_STAGE = 100;
const CAPTAIN_FIGHT: Wave = ["captain"];
const BOSS_FIGHT: Wave = ["boss"];

const C = "common", S = "small", B = "brute", T = "shooter", M = "caster";
/** Formações, pelo quanto valem. Quem bate de perto vem na frente. */
const FORMATIONS: Readonly<Record<string, readonly Wave[]>> = {
  "2.5": [[C, C, S], [B, S, S], [C, S, S, S], [S, S, S, S, S], [C, S, T], [S, S, S, T], [C, S, M], [S, S, S, M]],
  "3": [[C, C, C], [C, C, S, S], [B, S, S, S], [S, S, S, S, S, S], [C, C, T], [B, S, T], [C, T, T], [S, S, S, S, T], [C, C, M], [B, S, M], [C, T, M]],
  "3.5": [[B, C, C], [B, C, S, S], [C, S, S, S, S, S], [B, C, T], [C, C, S, T], [S, S, S, T, T], [B, C, M], [C, S, S, S, M], [C, S, T, M]],
  "4": [[B, B, C], [B, C, C, S], [C, C, T, T], [B, S, S, S, T], [C, C, C, M], [B, S, S, S, M], [S, S, S, S, T, M]],
};
/** Quanto vale cada onda do andar. Menos ondas, grupos maiores: o esforço do andar fica quase igual. */
const PLANS: readonly (readonly number[])[] = [
  [3, 3.5, 3.5, 4],
  [2.5, 3, 3, 3, 3.5],
  [2.5, 2.5, 2.5, 2.5, 3, 3],
];
/** Até este andar as ondas são calmas: grupos menores, sem brutos e com um atirador, no máximo. O jogador novo ainda está aprendendo. */
export const CALM_FLOORS = 8;
const CALM_PLANS = PLANS.slice(1);
const isCalm = (wave: Wave): boolean => !wave.includes(B) && wave.filter((role) => role === T).length < 2;
/** Embaralha a semente, para andares vizinhos não se parecerem. */
const seedOf = (floor: number, pattern: number): number => Math.imul(floor * 131 + pattern, 2654435761) >>> 0;

const plans = new Map<number, readonly Wave[]>();

/** As ondas do andar, sem o chefe. `pattern` muda de masmorra para masmorra; sem conjuradores, nada ataca em área. */
export function wavesOf(floor: number, pattern = 0, casters = true, calm = floor <= CALM_FLOORS): readonly Wave[] {
  const key = ((floor * 64 + pattern) * 2 + Number(casters)) * 2 + Number(calm);
  let plan = plans.get(key);
  if (!plan) plans.set(key, (plan = draw(floor, pattern, casters, calm)));
  return plan;
}

function draw(floor: number, pattern: number, casters: boolean, calm: boolean): Wave[] {
  let { seed } = step(seedOf(floor, pattern));
  const pick = <T>(options: readonly T[]): T => {
    const next = step(seed);
    seed = next.seed;
    return options[Math.floor(next.value * options.length)];
  };
  const worths = pick(calm ? CALM_PLANS : PLANS);
  // Todo andar tem ao menos uma onda com atirador e, onde há conjuradores, uma com eles.
  const shooterAt = pick(worths.map((_, i) => i));
  const casterAt = casters ? pick(worths.map((_, i) => i).filter((i) => i !== shooterAt)) : -1;
  const waves: Wave[] = [];
  // As ondas com exigência escolhem primeiro, para nunca faltar formação.
  const order = [shooterAt, casterAt, ...worths.map((_, i) => i).filter((i) => i !== shooterAt && i !== casterAt)].filter((i) => i >= 0);
  for (const i of order) {
    waves[i] = pick(FORMATIONS[worths[i]].filter((wave) => !waves.includes(wave) && (casters || !wave.includes(M))
      && (!calm || isCalm(wave))
      && (i !== shooterAt || wave.includes(T)) && (i !== casterAt || wave.includes(M))));
  }
  return waves;
}

/** Quem luta na etapa `stage` do andar: uma onda ou, depois da última, o chefe. */
export const waveAt = (floor: number, stage: number, pattern?: number, casters?: boolean, calm?: boolean): Wave =>
  stage === BOSS_STAGE ? BOSS_FIGHT : wavesOf(floor, pattern, casters, calm)[stage] ?? CAPTAIN_FIGHT;
export const worthOf = (wave: Wave): number => wave.reduce((sum, role) => sum + ROLES[role].worth, 0);
