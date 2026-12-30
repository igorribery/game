// As masmorras: tipo, nível, materiais, a força dos 10 andares e as alas, que trocam de monstro e de elemento.
import { calmAt, forceOf, strengthAt, type Fighter } from "./balance.js";
import { clearFloor } from "./combat.js";
import { waveAt, wavesOf, type Role, type Wave } from "./waves.js";
import { type Curve, type Element, type Foe, type Rank, type Tier } from "./catalog.js";
import { defensesOf, type Defenses } from "./defenses.js";
import type { MaterialId } from "./materials.js";

export type HuntId =
  | "rotworms"
  | "bugs"
  | "rats"
  | "crypt"
  | "sewer"
  | "emberNest"
  | "glacier"
  | "ossuary"
  | "mine"
  | "swamp"
  | "trolls"
  | "chapel"
  | "quarry"
  | "orcs"
  | "frozenPass"
  | "catacombs"
  | "minotaurs"
  | "lostForge"
  | "arena"
  | "stormTower"
  | "sunkenHoard"
  | "ravine"
  | "dragons"
  | "shrine"
  | "deadKingVault"
  | "abyss"
  | "eternalPeak"
  | "brokenThrone"
  | "buriedCity"
  | "livingCrater"
  | "hydraTemple"
  | "glassCathedral"
  | "titanVault"
  | "stormSea"
  | "frozenRoot"
  | "sunPalace";
export type MonsterId = "rat" | "bug" | "rotworm" | "skeleton" | "troll" | "orc" | "cyclops" | "minotaur" | "dragon" | "demon" | "hydra" | "titan";
export type HuntType = "gold" | "xp" | "items";

export const MONSTERS: Readonly<Record<MonsterId, string>> = {
  rat: "Rato", bug: "Besouro", rotworm: "Verme", skeleton: "Esqueleto", troll: "Troll", orc: "Orc", cyclops: "Ciclope", minotaur: "Minotauro", dragon: "Dragão", demon: "Demônio", hydra: "Hidra", titan: "Titã",
};

/** Força do ataque em área em quem está atrás. Bicho pequeno só ataca em área quando tem elemento. */
const AREA = { small: 0.2, medium: 0.35, large: 0.5 };
const SMALL: readonly MonsterId[] = ["rat", "bug", "rotworm", "troll"];
const LARGE: readonly MonsterId[] = ["dragon", "demon", "hydra", "titan"];
export const areaOf = (monster: MonsterId, element: Element): number =>
  LARGE.includes(monster) ? AREA.large : !SMALL.includes(monster) ? AREA.medium : element === "fisico" ? 0 : AREA.small;
/** Nome do ataque em área, para a tela. */
export const areaName = (monster: MonsterId): string =>
  monster === "skeleton" ? "Flecha perfurante" : monster === "titan" ? "Tremor" : LARGE.includes(monster) ? "Sopro" : SMALL.includes(monster) ? "Magia" : "Onda de choque";

export interface HuntTypeDef {
  name: string;
  about: string;
  xp: number;
  gold: number;
  /** Melhor raridade que cai pronta. */
  maxTier: Tier;
  /** O ar enfraquece quem entra sem Elixir de Proteção. */
  heavyAir: boolean;
  /** Multiplicam a chance de material e a de peça do capitão. */
  materialBoost: number;
  pieceBoost: number;
}

export const HUNT_TYPES: Readonly<Record<HuntType, HuntTypeDef>> = {
  gold: { name: "Ouro", about: "Muito ouro, pouca XP e nenhuma peça rara.", xp: 0.4, gold: 3, maxTier: 1, heavyAir: false, materialBoost: 1, pieceBoost: 1 },
  xp: { name: "XP", about: "Muita XP e pouco ouro. O ar é pesado: sem elixir, o time causa 20% menos dano.", xp: 1.8, gold: 0.2, maxTier: 6, heavyAir: true, materialBoost: 1, pieceBoost: 1 },
  items: { name: "Itens", about: "XP normal, pouco ouro e muito mais peças e materiais.", xp: 1, gold: 0.5, maxTier: 6, heavyAir: false, materialBoost: 1.5, pieceBoost: 2 },
};

export interface HuntDef {
  id: HuntId;
  name: string;
  type: HuntType;
  /** Nível do herói mais forte exigido para entrar. */
  level: number;
  defense: number;
  /** Cada monstro tenta soltar cada um. */
  materials: readonly MaterialId[];
  wings: readonly (readonly [MonsterId, Element])[];
}

export const GOLDEN_RATE = 1 / 2000;

