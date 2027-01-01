// As masmorras: tipo, nível, materiais, a força dos 10 andares e as alas, que trocam de monstro e de elemento.
import { calmAt, forceOf, strengthAt, type Fighter } from "./balance.js";
import { ELEMENT_SKILLS, type BossKit } from "./boss-skills.js";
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
/** Os chefes da aba Chefes: desenhados como monstros, mas fora das masmorras. */
export type BossId = "brakkar" | "ignivar" | "skadryn" | "voltharion" | "morgrum" | "serapheon" | "nyxara" | "ashkaryn";

export type MonsterId = BossId | "rat" | "bug" | "rotworm" | "skeleton" | "troll" | "orc" | "cyclops" | "minotaur" | "dragon" | "demon" | "hydra" | "titan"
  | "wolf" | "lynx" | "iceSpirit"
  | "centipede" | "giantMole" | "firefly" | "lunaMoth" | "cockroach" | "thief" | "zombie" | "bat" | "wraith"
  | "sparkToad" | "electricSlime" | "electricEel" | "fireAnt" | "emberWasp" | "salamander" | "boneHound" | "boneArcher" | "blindCrawler"
  | "cursedMiner" | "shadowSpider" | "cobra" | "crocodile" | "swampWitch" | "caveBear" | "spearTroll" | "acolyte" | "wisp"
  | "livingStatue" | "thunderRam" | "thunderHarpy" | "quartzGolem" | "hellhound" | "orcShaman" | "iceBarbarian" | "yeti" | "mammoth"
  | "ghoul" | "necromancer" | "vampire"
  | "carnivorousPlant" | "gorgon" | "forgeDwarf" | "lightElemental" | "goldenGolem" | "lion" | "gladiator" | "griffin"
  | "gargoyle" | "stormMage" | "drownedPirate" | "triton" | "abyssCrab" | "drake" | "magmaScorpion" | "ifrit"
  | "wyvern" | "basilisk" | "fallenAngel" | "nightmare" | "corruptPaladin" | "deathKnight" | "livingArmor" | "royalMummy"
  | "beholder" | "soulDevourer" | "solarEagle" | "cloudGiant" | "goldenDragon" | "lightningGuard" | "chimera" | "royalSorcerer"
  | "giantScarab" | "sandGolem" | "sphinx" | "phoenix" | "ashLord" | "magmaDragon" | "nagaWarrior" | "ancientTurtle"
  | "crystalKnight" | "stainedGolem" | "glassSeraph" | "bronzeColossus" | "behemoth" | "stormElemental" | "kraken" | "leviathan"
  | "wendigo" | "darkEnt" | "shadowWorm" | "sunLion" | "sunGuardian" | "sunHerald";
export type HuntType = "gold" | "xp" | "items";

