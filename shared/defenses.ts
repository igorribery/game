// Quanto do golpe de cada elemento entra em cada monstro, no estilo do Tibia: o elemento dele dá a base e a espécie ajusta.
import type { Element } from "./catalog.js";
import type { BossId, MonsterId } from "./dungeons.js";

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

/** Uma por masmorra refeita: as três espécies dela levam o mesmo dano, porque a luta usa a proteção da ala. */
const GLACIER: Partial<Defenses> = { raio: 5, luz: 5, trevas: -5 };
const ROOTS: Partial<Defenses> = { fogo: 5, gelo: 5, terra: -5 };
const BURROW: Partial<Defenses> = { fisico: -5, fogo: 5, gelo: 5 };
const CELLAR: Partial<Defenses> = { fisico: 5, fogo: 5, terra: -5 };
const CRYPT: Partial<Defenses> = { fogo: 5, terra: 5 };
const SEWER: Partial<Defenses> = { fisico: 5, fogo: 5, luz: -5 };
const NEST: Partial<Defenses> = { raio: 5, terra: 5, trevas: -5 };
const OSSUARY: Partial<Defenses> = { fisico: -5, luz: 5, gelo: -5, trevas: -5 };
const MINE: Partial<Defenses> = { fisico: -5, gelo: 5 };
const SWAMP: Partial<Defenses> = { fisico: 5, fogo: 5, gelo: 5, trevas: -5 };
const CAVE: Partial<Defenses> = { fisico: 5, fogo: 5, gelo: -5 };
const CHAPEL: Partial<Defenses> = { fisico: -5, terra: 5, gelo: -5 };
const QUARRY: Partial<Defenses> = { fisico: -5, fogo: -5, trevas: 5 };
const CAMP: Partial<Defenses> = { raio: 5, terra: -5, luz: 5 };
const PASS: Partial<Defenses> = { fisico: -5, terra: 5, trevas: 5 };
const CATACOMBS: Partial<Defenses> = { fisico: 5, fogo: -5, raio: 5 };
const MAZE: Partial<Defenses> = { fisico: -5, gelo: 5, terra: 5, luz: -5 };
const FORGE: Partial<Defenses> = { fisico: -5, raio: 5, trevas: -5 };
const ARENA: Partial<Defenses> = { fisico: -5, raio: 5, terra: -5, trevas: 5 };
const TOWER: Partial<Defenses> = { fisico: -5, fogo: 5, gelo: 5 };
const HOARD: Partial<Defenses> = { fisico: -5, raio: 5, trevas: 5 };
const RAVINE: Partial<Defenses> = { fisico: -5, raio: -5, trevas: 5 };
const LAIR: Partial<Defenses> = { fisico: -5, fogo: -5, gelo: 5, terra: -5 };
const SHRINE: Partial<Defenses> = { fisico: -5, fogo: -5, gelo: 5 };
const VAULT: Partial<Defenses> = { fisico: -5, fogo: 5, gelo: -5 };
const ABYSS: Partial<Defenses> = { fogo: -10, gelo: 5, luz: 5, trevas: -5 };
const PEAK: Partial<Defenses> = { raio: -5, gelo: -5, terra: 5 };
const THRONE: Partial<Defenses> = { fisico: -5, luz: 5, trevas: -5 };
const CITY: Partial<Defenses> = { fisico: -5, fogo: -5, gelo: 5 };
const CRATER: Partial<Defenses> = { fisico: -5, terra: -5, luz: -5, trevas: 5 };
const TEMPLE: Partial<Defenses> = { fogo: 5, raio: 5, gelo: -5, terra: -5 };
const CATHEDRAL: Partial<Defenses> = { fisico: 5, gelo: -5, raio: -5 };
const TITANS: Partial<Defenses> = { fisico: -5, trevas: 5, luz: -5, fogo: -5 };
const SEA: Partial<Defenses> = { fisico: -10, terra: -10, trevas: -5 };
const GROVE: Partial<Defenses> = { fisico: -5, fogo: 5, terra: -5 };
const PALACE: Partial<Defenses> = { fisico: -5, fogo: -5, raio: 5 };

