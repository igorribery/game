// Dados do jogo: classes, itens, raridades e hunts. Os números vêm da seção 5 do desenho.

export type ClassId = "warrior" | "paladin" | "mage" | "druid";
export type Kind = 0 | 1 | 2 | 3 | 4 | 5;
export type Tier = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type HuntId = "rats" | "bugs" | "rotworms" | "trolls" | "orcs" | "minotaurs" | "dragons";

export const SWORD = 0, BOW = 1, STAFF = 2, SHIELD = 3, HELMET = 4, ARMOR = 5;
export const KINDS = ["Espada", "Arco", "Cajado", "Escudo", "Elmo", "Armadura"] as const;

export interface TierDef {
  name: string;
  color: string;
  power: number;
  /** Chance entre os itens que caem, em %. */
  drop: number;
  sell: number;
  melt: number;
  /** Chance de subir para a próxima raridade, em %. Zero: não funde. */
  fuse: number;
}

export const TIERS: readonly TierDef[] = [
  { name: "Comum", color: "#a9a196", power: 1, drop: 70, sell: 120, melt: 2, fuse: 100 },
  { name: "Incomum", color: "#57c878", power: 1.4, drop: 22, sell: 400, melt: 6, fuse: 90 },
  { name: "Raro", color: "#6ea6ff", power: 2, drop: 6.5, sell: 1500, melt: 18, fuse: 75 },
  { name: "Lendário", color: "#ffb02e", power: 3, drop: 1.3, sell: 6500, melt: 54, fuse: 55 },
  { name: "Mítico", color: "#ff6b7d", power: 4.5, drop: 0.18, sell: 35_000, melt: 162, fuse: 35 },
  { name: "Divino", color: "#fff0c0", power: 7, drop: 0.02, sell: 260_000, melt: 486, fuse: 20 },
  { name: "Celestial", color: "#8fe9ff", power: 11, drop: 0, sell: 2_200_000, melt: 1458, fuse: 0 },
];
/** A partir desta raridade, vender, desmontar ou fundir pede confirmação. */
export const CONFIRM_TIER = 3;

export interface ClassDef {
  name: string;
  damage: number;
  life: number;
  /** Fração da vida do herói da frente curada por segundo. */
  heal: number;
  weapon: Kind;
  armor: readonly Kind[];
}

export const CLASSES: Readonly<Record<ClassId, ClassDef>> = {
  warrior: { name: "Guerreiro", damage: 1.02, life: 1.45, heal: 0, weapon: SWORD, armor: [SHIELD, HELMET, ARMOR] },
  paladin: { name: "Arqueiro", damage: 1.1, life: 1.15, heal: 0, weapon: BOW, armor: [HELMET, ARMOR] },
  mage: { name: "Mago", damage: 1.18, life: 0.94, heal: 0, weapon: STAFF, armor: [HELMET, ARMOR] },
  druid: { name: "Druida", damage: 0.98, life: 0.98, heal: 0.02, weapon: STAFF, armor: [HELMET, ARMOR] },
};
export const CLASS_IDS: readonly ClassId[] = ["warrior", "paladin", "mage", "druid"];
/** Quem está mais à esquerda segura os golpes. */
export const FRONT_ORDER: readonly ClassId[] = ["warrior", "paladin", "druid", "mage"];
export const MAX_TEAM = 3;
/** Nível do herói mais forte que libera o 2º, o 3º e o 4º. */
export const UNLOCK_LEVELS = [8, 20, 35] as const;

export interface HuntDef {
  id: HuntId;
  name: string;
  monster: string;
  record: number;
  xp: number;
  gold: number;
  favorite: Kind | null;
  goldenRate: number;
}

const GOLDEN = 1 / 2000;
export const HUNTS: readonly HuntDef[] = [
  { id: "rats", name: "Porão", monster: "rat", record: 1, xp: 1, gold: 1, favorite: SWORD, goldenRate: GOLDEN },
  { id: "bugs", name: "Toca", monster: "bug", record: 10, xp: 1.2, gold: 0.6, favorite: BOW, goldenRate: GOLDEN },
  { id: "rotworms", name: "Raízes", monster: "rotworm", record: 20, xp: 0.7, gold: 1.5, favorite: STAFF, goldenRate: GOLDEN },
  { id: "trolls", name: "Caverna", monster: "troll", record: 35, xp: 1, gold: 1, favorite: SHIELD, goldenRate: GOLDEN },
  { id: "orcs", name: "Acampamento", monster: "orc", record: 50, xp: 1.2, gold: 0.6, favorite: HELMET, goldenRate: GOLDEN },
  { id: "minotaurs", name: "Labirinto", monster: "minotaur", record: 65, xp: 0.7, gold: 1.5, favorite: ARMOR, goldenRate: GOLDEN },
  { id: "dragons", name: "Covil", monster: "dragon", record: 80, xp: 1, gold: 1, favorite: null, goldenRate: GOLDEN * 2 },
];
export const huntById = (id: HuntId): HuntDef => HUNTS.find((h) => h.id === id)!;