export const MONSTERS: Readonly<Record<MonsterId, string>> = {
  brakkar: "Brakkar", ignivar: "Ignivar", skadryn: "Skadryn", voltharion: "Voltharion", morgrum: "Morgrum", serapheon: "Serapheon", nyxara: "Nyxara", ashkaryn: "Ashkaryn",
  rat: "Rato", bug: "Besouro-Lanterna", rotworm: "Verme", skeleton: "Esqueleto", troll: "Troll", orc: "Orc Incendiário", cyclops: "Ciclope", minotaur: "Minotauro", dragon: "Dragão Verde", demon: "Demônio", hydra: "Hidra", titan: "Titã",
  wolf: "Lobo Branco", lynx: "Lince das Neves", iceSpirit: "Espírito de Gelo",
  centipede: "Centopeia", giantMole: "Toupeira Gigante", firefly: "Vagalume", lunaMoth: "Mariposa Lunar", cockroach: "Barata Gigante", thief: "Ladrão",
  zombie: "Zumbi", bat: "Morcego", wraith: "Aparição", sparkToad: "Sapo-Faísca", electricSlime: "Gosma Elétrica", electricEel: "Enguia Elétrica",
  fireAnt: "Formiga de Fogo", emberWasp: "Vespa de Brasa", salamander: "Salamandra", boneHound: "Cão de Ossos", boneArcher: "Esqueleto Arqueiro", blindCrawler: "Rastejador Cego",
  cursedMiner: "Mineiro Amaldiçoado", shadowSpider: "Aranha das Sombras", cobra: "Cobra", crocodile: "Crocodilo", swampWitch: "Bruxa do Pântano", caveBear: "Urso das Cavernas",
  spearTroll: "Troll Lanceiro", acolyte: "Acólito Caído", wisp: "Fogo-Fátuo", livingStatue: "Estátua Viva", thunderRam: "Carneiro-Trovão", thunderHarpy: "Harpia do Trovão",
  quartzGolem: "Golem de Quartzo", hellhound: "Cão Infernal", orcShaman: "Xamã Orc", iceBarbarian: "Bárbaro do Gelo", yeti: "Yeti", mammoth: "Mamute",
  ghoul: "Carniçal", necromancer: "Necromante", vampire: "Vampiro",
  carnivorousPlant: "Planta Carnívora", gorgon: "Górgona", forgeDwarf: "Anão da Forja", lightElemental: "Elemental de Luz", goldenGolem: "Golem Dourado", lion: "Leão",
  gladiator: "Gladiador", griffin: "Grifo", gargoyle: "Gárgula", stormMage: "Mago da Tempestade", drownedPirate: "Pirata Afogado", triton: "Tritão",
  abyssCrab: "Caranguejo Abissal", drake: "Dragonete", magmaScorpion: "Escorpião de Magma", ifrit: "Ifrit", wyvern: "Serpe", basilisk: "Basilisco",
  fallenAngel: "Anjo Caído", nightmare: "Pesadelo", corruptPaladin: "Paladino Corrompido", deathKnight: "Cavaleiro Morto", livingArmor: "Armadura Viva", royalMummy: "Múmia Real",
  beholder: "Observador", soulDevourer: "Devorador de Almas", solarEagle: "Águia Solar", cloudGiant: "Gigante das Nuvens", goldenDragon: "Dragão Dourado", lightningGuard: "Guarda Relâmpago",
  chimera: "Quimera", royalSorcerer: "Feiticeiro Real", giantScarab: "Escaravelho Gigante", sandGolem: "Golem de Areia", sphinx: "Esfinge", phoenix: "Fênix",
  ashLord: "Senhor das Cinzas", magmaDragon: "Dragão de Magma", nagaWarrior: "Naga Guerreira", ancientTurtle: "Tartaruga Ancestral", crystalKnight: "Cavaleiro de Cristal", stainedGolem: "Golem de Vitral",
  glassSeraph: "Serafim de Vidro", bronzeColossus: "Colosso de Bronze", behemoth: "Beemote", stormElemental: "Elemental da Tempestade", kraken: "Kraken", leviathan: "Leviatã",
  wendigo: "Wendigo", darkEnt: "Ent Sombrio", shadowWorm: "Verme das Sombras", sunLion: "Leão Solar", sunGuardian: "Guardião do Sol", sunHerald: "Arauto do Sol",
};
/** Espécies de um elemento só: vivem em uma masmorra, e o nome, a proteção e o desenho nunca mudam. */
const SPECIES: Readonly<Partial<Record<Element, readonly MonsterId[]>>> = {
  terra: ["centipede", "giantMole", "cobra", "crocodile", "swampWitch",
    "carnivorousPlant", "gorgon", "wyvern", "basilisk", "giantScarab", "sandGolem", "sphinx"],
  luz: ["firefly", "lunaMoth", "acolyte", "wisp", "livingStatue",
    "forgeDwarf", "lightElemental", "goldenGolem", "solarEagle", "cloudGiant", "goldenDragon", "crystalKnight", "stainedGolem", "glassSeraph", "sunLion", "sunHerald", "sunGuardian"],
  fisico: ["cockroach", "thief", "boneHound", "boneArcher", "caveBear", "spearTroll",
    "lion", "gladiator", "deathKnight", "livingArmor", "royalMummy", "bronzeColossus", "behemoth"],
  trevas: ["zombie", "bat", "wraith", "blindCrawler", "cursedMiner", "shadowSpider", "ghoul", "necromancer", "vampire",
    "fallenAngel", "nightmare", "corruptPaladin", "beholder", "soulDevourer", "wendigo", "darkEnt", "shadowWorm"],
  raio: ["sparkToad", "electricSlime", "electricEel", "thunderRam", "thunderHarpy", "quartzGolem",
    "griffin", "gargoyle", "stormMage", "lightningGuard", "chimera", "royalSorcerer", "stormElemental", "kraken", "leviathan"],
  fogo: ["fireAnt", "emberWasp", "salamander", "hellhound", "orcShaman",
    "drake", "magmaScorpion", "ifrit", "phoenix", "ashLord", "magmaDragon"],
  gelo: ["iceBarbarian", "yeti", "mammoth", "wolf", "lynx", "iceSpirit",
    "drownedPirate", "triton", "abyssCrab", "nagaWarrior", "ancientTurtle"],
};
export const NATIVES = Object.fromEntries(Object.entries(SPECIES).flatMap(([element, list]) => list.map((monster) => [monster, element]))) as Readonly<Partial<Record<MonsterId, Element>>>;