/** Andares de cada masmorra. Depois do último vem o boss. */
export const FLOORS = 10;
/** Força de cada faixa de nível, na ordem delas: a do andar 1 e quanto cada andar soma. */
const CURVES: readonly Curve[] = [
  { start: 1, step: 1.7 }, { start: 13, step: 2.2 }, { start: 32, step: 2.2 }, { start: 48, step: 2.2 },
  { start: 59, step: 2.2 }, { start: 67, step: 2.2 }, { start: 74, step: 2.6 },
  { start: 77, step: 2.6 }, { start: 90, step: 3.2 },
];
/** Essência que o boss paga, na ordem das faixas. */
const BOSS_ESSENCE = [20, 30, 45, 60, 80, 100, 120, 140, 160];

/** Cada masmorra tem um tema de dois elementos, um deles em duas alas. Opostos (luz e trevas, fogo e gelo, raio e terra) nunca dividem a mesma. A última ala sempre ataca em área, ou o boss dela seria fácil. */
export const HUNTS: readonly HuntDef[] = [
  { id: "rotworms", name: "Raízes", type: "gold", level: 1, defense: 0.1, materials: ["slime"], wings: [["rotworm", "terra"], ["rotworm", "fisico"], ["bug", "terra"]] },
  { id: "bugs", name: "Toca", type: "xp", level: 1, defense: 0.1, materials: ["wood0", "gem0"], wings: [["bug", "raio"], ["bug", "luz"], ["rotworm", "raio"]] },
  { id: "rats", name: "Porão", type: "items", level: 1, defense: 0.1, materials: ["leather0", "cloth0"], wings: [["rat", "fisico"], ["bug", "fisico"], ["rat", "fogo"]] },
  { id: "crypt", name: "Cripta Rasa", type: "items", level: 1, defense: 0.1, materials: ["metal0", "bone0"], wings: [["skeleton", "trevas"], ["rat", "gelo"], ["skeleton", "trevas"]] },
  { id: "sewer", name: "Esgoto", type: "gold", level: 8, defense: 0.15, materials: ["slime"], wings: [["rat", "trevas"], ["rotworm", "trevas"], ["bug", "terra"]] },
  { id: "emberNest", name: "Ninho de Brasas", type: "xp", level: 8, defense: 0.15, materials: ["wood1", "leather1"], wings: [["bug", "fogo"], ["rat", "fogo"], ["rotworm", "terra"]] },
  { id: "glacier", name: "Geleira Menor", type: "items", level: 8, defense: 0.15, materials: ["cloth1", "gem1"], wings: [["rotworm", "gelo"], ["skeleton", "gelo"], ["rat", "raio"]] },
  { id: "ossuary", name: "Ossário", type: "items", level: 8, defense: 0.15, materials: ["metal1", "bone1"], wings: [["skeleton", "fisico"], ["rat", "fisico"], ["skeleton", "luz"]] },
  { id: "mine", name: "Mina Abandonada", type: "gold", level: 20, defense: 0.2, materials: ["slime"], wings: [["troll", "raio"], ["skeleton", "fogo"], ["troll", "raio"]] },
  { id: "swamp", name: "Pântano", type: "xp", level: 20, defense: 0.2, materials: ["wood2", "leather2"], wings: [["troll", "trevas"], ["rotworm", "terra"], ["bug", "terra"]] },
  { id: "trolls", name: "Caverna", type: "items", level: 20, defense: 0.2, materials: ["metal2", "bone2"], wings: [["troll", "fisico"], ["rat", "fisico"], ["troll", "gelo"]] },
  { id: "chapel", name: "Capela Caída", type: "items", level: 20, defense: 0.2, materials: ["cloth2", "gem2"], wings: [["skeleton", "luz"], ["orc", "fisico"], ["skeleton", "luz"]] },
  { id: "quarry", name: "Pedreira", type: "gold", level: 35, defense: 0.25, materials: ["slime"], wings: [["cyclops", "terra"], ["troll", "terra"], ["orc", "luz"]] },
  { id: "orcs", name: "Acampamento", type: "xp", level: 35, defense: 0.25, materials: ["metal3", "leather3"], wings: [["orc", "fogo"], ["troll", "raio"], ["orc", "fogo"]] },
  { id: "frozenPass", name: "Passo Gelado", type: "items", level: 35, defense: 0.25, materials: ["wood3", "gem3"], wings: [["orc", "gelo"], ["troll", "gelo"], ["cyclops", "fisico"]] },
  { id: "catacombs", name: "Catacumbas", type: "items", level: 35, defense: 0.25, materials: ["cloth3", "bone3"], wings: [["skeleton", "trevas"], ["orc", "trevas"], ["skeleton", "fogo"]] },
  { id: "minotaurs", name: "Labirinto", type: "gold", level: 50, defense: 0.3, materials: ["horn"], wings: [["minotaur", "terra"], ["minotaur", "luz"], ["cyclops", "terra"]] },
  { id: "lostForge", name: "Forja Perdida", type: "xp", level: 50, defense: 0.3, materials: ["metal4", "gem4"], wings: [["minotaur", "fogo"], ["cyclops", "fogo"], ["orc", "terra"]] },
  { id: "arena", name: "Arena", type: "items", level: 50, defense: 0.3, materials: ["leather4", "bone4"], wings: [["minotaur", "fisico"], ["orc", "trevas"], ["minotaur", "fisico"]] },
  { id: "stormTower", name: "Torre da Tempestade", type: "items", level: 50, defense: 0.3, materials: ["wood4", "cloth4", "scale"], wings: [["cyclops", "raio"], ["minotaur", "raio"], ["cyclops", "gelo"]] },
  { id: "sunkenHoard", name: "Tesouro Afundado", type: "gold", level: 65, defense: 0.35, materials: ["horn"], wings: [["cyclops", "gelo"], ["minotaur", "trevas"], ["dragon", "gelo"]] },
  { id: "ravine", name: "Ravina Ardente", type: "xp", level: 65, defense: 0.35, materials: ["wood5", "metal5"], wings: [["dragon", "fogo"], ["minotaur", "raio"], ["cyclops", "fogo"]] },
  { id: "dragons", name: "Covil", type: "items", level: 65, defense: 0.35, materials: ["leather5", "bone5", "scale"], wings: [["dragon", "fogo"], ["dragon", "terra"], ["minotaur", "fogo"]] },
  { id: "shrine", name: "Santuário Profanado", type: "items", level: 65, defense: 0.35, materials: ["cloth5", "gem5"], wings: [["dragon", "luz"], ["demon", "luz"], ["cyclops", "fisico"]] },
  { id: "deadKingVault", name: "Cofre do Rei Morto", type: "gold", level: 80, defense: 0.4, materials: ["horn"], wings: [["demon", "raio"], ["dragon", "fisico"], ["demon", "raio"]] },
  { id: "abyss", name: "Abismo", type: "xp", level: 80, defense: 0.4, materials: ["leather6", "bone6"], wings: [["demon", "fogo"], ["demon", "trevas"], ["dragon", "fogo"]] },
  { id: "eternalPeak", name: "Pico Eterno", type: "items", level: 80, defense: 0.4, materials: ["wood6", "gem6", "scale"], wings: [["dragon", "gelo"], ["dragon", "luz"], ["demon", "gelo"]] },
  { id: "brokenThrone", name: "Trono Partido", type: "items", level: 80, defense: 0.4, materials: ["metal6", "cloth6"], wings: [["demon", "terra"], ["dragon", "trevas"], ["demon", "terra"]] },
  { id: "buriedCity", name: "Cidade Soterrada", type: "gold", level: 120, defense: 0.45, materials: ["horn"], wings: [["cyclops", "terra"], ["minotaur", "fisico"], ["hydra", "terra"]] },
  { id: "livingCrater", name: "Cratera Viva", type: "xp", level: 120, defense: 0.45, materials: ["wood7", "metal7"], wings: [["dragon", "fogo"], ["hydra", "terra"], ["demon", "fogo"]] },
  { id: "hydraTemple", name: "Templo da Hidra", type: "items", level: 120, defense: 0.45, materials: ["leather7", "bone7", "scale"], wings: [["hydra", "gelo"], ["demon", "trevas"], ["hydra", "gelo"]] },
  { id: "glassCathedral", name: "Catedral de Vidro", type: "items", level: 120, defense: 0.45, materials: ["cloth7", "gem7"], wings: [["demon", "luz"], ["hydra", "raio"], ["dragon", "luz"]] },
  { id: "titanVault", name: "Cofre dos Titãs", type: "gold", level: 200, defense: 0.5, materials: ["horn"], wings: [["titan", "fisico"], ["dragon", "luz"], ["titan", "fisico"]] },
  { id: "stormSea", name: "Mar de Tempestades", type: "xp", level: 200, defense: 0.5, materials: ["leather8", "bone8"], wings: [["hydra", "raio"], ["demon", "trevas"], ["titan", "raio"]] },
  { id: "frozenRoot", name: "Raiz Congelada", type: "items", level: 200, defense: 0.5, materials: ["wood8", "gem8", "scale"], wings: [["titan", "gelo"], ["hydra", "terra"], ["titan", "gelo"]] },
  { id: "sunPalace", name: "Palácio do Sol", type: "items", level: 200, defense: 0.5, materials: ["metal8", "cloth8"], wings: [["titan", "luz"], ["demon", "fogo"], ["titan", "luz"]] },
];
/** Uma faixa de masmorras para cada nível de item. */
const HUNT_LEVELS = [...new Set(HUNTS.map(({ level }) => level))];
export const huntById = (id: HuntId): HuntDef => HUNTS.find((h) => h.id === id)!;

