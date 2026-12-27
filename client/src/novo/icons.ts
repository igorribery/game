// Ícones dos menus e bonecos animados por CSS.
import { ABILITIES, type AbilityId } from "../../../shared/abilities.js";
import { PASSIVES } from "../../../shared/passives.js";
import { WAND_IDS, type ClassId, type Element, type WandId } from "../../../shared/catalog.js";
import type { MonsterId } from "../../../shared/dungeons.js";
import { fileOf, sheetOf } from "./sheets.js";

/** Ordem do desenho public/assets/novo/icones.png, gerado por prototipo/tools/icons_cut.py. */
const ICONS = [
  "village", "dungeon", "heroes", "bag", "forge", "alchemy", "temple", "boss", "market", "ranking",
  "gold", "essence", "life", "attack", "defense", "kills", "floor", "battle", "chest",
] as const;
export type IconId = (typeof ICONS)[number];

export const art = (id: IconId, small = false): string => `<span class="art${small ? " sm" : ""}" style="--i:${ICONS.indexOf(id)}" aria-hidden="true"></span>`;

/** Ordem do desenho public/assets/novo/habilidades.png, com as passivas no fim, gerado por prototipo/tools/ability_icons.py. */
const ABILITY_ORDER: readonly string[] = [...Object.keys(ABILITIES), ...Object.keys(PASSIVES)];
/** Ícone de uma habilidade ou da passiva de uma vocação. */
export const abilityIcon = (id: AbilityId | ClassId): string => `<span class="ability" style="--i:${ABILITY_ORDER.indexOf(id)}" aria-hidden="true"></span>`;

/** Arma de treino, da folha feita por prototipo/tools/arte3d: uma linha por arma e uma coluna por tamanho. */
export const wandIcon = (id: WandId, size: number): string =>
  `<span class="wand" style="--x:${size};--y:${WAND_IDS.indexOf(id)}" aria-hidden="true"></span>`;

/** Parado mostra só o corpo. De pé, a arma passa da borda sem ocupar espaço na tela; no golpe, também se mexe. */
type Motion = "idle" | "stand" | "attack";

/** Boneco que respira. `zoom` nulo: o tamanho do ponto (`--u`) vem do CSS, para o boneco caber na área dele. */
export function figure(name: string, zoom: number | null, motion: Motion = "idle", variant = ""): string {
  const { width, height, top, half, foot } = sheetOf(name);
  const body = Math.min(width, half * 2 + 36), tall = Math.min(height, top + foot + 4);
  const [w, h] = motion === "idle" ? [body, tall] : [width, height];
  const size = { w, h, cell: width, x: (width - w) / 2, y: height - h, row: height, over: (body - w) / 2, above: tall - h, body, tall };
  const style = Object.entries(size).map(([key, value]) => `--${key}:${value}`).join(";");
  return `<span class="figure ${motion}" aria-hidden="true" style="${style};${zoom === null ? "" : `--u:${zoom}px;`}background-image:url(/assets/novo/${fileOf(name + variant)})"></span>`;
}

/** Final do nome do desenho de um monstro com este elemento. O físico é a cor original. */
export const elementVariant = (element: Element): string => (element === "fisico" ? "" : `-${element}`);
export const spriteOf = ({ monster, element }: { monster: MonsterId; element: Element }): string => monster + elementVariant(element);