/** Força do ataque em área em quem está atrás. Bicho pequeno só ataca em área quando tem elemento. */
const AREA = { small: 0.2, medium: 0.35, large: 0.5 };
const SMALL: readonly MonsterId[] = ["rat", "bug", "rotworm", "troll", "wolf", "lynx",
  "giantMole", "centipede", "cockroach", "firefly", "lunaMoth", "bat", "sparkToad", "electricSlime", "electricEel", "fireAnt",
  "emberWasp", "salamander", "boneHound", "blindCrawler", "shadowSpider", "cobra", "crocodile", "caveBear", "thunderHarpy", "hellhound",
];
/** Lutam com arma de arremesso ou magia fraca: acertam quem está atrás, mas de leve, mesmo sem elemento. */
const LIGHT_REACH: readonly MonsterId[] = ["thief", "spearTroll", "swampWitch", "yeti"];
/** Atacam com força: as espécies grandes e, do nível 80 em diante, todas. */
const LARGE: readonly MonsterId[] = [
  "brakkar", "ignivar", "skadryn", "voltharion", "morgrum", "serapheon", "nyxara", "ashkaryn",
  "dragon", "demon", "hydra", "titan", "drake", "wyvern", "abyssCrab", "fallenAngel",
  "nightmare", "deathKnight", "livingArmor", "royalMummy", "beholder", "soulDevourer", "solarEagle", "cloudGiant",
  "goldenDragon", "lightningGuard", "chimera", "royalSorcerer", "giantScarab", "sandGolem", "sphinx", "phoenix",
  "ashLord", "magmaDragon", "nagaWarrior", "ancientTurtle", "crystalKnight", "stainedGolem", "glassSeraph", "bronzeColossus",
  "behemoth", "stormElemental", "kraken", "leviathan", "wendigo", "darkEnt", "shadowWorm", "sunLion",
  "sunHerald", "sunGuardian",
];
export const areaOf = (monster: MonsterId, element: Element): number =>
  LARGE.includes(monster) ? AREA.large : LIGHT_REACH.includes(monster) ? AREA.small : !SMALL.includes(monster) ? AREA.medium : element === "fisico" ? 0 : AREA.small;
