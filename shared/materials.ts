// Materiais das masmorras: seis famílias, uma faixa por nível de item, e o que cada peça leva.
import { CLASS_IDS, ITEM_LEVELS, PLACE_IDS, type ClassId, type Place, type Rank } from "./catalog.js";

export type Family = "metal" | "wood" | "leather" | "cloth" | "bone" | "gem";
/** Família e faixa, na ordem de ITEM_LEVELS. Ex.: "metal1" é o metal das masmorras de nível 8, e entra em peças de nível 10 em diante. */
export type ForgeMaterial = `${Family}${0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8}`;
export type MaterialId = ForgeMaterial | "slime" | "horn" | "scale";

/** Nome do material em cada faixa. A ordem das famílias é a das linhas do desenho. */
const NAMES: Readonly<Record<Family, readonly string[]>> = {
  metal: ["Sucata de Cobre", "Minério de Ferro", "Barra de Aço", "Aço Orc", "Aço da Tempestade", "Aço de Dragão", "Aço do Abismo", "Aço Soterrado", "Bronze Titânico"],
  wood: ["Raiz Seca", "Madeira de Carvalho", "Teixo do Pântano", "Pinho Gelado", "Ébano", "Madeira de Brasa", "Galho Eterno", "Lenho Vulcânico", "Cerne Congelado"],
  leather: ["Pele de Rato", "Couro Curtido", "Couro de Troll", "Couro de Orc", "Couro de Minotauro", "Couro de Dragão", "Couro de Demônio", "Couro de Hidra", "Couro Abissal"],
  cloth: ["Trapo", "Linho", "Lã Grossa", "Veludo", "Seda", "Seda Sagrada", "Fio Celeste", "Fio de Vitral", "Seda Solar"],
  bone: ["Osso Roído", "Osso de Esqueleto", "Presa de Troll", "Presa de Orc", "Chifre de Minotauro", "Garra de Dragão", "Chifre de Demônio", "Presa de Hidra", "Osso de Titã"],
  gem: ["Quartzo", "Âmbar", "Ametista", "Topázio", "Safira", "Rubi", "Diamante", "Opala", "Gema Glacial"],
};
export const FAMILIES = Object.keys(NAMES) as Family[];
export const materialOf = (family: Family, rank: Rank): ForgeMaterial => `${family}${rank}` as ForgeMaterial;

export const MATERIALS = {
  ...Object.fromEntries(FAMILIES.flatMap((family) => NAMES[family].map((name, rank) => [materialOf(family, rank), { name, use: `Peças de nível ${ITEM_LEVELS[rank]}${rank < ITEM_LEVELS.length - 1 ? " em diante" : ""}` }]))),
  slime: { name: "Muco", use: "Elixir até o grau 8" },
  horn: { name: "Pó de chifre", use: "Elixir do grau 9 em diante" },
  scale: { name: "Escama", use: "Fundir de Lendário para cima" },
} as Readonly<Record<MaterialId, { name: string; use: string }>>;
export const MATERIAL_IDS = Object.keys(MATERIALS) as MaterialId[];

/** O que cada peça leva, da família principal à última. A Comum usa só a primeira, e a Divina usa as seis. */
const CRAFT: Readonly<Record<ClassId, Readonly<Partial<Record<Place, string>>>>> = {
  warrior: {
    weapon: "metal leather bone gem wood cloth", off: "metal wood leather bone gem cloth", helmet: "metal cloth bone gem leather wood", armor: "metal leather cloth bone gem wood",
    legs: "metal leather cloth bone wood gem", boots: "metal leather bone cloth wood gem", ring: "metal gem bone leather cloth wood", charm: "metal cloth gem bone leather wood",
  },
  priest: {
    weapon: "wood metal gem cloth bone leather", off: "metal gem wood bone cloth leather", helmet: "cloth gem metal leather bone wood", armor: "cloth leather gem metal wood bone",
    legs: "cloth leather metal gem wood bone", boots: "leather cloth wood gem metal bone", ring: "metal gem cloth wood bone leather", charm: "wood gem metal bone cloth leather",
  },
  mage: {
    weapon: "wood gem metal bone cloth leather", off: "gem wood metal bone cloth leather", helmet: "cloth leather gem bone metal wood", armor: "cloth gem leather bone metal wood",
    legs: "cloth leather gem metal bone wood", boots: "leather cloth gem wood metal bone", ring: "metal gem bone wood cloth leather", charm: "gem metal leather bone wood cloth",
  },
  druid: {
    weapon: "wood gem leather bone cloth metal", off: "wood gem bone cloth leather metal", helmet: "wood bone gem leather cloth metal", armor: "leather wood cloth bone gem metal",
    legs: "cloth leather wood bone gem metal", boots: "wood leather cloth bone gem metal", ring: "wood gem bone cloth leather metal", charm: "wood bone gem leather cloth metal",
  },
  warlock: {
    weapon: "bone wood metal gem cloth leather", off: "bone gem cloth metal wood leather", helmet: "cloth bone leather gem metal wood", armor: "cloth leather bone gem metal wood",
    legs: "cloth leather bone gem wood metal", boots: "bone leather cloth metal gem wood", ring: "bone gem metal cloth leather wood", charm: "bone leather gem cloth wood metal",
  },
  archer: {
    weapon: "wood leather bone gem metal cloth", helmet: "leather cloth bone gem metal wood", armor: "leather cloth metal bone gem wood", legs: "leather cloth bone metal gem wood",
    boots: "leather cloth wood bone metal gem", ring: "leather bone metal gem cloth wood", charm: "bone leather gem metal cloth wood",
  },
  arbalist: {
    weapon: "wood metal leather bone gem cloth", helmet: "leather metal gem cloth bone wood", armor: "leather cloth metal bone gem wood", legs: "cloth leather metal bone gem wood",
    boots: "leather metal cloth wood bone gem", ring: "metal wood gem bone leather cloth", charm: "metal gem wood bone leather cloth",
  },
};
export const familiesOf = (cls: ClassId, place: Place): Family[] => (CRAFT[cls][place]?.split(" ") ?? []) as Family[];

/** Posição de cada peça dentro das faixas de baixo, de 0 a 1. Peças vizinhas pedem faixas diferentes, e nenhuma masmorra fica sem uso. */
const spreadOf = (cls: ClassId, place: Place): number => (((PLACE_IDS.indexOf(place) * 3 + CLASS_IDS.indexOf(cls)) % PLACE_IDS.length) + 0.5) / PLACE_IDS.length;

/**
 * O que a peça leva quando pede `count` materiais. O principal é da faixa dela.
 * Os outros dividem por igual as faixas de baixo, da mais alta à mais baixa: peça forte também precisa das masmorras fracas.
 */
export function materialsOf(cls: ClassId, place: Place, rank: Rank, count: number): ForgeMaterial[] {
  const others = count - 1;
  return familiesOf(cls, place).slice(0, count).map((family, i) => materialOf(family, i ? Math.floor((rank * (others - i + spreadOf(cls, place))) / others) : rank));
}