/** O que a espécie soma à base, em pontos de %. */
const BY_MONSTER: Readonly<Record<Exclude<MonsterId, BossId>, Partial<Defenses>>> = {
  rat: CELLAR, bug: BURROW, rotworm: ROOTS, skeleton: OSSUARY, troll: CAVE, orc: CAMP,
  centipede: ROOTS, giantMole: ROOTS, firefly: BURROW, lunaMoth: BURROW, cockroach: CELLAR, thief: CELLAR,
  zombie: CRYPT, bat: CRYPT, wraith: CRYPT, sparkToad: SEWER, electricSlime: SEWER, electricEel: SEWER,
  fireAnt: NEST, emberWasp: NEST, salamander: NEST, boneHound: OSSUARY, boneArcher: OSSUARY, blindCrawler: MINE,
  cursedMiner: MINE, shadowSpider: MINE, cobra: SWAMP, crocodile: SWAMP, swampWitch: SWAMP, caveBear: CAVE,
  spearTroll: CAVE, acolyte: CHAPEL, wisp: CHAPEL, livingStatue: CHAPEL, thunderRam: QUARRY, thunderHarpy: QUARRY,
  quartzGolem: QUARRY, hellhound: CAMP, orcShaman: CAMP, iceBarbarian: PASS, yeti: PASS, mammoth: PASS,
  ghoul: CATACOMBS, necromancer: CATACOMBS, vampire: CATACOMBS, wolf: GLACIER, lynx: GLACIER, iceSpirit: GLACIER,
  minotaur: MAZE, cyclops: ARENA, dragon: LAIR, demon: ABYSS, hydra: TEMPLE, titan: TITANS,
  carnivorousPlant: MAZE, gorgon: MAZE, forgeDwarf: FORGE, lightElemental: FORGE, goldenGolem: FORGE, lion: ARENA,
  gladiator: ARENA, griffin: TOWER, gargoyle: TOWER, stormMage: TOWER, drownedPirate: HOARD, triton: HOARD,
  abyssCrab: HOARD, drake: RAVINE, magmaScorpion: RAVINE, ifrit: RAVINE, wyvern: LAIR, basilisk: LAIR,
  fallenAngel: SHRINE, nightmare: SHRINE, corruptPaladin: SHRINE, deathKnight: VAULT, livingArmor: VAULT, royalMummy: VAULT,
  beholder: ABYSS, soulDevourer: ABYSS, solarEagle: PEAK, cloudGiant: PEAK, goldenDragon: PEAK, lightningGuard: THRONE,
  chimera: THRONE, royalSorcerer: THRONE, giantScarab: CITY, sandGolem: CITY, sphinx: CITY, phoenix: CRATER,
  ashLord: CRATER, magmaDragon: CRATER, nagaWarrior: TEMPLE, ancientTurtle: TEMPLE, crystalKnight: CATHEDRAL, stainedGolem: CATHEDRAL,
  glassSeraph: CATHEDRAL, bronzeColossus: TITANS, behemoth: TITANS, stormElemental: SEA, kraken: SEA, leviathan: SEA,
  wendigo: GROVE, darkEnt: GROVE, shadowWorm: GROVE, sunLion: PALACE, sunHerald: PALACE, sunGuardian: PALACE,
};

const LIST = Object.keys(BY_ELEMENT) as Element[];

export function defensesOf(monster: MonsterId, element: Element): Defenses {
  const base = BY_ELEMENT[element], shift = BY_MONSTER[monster as Exclude<MonsterId, BossId>] ?? {}; // os chefes têm a tabela deles em bosses.ts
  const part = (attack: Element): number => {
    // A imunidade e a Luz contra as Trevas são iguais em todas as espécies.
    if (base[attack] === 0 || base[attack] === LIGHT_ON_DARK) return base[attack] / 100;
    return Math.min(MOST_TAKEN, Math.max(LEAST_TAKEN, base[attack] + (shift[attack] ?? 0))) / 100;
  };
  return Object.fromEntries(LIST.map((attack) => [attack, part(attack)])) as Record<Element, number>;
}

/** O elemento que mais fere. */
export const weaknessOf = (takes: Defenses): Element => LIST.reduce((best, element) => (takes[element] > takes[best] ? element : best));