/** Nome do ataque em área, para a tela. */
const OWN_AREA: Readonly<Partial<Record<MonsterId, string>>> = {
  wolf: "Uivo gelado", lynx: "Garras de gelo", iceSpirit: "Nevasca",
  centipede: "Veneno", giantMole: "Tremor de terra", firefly: "Clarão", lunaMoth: "Pó lunar", thief: "Chuva de facas", zombie: "Bafo podre",
  bat: "Grito agudo", wraith: "Lamento", sparkToad: "Coaxar elétrico", electricSlime: "Descarga", electricEel: "Choque", fireAnt: "Ácido quente",
  emberWasp: "Ferrões em brasa", salamander: "Cuspe de fogo", boneArcher: "Flecha perfurante", blindCrawler: "Grito nas trevas", cursedMiner: "Maldição da mina", shadowSpider: "Teia sombria",
  cobra: "Cuspe venenoso", crocodile: "Golpe de cauda", swampWitch: "Caldeirão", spearTroll: "Lança arremessada", acolyte: "Prece caída", wisp: "Clarão",
  livingStatue: "Luz de mármore", thunderRam: "Trovoada", thunderHarpy: "Penas elétricas", quartzGolem: "Estilhaços de quartzo", hellhound: "Sopro de brasas", orcShaman: "Chuva de fogo",
  iceBarbarian: "Brado gelado", yeti: "Bola de neve", mammoth: "Pisão gelado", ghoul: "Uivo faminto", necromancer: "Coro dos mortos", vampire: "Nuvem de sangue",
  carnivorousPlant: "Mordida venenosa", gorgon: "Olhar de pedra", forgeDwarf: "Martelada em brasa", lightElemental: "Explosão de luz",
  goldenGolem: "Estouro de ouro", lion: "Rugido", gladiator: "Rede e tridente", griffin: "Rasante trovejante",
  gargoyle: "Guincho elétrico", stormMage: "Raio em cadeia", drownedPirate: "Maré de sal", triton: "Onda gelada",
  abyssCrab: "Jato abissal", drake: "Sopro", magmaScorpion: "Ferrão em brasa", ifrit: "Turbilhão de chamas",
  wyvern: "Sopro venenoso", basilisk: "Olhar mortal", fallenAngel: "Penas negras", nightmare: "Galope sombrio",
  corruptPaladin: "Juízo profano", deathKnight: "Corte sepulcral", livingArmor: "Giro do machado", royalMummy: "Maldição do faraó",
  beholder: "Raios dos olhos", soulDevourer: "Colheita de almas", solarEagle: "Rajada solar", cloudGiant: "Trovão celeste",
  goldenDragon: "Sopro radiante", lightningGuard: "Lança relampejante", chimera: "Sopro de faíscas", royalSorcerer: "Tempestade real",
  giantScarab: "Investida de chifre", sandGolem: "Tempestade de areia", sphinx: "Enigma mortal", phoenix: "Asas em chamas",
  ashLord: "Chuva de cinzas", magmaDragon: "Sopro de lava", nagaWarrior: "Tridente das marés", ancientTurtle: "Geada do casco",
  crystalKnight: "Lâminas de cristal", stainedGolem: "Cacos coloridos", glassSeraph: "Prisma", bronzeColossus: "Punho de bronze",
  behemoth: "Terremoto", stormElemental: "Vendaval", kraken: "Tentáculos elétricos", leviathan: "Maremoto trovejante",
  wendigo: "Fome sombria", darkEnt: "Raízes das trevas", shadowWorm: "Vômito sombrio", sunLion: "Rugido solar",
  sunGuardian: "Maça do amanhecer", sunHerald: "Toque do alvorecer",
  minotaur: "Investida", cyclops: "Pedrada", dragon: "Sopro", demon: "Fogo do inferno", hydra: "Sopro triplo", titan: "Tremor",
};
export const areaName = (monster: MonsterId): string =>
  OWN_AREA[monster] ?? (monster === "skeleton" ? "Flecha perfurante" : SMALL.includes(monster) ? "Magia" : "Onda de choque");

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
  gold: { name: "Ouro", about: "Muito ouro, pouca XP e nenhuma peça rara.", xp: 0.6, gold: 1.7, maxTier: 1, heavyAir: false, materialBoost: 1, pieceBoost: 1 },
  xp: { name: "XP", about: "Muita XP e pouco ouro. O ar é pesado: sem elixir, o time causa 20% menos dano.", xp: 1.8, gold: 0.4, maxTier: 6, heavyAir: true, materialBoost: 1, pieceBoost: 1 },
  items: { name: "Itens", about: "XP normal, pouco ouro e muito mais peças e materiais.", xp: 1, gold: 0.7, maxTier: 6, heavyAir: false, materialBoost: 1.5, pieceBoost: 2 },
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
  /** Quem faz cada função das ondas. */
  pack: Pack;
}

/** Entre as três espécies da masmorra, a que vem em bando, a que aguenta e a que ataca de longe. */
interface Pack { small: MonsterId; brute: MonsterId; ranged: MonsterId }

export const GOLDEN_RATE = 1 / 2000;

/** Andares de cada masmorra. Depois do último vem o boss. */
export const FLOORS = 10;
/** Força de cada faixa de nível, na ordem delas: a do andar 1 e quanto cada andar soma. */
const CURVES: readonly Curve[] = [
  { start: 1, step: 1.7 }, { start: 13, step: 2.2 }, { start: 32, step: 2.2 }, { start: 48, step: 1.5 },
  { start: 59, step: 1.3 }, { start: 67, step: 1.3 }, { start: 74, step: 1.6 },
  { start: 77, step: 2.6 }, { start: 90, step: 3.2 },
];
/** Essência que o boss paga, na ordem das faixas. */
const BOSS_ESSENCE = [20, 30, 45, 60, 80, 100, 120, 140, 160];

