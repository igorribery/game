// Ícones dos menus e bonecos animados por CSS.
import { ABILITIES, type ChoiceId } from "../../../shared/abilities.js";
import { PASSIVES } from "../../../shared/passives.js";
import { TIERS, WAND_IDS, type Element, type WandId } from "../../../shared/catalog.js";
import { isBoss } from "../../../shared/bosses.js";
import { NATIVES, type MonsterId } from "../../../shared/dungeons.js";
import { fileOf, IDLE_FRAMES, menuFileOf, SHEET, sheetOf } from "./sheets.js";

/** Ordem do desenho public/assets/novo/icones.webp, gerado por prototipo/tools/icons_cut.py. */
const ICONS = [
  "village", "dungeon", "heroes", "bag", "forge", "alchemy", "temple", "boss", "market", "ranking",
  "gold", "essence", "life", "attack", "defense", "kills", "floor", "battle", "chest",
] as const;
export type IconId = (typeof ICONS)[number];

export const art = (id: IconId, small = false): string => `<span class="art${small ? " sm" : ""}" style="--i:${ICONS.indexOf(id)}" aria-hidden="true"></span>`;

/** Cor da chave de cada elemento. */
const KEY_COLORS: Record<Element, string> = { fisico: "#b9c2d0", fogo: "#ff8a2b", gelo: "#49b4ff", raio: "#ffd93d", terra: "#63c34a", luz: "#fff0b8", trevas: "#a974f0" };
/** Chave deitada de lado: argola, haste e dois dentes. O contorno escuro é o mesmo traço, mais grosso, por baixo. */
const KEY_SHAPE = "M15.5 16.5 27 28M22.5 23.5l3.5-3.5M26 27l3-3";

/** Chave do boss, na cor do elemento da masmorra. */
export const keyIcon = (element: Element): string => {
  const ring = (color: string, width: number) => `<circle cx="10" cy="11" r="6.5" stroke="${color}" stroke-width="${width}"/>`;
  const shaft = (color: string, width: number) => `<path d="${KEY_SHAPE}" stroke="${color}" stroke-width="${width}"/>`;
  return `<svg class="key-art" data-element="${element}" viewBox="0 0 32 32" fill="none" stroke-linecap="round" aria-hidden="true">${ring("#10131a", 7.5)}${shaft("#10131a", 7.5)}${ring(KEY_COLORS[element], 4)}${shaft(KEY_COLORS[element], 4)}<path d="M5.6 9.4a4.6 4.6 0 0 1 3-3" stroke="#fff" stroke-width="1.4" opacity=".75"/></svg>`;
};

/** Traços das ordens do mapa: alargar, encolher, cadeado aberto e fechado, repetir, e a porta de saída. */
const ORDER_SHAPES = {
  widen: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
  narrow: "M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5",
  unlocked: "M6 11h12v9H6zM9 11V8a3.5 3.5 0 0 1 6.800-1.200",
  locked: "M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3",
  repeat: "M17 3l3.500 3.500L17 10M4 11V9.500a3 3 0 0 1 3-3h13M7 21l-3.500-3.500L7 14M20 13v1.500a3 3 0 0 1-3 3H4",
  leave: "M13 4H5v16h8M10 12h10M16.500 8.500 20 12l-3.500 3.500",
};
export const orderIcon = (id: keyof typeof ORDER_SHAPES): string =>
  `<svg class="order" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ORDER_SHAPES[id]}"/></svg>`;

/** Diamante do Celestial, na cor da raridade. */
export const gemIcon = (): string =>
  `<svg class="gem" viewBox="0 0 32 32" aria-hidden="true"><path d="M8 5h16l6 8-14 15L2 13z" fill="${TIERS[TIERS.length - 1].color}" stroke="#10131a" stroke-width="2" stroke-linejoin="round"/><path d="M2 13h28M11 13l5 14 5-14-3-8M11 13l3-8" fill="none" stroke="#1c6f8a" stroke-width="1.4"/></svg>`;