/** Monstro de uma ala, com o que o elemento dele define. */
export interface WingFoe extends Foe {
  monster: MonsterId;
  element: Element;
  takes: Defenses;
  /** Ex.: "Orc de Fogo". */
  name: string;
}

const ELEMENT_SUFFIX: Readonly<Record<Element, string>> = {
  fisico: "", fogo: " de Fogo", gelo: " de Gelo", raio: " de Raio", terra: " de Terra", luz: " de Luz", trevas: " das Trevas",
};

export const nameOf = (monster: MonsterId, element: Element): string => MONSTERS[monster] + ELEMENT_SUFFIX[element];
export const goldenName = (monster: MonsterId): string => `${MONSTERS[monster]} ${monster === "hydra" ? "dourada" : "dourado"}`;

/** Primeiro andar de cada ala. */
export const WING_STARTS = [1, 4, 7] as const;
export const wingAt = (floor: number): number => WING_STARTS.findLastIndex((first) => floor >= first);

export function wingFoe(hunt: HuntDef, wing: number): WingFoe {
  const [monster, element] = hunt.wings[wing];
  return { monster, element, name: nameOf(monster, element), attack: element, takes: defensesOf(monster, element), defense: hunt.defense, area: areaOf(monster, element), pattern: HUNTS.indexOf(hunt), curve: curveOf(hunt) };
}