/**
 * Quanto o golpe do boss passa do padrão. A vitória não é garantida: o time que acaba de limpar o andar 10 perde, e
 * vence quem volta com mais nível, maestria e itens (uns 25% a 50% acima) ou com a build certa.
 */
const BOSS_BLOW: Readonly<Record<HuntId, number>> = {
  rats: 2.5, bugs: 2.5, crypt: 1.6, rotworms: 1.5,
  sewer: 2.5, glacier: 1.75, emberNest: 1.75, ossuary: 2.4,
  mine: 1.65, trolls: 2.25, swamp: 1.6, chapel: 2,
  quarry: 2, frozenPass: 1.9, orcs: 1.5, catacombs: 1.4,
  minotaurs: 1.5, arena: 2, lostForge: 1.75, stormTower: 2,
  sunkenHoard: 1.75, dragons: 1.4, ravine: 2, shrine: 1.5,
  deadKingVault: 2.75, eternalPeak: 1.75, abyss: 1.35, brokenThrone: 2,
  buriedCity: 1.5, hydraTemple: 1.75, livingCrater: 1.75, glassCathedral: 2,
  titanVault: 2.5, frozenRoot: 1.35, stormSea: 2.5, sunPalace: 2,
};

/** Cada masmorra tem três espécies próprias (`pack`) e um elemento só. A última ala sempre ataca em área, ou o boss dela seria fácil. */
export const HUNTS: readonly HuntDef[] = [
  { id: "rotworms", name: "Raízes", type: "gold", level: 1, defense: 0.1, materials: ["slime"], wings: [["rotworm", "terra"], ["centipede", "terra"], ["giantMole", "terra"]], pack: { small: "centipede", brute: "giantMole", ranged: "rotworm" } },
  { id: "bugs", name: "Toca", type: "xp", level: 1, defense: 0.1, materials: ["wood0", "gem0"], wings: [["firefly", "luz"], ["lunaMoth", "luz"], ["bug", "luz"]], pack: { small: "firefly", brute: "bug", ranged: "lunaMoth" } },
  { id: "rats", name: "Porão", type: "items", level: 1, defense: 0.1, materials: ["leather0", "cloth0"], wings: [["rat", "fisico"], ["cockroach", "fisico"], ["thief", "fisico"]], pack: { small: "rat", brute: "cockroach", ranged: "thief" } },
  { id: "crypt", name: "Cripta Rasa", type: "items", level: 1, defense: 0.1, materials: ["metal0", "bone0"], wings: [["zombie", "trevas"], ["bat", "trevas"], ["wraith", "trevas"]], pack: { small: "bat", brute: "zombie", ranged: "wraith" } },
  { id: "sewer", name: "Esgoto", type: "gold", level: 8, defense: 0.15, materials: ["slime"], wings: [["sparkToad", "raio"], ["electricSlime", "raio"], ["electricEel", "raio"]], pack: { small: "sparkToad", brute: "electricSlime", ranged: "electricEel" } },
  { id: "emberNest", name: "Ninho de Brasas", type: "xp", level: 8, defense: 0.15, materials: ["wood1", "leather1"], wings: [["fireAnt", "fogo"], ["emberWasp", "fogo"], ["salamander", "fogo"]], pack: { small: "fireAnt", brute: "salamander", ranged: "emberWasp" } },
  { id: "glacier", name: "Geleira Menor", type: "items", level: 8, defense: 0.15, materials: ["cloth1", "gem1"], wings: [["wolf", "gelo"], ["lynx", "gelo"], ["iceSpirit", "gelo"]], pack: { small: "wolf", brute: "lynx", ranged: "iceSpirit" } },
  { id: "ossuary", name: "Ossário", type: "items", level: 8, defense: 0.15, materials: ["metal1", "bone1"], wings: [["skeleton", "fisico"], ["boneHound", "fisico"], ["boneArcher", "fisico"]], pack: { small: "boneHound", brute: "skeleton", ranged: "boneArcher" } },
  { id: "mine", name: "Mina Abandonada", type: "gold", level: 20, defense: 0.2, materials: ["slime"], wings: [["blindCrawler", "trevas"], ["cursedMiner", "trevas"], ["shadowSpider", "trevas"]], pack: { small: "blindCrawler", brute: "cursedMiner", ranged: "shadowSpider" } },
  { id: "swamp", name: "Pântano", type: "xp", level: 20, defense: 0.2, materials: ["wood2", "leather2"], wings: [["cobra", "terra"], ["crocodile", "terra"], ["swampWitch", "terra"]], pack: { small: "cobra", brute: "crocodile", ranged: "swampWitch" } },
  { id: "trolls", name: "Caverna", type: "items", level: 20, defense: 0.2, materials: ["metal2", "bone2"], wings: [["troll", "fisico"], ["caveBear", "fisico"], ["spearTroll", "fisico"]], pack: { small: "troll", brute: "caveBear", ranged: "spearTroll" } },
  { id: "chapel", name: "Capela Caída", type: "items", level: 20, defense: 0.2, materials: ["cloth2", "gem2"], wings: [["acolyte", "luz"], ["wisp", "luz"], ["livingStatue", "luz"]], pack: { small: "acolyte", brute: "livingStatue", ranged: "wisp" } },
  { id: "quarry", name: "Pedreira", type: "gold", level: 35, defense: 0.25, materials: ["slime"], wings: [["thunderRam", "raio"], ["thunderHarpy", "raio"], ["quartzGolem", "raio"]], pack: { small: "thunderRam", brute: "quartzGolem", ranged: "thunderHarpy" } },
  { id: "orcs", name: "Acampamento", type: "xp", level: 35, defense: 0.25, materials: ["metal3", "leather3"], wings: [["orc", "fogo"], ["hellhound", "fogo"], ["orcShaman", "fogo"]], pack: { small: "hellhound", brute: "orc", ranged: "orcShaman" } },
  { id: "frozenPass", name: "Passo Gelado", type: "items", level: 35, defense: 0.25, materials: ["wood3", "gem3"], wings: [["iceBarbarian", "gelo"], ["yeti", "gelo"], ["mammoth", "gelo"]], pack: { small: "iceBarbarian", brute: "mammoth", ranged: "yeti" } },
  { id: "catacombs", name: "Catacumbas", type: "items", level: 35, defense: 0.25, materials: ["cloth3", "bone3"], wings: [["ghoul", "trevas"], ["necromancer", "trevas"], ["vampire", "trevas"]], pack: { small: "ghoul", brute: "vampire", ranged: "necromancer" } },
  { id: "minotaurs", name: "Labirinto", type: "gold", level: 50, defense: 0.3, materials: ["horn"], wings: [["carnivorousPlant", "terra"], ["gorgon", "terra"], ["minotaur", "terra"]], pack: { small: "carnivorousPlant", brute: "minotaur", ranged: "gorgon" } },
  { id: "lostForge", name: "Forja Perdida", type: "xp", level: 50, defense: 0.3, materials: ["metal4", "gem4"], wings: [["forgeDwarf", "luz"], ["lightElemental", "luz"], ["goldenGolem", "luz"]], pack: { small: "forgeDwarf", brute: "goldenGolem", ranged: "lightElemental" } },
  { id: "arena", name: "Arena", type: "items", level: 50, defense: 0.3, materials: ["leather4", "bone4"], wings: [["lion", "fisico"], ["gladiator", "fisico"], ["cyclops", "fisico"]], pack: { small: "lion", brute: "cyclops", ranged: "gladiator" } },
  { id: "stormTower", name: "Torre da Tempestade", type: "items", level: 50, defense: 0.3, materials: ["wood4", "cloth4", "scale"], wings: [["griffin", "raio"], ["gargoyle", "raio"], ["stormMage", "raio"]], pack: { small: "gargoyle", brute: "griffin", ranged: "stormMage" } },
  { id: "sunkenHoard", name: "Tesouro Afundado", type: "gold", level: 65, defense: 0.35, materials: ["horn"], wings: [["drownedPirate", "gelo"], ["triton", "gelo"], ["abyssCrab", "gelo"]], pack: { small: "drownedPirate", brute: "abyssCrab", ranged: "triton" } },
  { id: "ravine", name: "Ravina Ardente", type: "xp", level: 65, defense: 0.35, materials: ["wood5", "metal5"], wings: [["drake", "fogo"], ["magmaScorpion", "fogo"], ["ifrit", "fogo"]], pack: { small: "magmaScorpion", brute: "drake", ranged: "ifrit" } },
  { id: "dragons", name: "Covil", type: "items", level: 65, defense: 0.35, materials: ["leather5", "bone5", "scale"], wings: [["dragon", "terra"], ["wyvern", "terra"], ["basilisk", "terra"]], pack: { small: "wyvern", brute: "dragon", ranged: "basilisk" } },
  { id: "shrine", name: "Santuário Profanado", type: "items", level: 65, defense: 0.35, materials: ["cloth5", "gem5"], wings: [["fallenAngel", "trevas"], ["nightmare", "trevas"], ["corruptPaladin", "trevas"]], pack: { small: "nightmare", brute: "corruptPaladin", ranged: "fallenAngel" } },
  { id: "deadKingVault", name: "Cofre do Rei Morto", type: "gold", level: 80, defense: 0.4, materials: ["horn"], wings: [["deathKnight", "fisico"], ["livingArmor", "fisico"], ["royalMummy", "fisico"]], pack: { small: "livingArmor", brute: "deathKnight", ranged: "royalMummy" } },
  { id: "abyss", name: "Abismo", type: "xp", level: 80, defense: 0.4, materials: ["leather6", "bone6"], wings: [["beholder", "trevas"], ["soulDevourer", "trevas"], ["demon", "trevas"]], pack: { small: "beholder", brute: "demon", ranged: "soulDevourer" } },
  { id: "eternalPeak", name: "Pico Eterno", type: "items", level: 80, defense: 0.4, materials: ["wood6", "gem6", "scale"], wings: [["solarEagle", "luz"], ["cloudGiant", "luz"], ["goldenDragon", "luz"]], pack: { small: "solarEagle", brute: "goldenDragon", ranged: "cloudGiant" } },
  { id: "brokenThrone", name: "Trono Partido", type: "items", level: 80, defense: 0.4, materials: ["metal6", "cloth6"], wings: [["lightningGuard", "raio"], ["chimera", "raio"], ["royalSorcerer", "raio"]], pack: { small: "lightningGuard", brute: "chimera", ranged: "royalSorcerer" } },
  { id: "buriedCity", name: "Cidade Soterrada", type: "gold", level: 120, defense: 0.45, materials: ["horn"], wings: [["giantScarab", "terra"], ["sandGolem", "terra"], ["sphinx", "terra"]], pack: { small: "giantScarab", brute: "sandGolem", ranged: "sphinx" } },
  { id: "livingCrater", name: "Cratera Viva", type: "xp", level: 120, defense: 0.45, materials: ["wood7", "metal7"], wings: [["phoenix", "fogo"], ["ashLord", "fogo"], ["magmaDragon", "fogo"]], pack: { small: "phoenix", brute: "magmaDragon", ranged: "ashLord" } },
  { id: "hydraTemple", name: "Templo da Hidra", type: "items", level: 120, defense: 0.45, materials: ["leather7", "bone7", "scale"], wings: [["nagaWarrior", "gelo"], ["ancientTurtle", "gelo"], ["hydra", "gelo"]], pack: { small: "nagaWarrior", brute: "ancientTurtle", ranged: "hydra" } },
  { id: "glassCathedral", name: "Catedral de Vidro", type: "items", level: 120, defense: 0.45, materials: ["cloth7", "gem7"], wings: [["crystalKnight", "luz"], ["stainedGolem", "luz"], ["glassSeraph", "luz"]], pack: { small: "crystalKnight", brute: "stainedGolem", ranged: "glassSeraph" } },
  { id: "titanVault", name: "Cofre dos Titãs", type: "gold", level: 200, defense: 0.5, materials: ["horn"], wings: [["bronzeColossus", "fisico"], ["behemoth", "fisico"], ["titan", "fisico"]], pack: { small: "behemoth", brute: "titan", ranged: "bronzeColossus" } },
  { id: "stormSea", name: "Mar de Tempestades", type: "xp", level: 200, defense: 0.5, materials: ["leather8", "bone8"], wings: [["stormElemental", "raio"], ["kraken", "raio"], ["leviathan", "raio"]], pack: { small: "stormElemental", brute: "leviathan", ranged: "kraken" } },
  { id: "frozenRoot", name: "Raiz Sombria", type: "items", level: 200, defense: 0.5, materials: ["wood8", "gem8", "scale"], wings: [["wendigo", "trevas"], ["darkEnt", "trevas"], ["shadowWorm", "trevas"]], pack: { small: "wendigo", brute: "darkEnt", ranged: "shadowWorm" } },
  { id: "sunPalace", name: "Palácio do Sol", type: "items", level: 200, defense: 0.5, materials: ["metal8", "cloth8"], wings: [["sunLion", "luz"], ["sunHerald", "luz"], ["sunGuardian", "luz"]], pack: { small: "sunLion", brute: "sunGuardian", ranged: "sunHerald" } },
];
/** Uma faixa de masmorras para cada nível de item. */
const HUNT_LEVELS = [...new Set(HUNTS.map(({ level }) => level))];
export const huntById = (id: HuntId): HuntDef => HUNTS.find((h) => h.id === id)!;

