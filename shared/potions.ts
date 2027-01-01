// Poções da alquimia: cada uma é de um herói só e dura enquanto ele caça. O Elixir de Proteção, que livra o time do ar pesado, fica em work.ts.
import { CLASSES, ELEMENTS, SKILLS, type ClassId, type Element } from "./catalog.js";
import type { MaterialId } from "./materials.js";

/** O que a poção melhora. Cada herói leva uma de cada por vez. */
export const POTION_USES = ["attack", "guard", "xp"] as const;
export type PotionUse = (typeof POTION_USES)[number];
type ElementUse = Exclude<PotionUse, "xp">;
export type PotionSize = 0 | 1 | 2;
export type PotionId = `${ElementUse}_${Element}_${PotionSize}` | "xp";

/** Tempo de caçada que uma poção dura. */
export const POTION_SECONDS = 2 * 3600;
/** Uma Poção de XP por herói a cada tanto: quem comprar várias não dispara na frente. */
export const XP_POTION_WAIT_MS = 24 * 3_600_000;

interface SizeDef {
  name: string;
  attack: number;
  guard: number;
  /** Nível de alquimia, preço, extratos, tempo do rei e pontos de alquimia. */
  level: number;
  gold: number;
  extracts: number;
  base: MaterialId;
  seconds: number;
  points: number;
}
/** O time de 3 heróis paga três: juntas custam menos do que o ouro que rendem. */
export const POTION_SIZES: readonly SizeDef[] = [
  { name: "Menor", attack: 0.05, guard: 0.04, level: 10, gold: 200, extracts: 1, base: "slime", seconds: 60, points: 10 },
  { name: "Média", attack: 0.08, guard: 0.06, level: 30, gold: 800, extracts: 2, base: "slime", seconds: 120, points: 30 },
  { name: "Forte", attack: 0.12, guard: 0.08, level: 45, gold: 1700, extracts: 3, base: "horn", seconds: 240, points: 70 },
];
const XP_POTION = { bonus: 0.5, level: 50, gold: 13_000, seconds: 600, points: 300 };

export interface PotionDef {
  id: PotionId;
  use: PotionUse;
  name: string;
  /** Nulo na de XP. */
  element: Element | null;
  size: PotionSize | null;
  /** Parte do dano a mais, do golpe a menos ou da XP a mais. */
  part: number;
  level: number;
  gold: number;
  materials: Partial<Record<MaterialId, number>>;
  seconds: number;
  points: number;
  /** Por que ainda não dá para fazer. */
  closed?: string;
}

const USE_NAMES: Readonly<Record<ElementUse, string>> = { attack: "Poção de", guard: "Poção contra" };
const elementPotion = (use: ElementUse, element: Element, size: PotionSize): PotionDef => {
  const { name, level, gold, extracts, base, seconds, points, ...parts } = POTION_SIZES[size];
  return {
    id: `${use}_${element}_${size}`, use, element, size, level, gold, seconds, points, part: parts[use],
    name: `${USE_NAMES[use]} ${ELEMENTS[element].name} ${name}`, materials: { [`extract_${element}`]: extracts, [base]: 1 },
  };
};

const ALL: readonly PotionDef[] = [
  ...(["attack", "guard"] as const).flatMap((use) => POTION_SIZES.flatMap((_, size) => (Object.keys(ELEMENTS) as Element[]).map((element) => elementPotion(use, element, size as PotionSize)))),
  // O ingrediente dela só vem dos chefes da aba Chefes.
  { id: "xp", use: "xp", name: "Poção de XP", element: null, size: null, part: XP_POTION.bonus, level: XP_POTION.level, gold: XP_POTION.gold, materials: { heart: 1 }, seconds: XP_POTION.seconds, points: XP_POTION.points },
];
export const POTIONS = Object.fromEntries(ALL.map((potion) => [potion.id, potion])) as Readonly<Record<PotionId, PotionDef>>;
export const POTION_IDS = ALL.map(({ id }) => id);
export const isPotion = (id: unknown): id is PotionId => typeof id === "string" && Object.hasOwn(POTIONS, id);

/** Poção que o herói já bebeu, com os segundos de caçada que restam. */
export interface Buff {
  id: PotionId;
  left: number;
  /** Bebida no meio de uma luta: passa a valer, e a gastar, na seguinte. */
  waits?: true;
}
export type Buffs = Partial<Record<PotionUse, Buff>>;

/** Elementos dos golpes e magias da vocação. */
export const elementsOf = (cls: ClassId): Element[] => CLASSES[cls].skills.flatMap((id) => SKILLS[id].element ?? []);
/** A de ataque só serve a quem usa o elemento. As outras servem a todos. */
export const suits = (id: PotionId, cls: ClassId): boolean => POTIONS[id].use !== "attack" || elementsOf(cls).includes(POTIONS[id].element!);

/** A mais forte do estoque para o elemento. */
export const strongest = (stock: Partial<Record<PotionId, number>>, use: ElementUse, element: Element): PotionId | null =>
  ([2, 1, 0] as const).map((size): PotionId => `${use}_${element}_${size}`).find((id) => (stock[id] ?? 0) > 0) ?? null;

/** Quanto a XP do herói rende com o que ele bebeu e com o prédio das Masmorras. Os dois somam, sem multiplicar. */
export const xpBoost = (buffs: Buffs, building = 0): number => 1 + building + (buffs.xp && !buffs.xp.waits ? POTIONS[buffs.xp.id].part : 0);
