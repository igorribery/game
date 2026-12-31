// Materiais das masmorras: seis famílias, uma faixa por nível de item, e o que cada peça leva.
import { ELEMENTS, FIRST_CRAFT_RANK, ITEM_LEVELS, type ClassId, type Element, type Place, type Rank } from "./catalog.js";

export type Family = "metal" | "wood" | "leather" | "cloth" | "bone" | "gem";
/** Família e faixa, na ordem de ITEM_LEVELS. Ex.: "metal1" é o metal das masmorras de nível 8, e entra em peças de nível 10 e 25. */
export type ForgeMaterial = `${Family}${0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8}`;
/** Solto pelos monstros do elemento, em qualquer masmorra. */
export type Extract = `extract_${Element}`;
export type MaterialId = ForgeMaterial | "slime" | "horn" | "scale" | "heart" | Extract;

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

/** Níveis de item que pedem o material da faixa: o dela, se a forja o cria, e o seguinte. */
const usedBy = (rank: number): string => `Peças de nível ${ITEM_LEVELS.slice(Math.max(FIRST_CRAFT_RANK, rank), rank + 2).join(" e ")}`;

const ALL_ELEMENTS = Object.keys(ELEMENTS) as Element[];
export const extractOf = (element: Element): Extract => `extract_${element}`;
/** O elemento do extrato, ou nulo nos outros materiais. */
export const extractElement = (id: MaterialId): Element | null => ALL_ELEMENTS.find((element) => id === extractOf(element)) ?? null;

export const MATERIALS = {
  ...Object.fromEntries(FAMILIES.flatMap((family) => NAMES[family].map((name, rank) => [materialOf(family, rank), { name, use: usedBy(rank) }]))),
  slime: { name: "Muco", use: "Elixir até o grau 8, poções Menores e Médias" },
  horn: { name: "Pó de chifre", use: "Elixir do grau 9 em diante, poções Fortes" },
  scale: { name: "Escama", use: "Fundir de Lendário para cima" },
  heart: { name: "Coração Elemental", use: "Poção de XP. Só os chefes da aba Chefes soltam" },
  ...Object.fromEntries(ALL_ELEMENTS.map((element) => [extractOf(element), { name: `Extrato de ${ELEMENTS[element].name}`, use: `Poções de ${ELEMENTS[element].name}` }])),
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

/**
 * O que a peça leva quando pede `count` materiais. O 1º, o 3º e o 5º são da faixa dela, e os outros da faixa logo antes.
 * Assim ninguém no topo precisa voltar às masmorras do começo, que servem a quem está subindo.
 */
export function materialsOf(cls: ClassId, place: Place, rank: Rank, count: number): ForgeMaterial[] {
  return familiesOf(cls, place).slice(0, count).map((family, i) => materialOf(family, (i % 2 ? Math.max(0, rank - 1) : rank) as Rank));
}