/** A faixa de itens de um herói deste nível: a da masmorra mais alta que ele alcança. */
export const rankFor = (level: number): Rank => (HUNT_LEVELS.filter((from) => from <= level).length - 1) as Rank;

/** O abate vale para os Chefes na faixa do herói mais forte e na anterior: juntas elas sempre têm os 7 elementos. */
export const countsForBosses = (hunt: HuntDef, level: number): boolean => rankIn(hunt) >= rankFor(level) - 1;

/** Monstro de uma ala, com o que o elemento dele define. */
export interface WingFoe extends Foe {
  monster: MonsterId;
  element: Element;
  takes: Defenses;
  /** Ex.: "Lobo Branco". */
  name: string;
  pack: Pack;
}

const FEMININE: readonly MonsterId[] = [
  "nyxara",
  "hydra", "centipede", "giantMole", "lunaMoth", "cockroach", "wraith", "electricSlime", "electricEel", "fireAnt", "emberWasp", "salamander", "shadowSpider", "cobra", "swampWitch", "livingStatue", "thunderHarpy",
  "carnivorousPlant", "gorgon", "gargoyle", "wyvern", "livingArmor", "royalMummy", "solarEagle", "chimera",
  "sphinx", "phoenix", "nagaWarrior", "ancientTurtle",
];
export const goldenName = (monster: MonsterId): string => `${MONSTERS[monster]} ${FEMININE.includes(monster) ? "dourada" : "dourado"}`;