/** Ordem das colunas de public/assets/novo/pocoes.png, gerado por prototipo/tools/potions_art.py. */
const FLASK_COLUMNS: readonly Element[] = ["fisico", "fogo", "gelo", "raio", "terra", "luz", "trevas"];

/** Frasco de poção: a cor e o símbolo são do elemento, o formato é o uso e o metal é o tamanho. O número romano é o tamanho da poção ou o grau do elixir. */
export const flask = (element: Element | null, use: "attack" | "guard" | "xp" | "elixir", size: number): string => {
  const grade = size - 1;
  const [x, y] = use === "elixir" ? [grade % FLASK_COLUMNS.length, 7 + Math.floor(grade / FLASK_COLUMNS.length)] : use === "xp" ? [1, 6] : [element ? FLASK_COLUMNS.indexOf(element) : 0, (use === "guard" ? 3 : 0) + size];
  return `<span class="flask" style="--x:${x};--y:${y}" aria-hidden="true"></span>`;
};
/** Gota do elemento, com brilho. */
export const dropIcon = (element: Element): string =>
  `<svg class="flask" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3c5 7 9 11 9 16.500a9 9 0 0 1-18 0C7 14 11 10 16 3z" fill="${KEY_COLORS[element]}" stroke="#10131a" stroke-width="1.8" stroke-linejoin="round"/><path d="M11.500 20a4.800 4.800 0 0 0 3.500 4.600" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".8"/></svg>`;

/** Ordem do desenho public/assets/novo/habilidades.webp, com as passivas no fim, gerado por prototipo/tools/ability_icons.py. */
const ABILITY_ORDER: readonly string[] = [...Object.keys(ABILITIES), ...Object.keys(PASSIVES)];
/** Ícone de uma habilidade ou de uma passiva. */
export const abilityIcon = (id: ChoiceId): string => `<span class="ability" style="--i:${ABILITY_ORDER.indexOf(id)}" aria-hidden="true"></span>`;

/** Arma de treino, da folha feita por prototipo/tools/arte3d: uma linha por arma e uma coluna por tamanho. */
export const wandIcon = (id: WandId, size: number): string =>
  `<span class="wand" style="--x:${size};--y:${WAND_IDS.indexOf(id)}" aria-hidden="true"></span>`;

/** Quieto é um desenho só, sem movimento. Parado respira e mostra só o corpo. De pé, a arma passa da borda sem ocupar espaço na tela; no golpe, também se mexe. */
type Motion = "still" | "idle" | "stand" | "attack";

/** Boneco que respira. `zoom` nulo: o tamanho do ponto (`--u`) vem do CSS, para o boneco caber na área dele. */
export function figure(name: string, zoom: number | null, motion: Motion = "idle", variant = ""): string {
  const { width, height, top, half, foot } = sheetOf(name);
  const body = Math.min(width, half * 2 + 36), tall = Math.min(height, top + foot + 4);
  const [w, h] = motion === "idle" || motion === "still" ? [body, tall] : [width, height];
  const [columns, rows] = motion === "attack" ? [SHEET.columns, SHEET.rows] : [motion === "still" ? 1 : IDLE_FRAMES, 1];
  const file = motion === "attack" ? fileOf(name + variant) : menuFileOf(name + variant, motion === "still");
  const size = { columns, rows, w, h, cell: width, x: (width - w) / 2, y: height - h, row: height, over: (body - w) / 2, above: tall - h, body, tall };
  const style = Object.entries(size).map(([key, value]) => `--${key}:${value}`).join(";");
  return `<span class="figure ${motion}" aria-hidden="true" style="${style};${zoom === null ? "" : `--u:${zoom}px;`}background-image:url(/assets/novo/${file})"></span>`;
}

/** Final do nome do desenho de um monstro com este elemento. O físico é a cor original, e a espécie de um elemento só, como o chefe, já nasce na cor dela. */
export const elementVariant = (monster: MonsterId, element: Element): string => (element === "fisico" || NATIVES[monster] || isBoss(monster) ? "" : `-${element}`);
export const spriteOf = ({ monster, element }: { monster: MonsterId; element: Element }): string => monster + elementVariant(monster, element);
