// Folhas de animação da luta. As .webp são os desenhos animados por prototipo/tools/fantoche; as .png vêm de arte3d.
// Cada linha da folha é um movimento; todos os quadros têm o mesmo tamanho.

export type Move = "idle" | "run" | "blow" | "cast" | "hurt" | "fall";
const MOVES: Readonly<Record<Move, readonly [row: number, frames: number]>> = {
  idle: [0, 12], run: [1, 16], blow: [2, 16], cast: [3, 10], hurt: [4, 6], fall: [5, 10],
};
export const SHEET = { columns: 16, rows: 6 };
/** Ponto do golpe em que ele acerta, e em que a arma está no alto. */
export const STRIKE = 0.5;
export const RAISED = 0.36;
/** Parte do lançamento em que a magia já está erguida; daí em diante o movimento se repete. */
const HELD = 0.4;

export interface Sheet {
  width: number;
  height: number;
  /** Linha do chão, a partir da borda de baixo. */
  foot: number;
  /** Altura do corpo e metade da largura dele, em pontos do cenário. */
  top: number;
  half: number;
  /** Quanto anda em uma volta completa da corrida, para o pé não escorregar. */
  stride: number;
  /** Altura na luta, em alturas de herói: o comum e o chefe. Nenhuma criatura passa de 4. */
  tall: readonly [common: number, boss: number];
}
const sheet = (width: number, height: number, foot: number, top: number, half: number, stride: number, ...tall: [number, number]): Sheet => ({ width, height, foot, top, half, stride, tall });

/** Altura de um herói, em pontos do cenário. */
export const HERO_TOP = 72;
const HERO = sheet(144, 132, 21, HERO_TOP, 15, 62, 1, 1);
const MONSTERS: Readonly<Record<string, Sheet>> = {
  rat: sheet(84, 62, 12, 40, 26, 54, 0.63, 1.5),
  bug: sheet(92, 78, 14, 48, 26, 40, 0.73, 1.7),
  rotworm: sheet(150, 84, 10, 58, 24, 44, 1.07, 2.3),
  troll: sheet(150, 128, 18, 74, 22, 66, 1.66, 3.4),
  orc: sheet(160, 126, 27, 82, 25, 66, 1.5, 3.2),
  minotaur: sheet(172, 144, 26, 88, 22, 66, 1.73, 3.5),
  skeleton: sheet(162, 124, 12, 78, 16, 66, 1.2, 2.4),
  cyclops: sheet(202, 162, 18, 98, 26, 70, 1.9, 3.7),
  demon: sheet(214, 152, 34, 106, 26, 70, 2.05, 3.8),
  dragon: sheet(204, 138, 12, 100, 42, 44, 2.3, 4),
  // Nestes dois a cabeça é o ponto mais alto: o boss fica com 3,3 heróis (2,65 × 1,25) para a barra de vida não a esconder.
  hydra: sheet(208, 146, 14, 120, 44, 48, 2.5, 2.65),
  titan: sheet(250, 168, 24, 108, 30, 64, 2.5, 2.65),
};
export const sheetOf = (name: string): Sheet => MONSTERS[name.split("-")[0]] ?? HERO;

/** Quanto o desenho cresce na luta para ficar do tamanho da criatura. */
export function sizeOf(name: string, boss = false): number {
  const { tall, top } = sheetOf(name);
  return (tall[boss ? 1 : 0] * HERO_TOP) / top;
}

/** Quem já tem os desenhos novos, animados por fantoche. */
const DRAWN = new Set(["warrior", "mage", "druid", "priest", "warlock", "archer", "arbalist", "rat", "bug", "rotworm", "troll", "orc", "minotaur", "skeleton", "cyclops", "demon", "dragon", "hydra", "titan"]);

/** Arquivo do desenho. O chefe tem folha própria, maior, com o mesmo tamanho de ponto. */
export function fileOf(name: string, boss = false): string {
  const [monster, element] = name.split("-");
  return `luta/${monster}${boss ? "-chefe" : ""}${element ? `-${element}` : ""}.${DRAWN.has(monster) ? "webp" : "png"}`;
}

/** O mesmo boneco para os menus, recortado por prototipo/tools/menu_figures.py: a folha inteira ocupa até 28 MB aberta. */
export const menuFileOf = (name: string, still: boolean): string => `luta/menu/${name}${still ? "-quieto" : ""}.webp`;
export const IDLE_FRAMES = MOVES.idle[1];

/** Quadro de um movimento em `t`, de 0 a 1. */
export function cellOf(move: Move, t: number): readonly [column: number, row: number] {
  const [row, frames] = MOVES[move];
  const loops = move === "idle" || move === "run";
  const at = loops ? Math.floor((t - Math.floor(t)) * frames) : Math.round(Math.max(0, Math.min(1, t)) * (frames - 1));
  return [Math.min(frames - 1, at), row];
}

/** Ponto do lançamento depois de `since` segundos: ergue a arma e fica sustentando a magia. */
export function chantAt(since: number): number {
  const lift = since / 0.35;
  if (lift < 1) return lift * HELD;
  const hold = (since - 0.35) / 1.1;
  return HELD + (1 - HELD) * (hold - Math.floor(hold));
}

/** Magias: largura, altura e número de quadros de cada folha. */
export const SPELLS = {
  "bola-fogo": [84, 40, 8],
  "bola-luz": [84, 32, 8],
  "bola-trevas": [84, 40, 8],
  "bola-raio": [64, 44, 8],
  "bola-gelo": [84, 40, 8],
  "bola-terra": [76, 44, 8],
  "golpe-fogo": [152, 152, 18],
  "golpe-luz": [116, 200, 18],
  "golpe-trevas": [132, 132, 20],
  "golpe-raio": [128, 128, 14],
  "golpe-gelo": [156, 140, 20],
  "golpe-terra": [156, 132, 20],
  "golpe-fisico": [152, 72, 16],
  cura: [84, 116, 18],
  corte: [132, 120, 10],
  giro: [176, 72, 14],
  impacto: [72, 72, 8],
  estilhaco: [72, 72, 8],
} as const satisfies Record<string, readonly [number, number, number]>;
export type SpellArt = keyof typeof SPELLS;
/** Desenhos que nascem do chão: distância entre o chão e a borda de baixo. Os outros ficam centrados no alvo. */
export const GROUND: Partial<Record<SpellArt, number>> = { "golpe-luz": 14, "golpe-gelo": 14, "golpe-terra": 14, "golpe-fisico": 2, cura: 10 };