/** Primeiro andar de cada ala. */
export const WING_STARTS = [1, 4, 7] as const;
export const wingAt = (floor: number): number => WING_STARTS.findLastIndex((first) => floor >= first);

/** O boss usa as duas habilidades do elemento, e elas duram mais nas masmorras altas. */
const kitOf = (hunt: HuntDef, element: Element): BossKit => ({ skills: ELEMENT_SKILLS[element], might: rankIn(hunt) / (HUNT_LEVELS.length - 1), hp: 1, atk: BOSS_BLOW[hunt.id] });

export function wingFoe(hunt: HuntDef, wing: number): WingFoe {
  const [monster, element] = hunt.wings[wing];
  return { monster, element, name: MONSTERS[monster], attack: element, takes: defensesOf(monster, element), defense: hunt.defense, area: areaOf(monster, element), pattern: HUNTS.indexOf(hunt), curve: curveOf(hunt), pack: hunt.pack, boss: kitOf(hunt, element) };
}

/** Todas as alas, na ordem dos andares. */
export const wingsOf = (hunt: HuntDef): WingFoe[] => hunt.wings.map((_, wing) => wingFoe(hunt, wing));

/** A espécie da ala é a comum, o chefe e o boss. Quem ataca de longe fica atrás: na ala dela, quem vem na frente é o bruto. */
function inPack({ monster }: WingFoe, { small, brute, ranged }: Pack, role: Role): MonsterId {
  if (role === "small") return small;
  if (role === "brute") return brute;
  if (role === "shooter" || role === "caster") return ranged;
  return role === "common" && monster === ranged ? brute : monster;
}
export const monsterIn = (foe: WingFoe, role: Role): MonsterId => inPack(foe, foe.pack, role);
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