/** Todas as alas, na ordem dos andares. */
export const wingsOf = (hunt: HuntDef): WingFoe[] => hunt.wings.map((_, wing) => wingFoe(hunt, wing));

/** Quem acompanha o monstro da ala em cada função. O elemento é sempre o da ala. */
const COMPANIONS: Readonly<Record<MonsterId, Readonly<Partial<Record<Role, MonsterId>>>>> = {
  rat: { brute: "rotworm", shooter: "bug", caster: "skeleton" },
  bug: { small: "rat", brute: "rotworm", caster: "skeleton" },
  rotworm: { small: "rat", brute: "troll", shooter: "bug", caster: "skeleton" },
  skeleton: { small: "rat", brute: "troll" },
  troll: { small: "rat", brute: "cyclops", shooter: "skeleton", caster: "orc" },
  orc: { small: "bug", brute: "cyclops", shooter: "skeleton", caster: "demon" },
  cyclops: { small: "troll", brute: "minotaur", caster: "demon" },
  minotaur: { small: "orc", brute: "cyclops", shooter: "skeleton", caster: "demon" },
  dragon: { small: "skeleton", brute: "minotaur", shooter: "cyclops", caster: "demon" },
  demon: { small: "skeleton", brute: "minotaur", shooter: "cyclops" },
  hydra: { small: "troll", brute: "cyclops", caster: "demon" },
  titan: { small: "minotaur", brute: "dragon", shooter: "cyclops", caster: "demon" },
};
export const monsterIn = (foe: WingFoe, role: Role): MonsterId => COMPANIONS[foe.monster][role] ?? foe.monster;
/** Ondas do andar, sem o capitão, e quem vem em uma etapa. */
export const stagesOn = (hunt: HuntDef, floor: number): number => floorWaves(hunt, floor).length;
export const floorWaves = (hunt: HuntDef, floor: number): readonly Wave[] => wavesOf(floor, HUNTS.indexOf(hunt), foeOf(hunt, floor).area > 0, calmAt(curveOf(hunt), floor));
export const lineupOf = (hunt: HuntDef, floor: number, stage: number): Wave => waveAt(floor, stage, HUNTS.indexOf(hunt), foeOf(hunt, floor).area > 0, calmAt(curveOf(hunt), floor));
/** Nível dos itens que caem na masmorra, como posição em ITEM_LEVELS. */
export const rankIn = (hunt: HuntDef): Rank => HUNT_LEVELS.indexOf(hunt.level);
export const foeOf = (hunt: HuntDef, floor: number): WingFoe => wingFoe(hunt, wingAt(floor));
export const curveOf = (hunt: HuntDef): Curve => CURVES[rankIn(hunt)];
/** Força dos monstros no andar: a medida de vida, ataque, XP e ouro. */
export const powerOn = (hunt: HuntDef, floor: number): number => strengthAt(curveOf(hunt), floor);
export const bossEssence = (hunt: HuntDef): number => BOSS_ESSENCE[rankIn(hunt)];

/** Último andar que o grupo vence em sequência, sem sorte nem azar. Zero se não vence nem o primeiro. */
export function reachOf(team: readonly Fighter[], hunt: HuntDef): number {
  let reached = 0;
  while (reached < FLOORS && clearFloor(forceOf(team, foeOf(hunt, reached + 1)), reached + 1).win) reached++;
  return reached;
}
