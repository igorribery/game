// Quanto do golpe de cada elemento entra em cada monstro, no estilo do Tibia: o elemento dele dá a base e a espécie ajusta.
import type { Element } from "./catalog.js";
import type { MonsterId } from "./dungeons.js";

/** 1 é o golpe inteiro, 0 é imune. */
export type Defenses = Readonly<Record<Element, number>>;

/** Fora a imunidade, nada entra com menos que isto nem com mais que isto. */
export const LEAST_TAKEN = 85;
export const MOST_TAKEN = 120;
/** A exceção: a Luz contra as Trevas é a maior fraqueza do jogo. */
export const LIGHT_ON_DARK = 125;

/** Em %. Cada linha tem um 0 (o próprio elemento) e uma fraqueza maior que as outras. O físico só resiste: Guerreiro e Besteiro não têm outro golpe. */
const BY_ELEMENT: Readonly<Record<Element, Defenses>> = {
  fisico: { fisico: 90, fogo: 105, gelo: 95, raio: 115, terra: 95, luz: 95, trevas: 105 },
  fogo: { fisico: 95, fogo: 0, gelo: 120, raio: 95, terra: 90, luz: 95, trevas: 105 },
  gelo: { fisico: 100, fogo: 120, gelo: 0, raio: 105, terra: 95, luz: 95, trevas: 90 },
  raio: { fisico: 95, fogo: 95, gelo: 90, raio: 0, terra: 120, luz: 95, trevas: 105 },
  terra: { fisico: 95, fogo: 105, gelo: 95, raio: 115, terra: 0, luz: 95, trevas: 90 },
  luz: { fisico: 95, fogo: 90, gelo: 105, raio: 95, terra: 100, luz: 0, trevas: 120 },
  trevas: { fisico: 95, fogo: 105, gelo: 90, raio: 100, terra: 90, luz: LIGHT_ON_DARK, trevas: 0 },
};

/** O que a espécie soma à base, em pontos de %. */
const BY_MONSTER: Readonly<Record<MonsterId, Partial<Defenses>>> = {
  rat: { fisico: 5, fogo: 5, terra: -5 },
  bug: { fisico: -5, fogo: 5, gelo: 5 },
  rotworm: { fogo: 5, gelo: 5, terra: -5 },
  skeleton: { fisico: -5, luz: 5, gelo: -5, trevas: -5 },
  troll: { fisico: 5, fogo: 5, gelo: -5 },
  orc: { raio: 5, terra: -5, luz: 5 },
  cyclops: { fisico: -5, raio: 5, terra: -5, trevas: 5 },
  minotaur: { fisico: -5, gelo: 5, terra: 5, luz: -5 },
  dragon: { fisico: -5, fogo: -5, gelo: 5, terra: -5 },
  demon: { fogo: -10, gelo: 5, luz: 5, trevas: -5 },
  hydra: { fogo: 5, raio: 5, gelo: -5, terra: -5 },
  titan: { fisico: -5, trevas: 5, luz: -5, fogo: -5 },
};

const LIST = Object.keys(BY_ELEMENT) as Element[];

export function defensesOf(monster: MonsterId, element: Element): Defenses {
  const base = BY_ELEMENT[element], shift = BY_MONSTER[monster];
  const part = (attack: Element): number => {
    // A imunidade e a Luz contra as Trevas são iguais em todas as espécies.
    if (base[attack] === 0 || base[attack] === LIGHT_ON_DARK) return base[attack] / 100;
    return Math.min(MOST_TAKEN, Math.max(LEAST_TAKEN, base[attack] + (shift[attack] ?? 0))) / 100;
  };
  return Object.fromEntries(LIST.map((attack) => [attack, part(attack)])) as Record<Element, number>;
}

/** O elemento que mais fere. */
export const weaknessOf = (takes: Defenses): Element => LIST.reduce((best, element) => (takes[element] > takes[best] ? element : best));
