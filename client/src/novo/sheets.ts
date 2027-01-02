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
  // Pintados por ink.py.
  wolf: sheet(144, 84, 11, 62, 42, 84, 1.1, 2.3),
  lynx: sheet(118, 80, 10, 58, 32, 74, 1.05, 2.2),
  iceSpirit: sheet(124, 108, 16, 84, 26, 60, 1.45, 2.9),
  giantMole: sheet(140, 62, 12, 43, 43, 48, 0.72, 1.6),
  centipede: sheet(130, 76, 18, 42, 41, 46, 0.7, 1.55),
  firefly: sheet(104, 90, 23, 57, 27, 60, 0.95, 1.9),
  lunaMoth: sheet(104, 108, 33, 60, 33, 60, 1, 2.1),
  cockroach: sheet(142, 96, 28, 36, 39, 43, 0.6, 1.4),
  thief: sheet(136, 84, 12, 66, 20, 40, 1.1, 2.3),
  bat: sheet(116, 104, 30, 57, 28, 60, 0.95, 1.95),
  zombie: sheet(142, 78, 6, 69, 21, 42, 1.15, 2.35),
  wraith: sheet(120, 106, 21, 78, 25, 60, 1.3, 2.7),
  electricEel: sheet(122, 82, 14, 57, 42, 47, 0.95, 2),
  sparkToad: sheet(106, 80, 7, 51, 26, 54, 0.85, 1.9),
  electricSlime: sheet(150, 84, 6, 48, 39, 44, 0.8, 1.9),
  fireAnt: sheet(138, 104, 39, 45, 42, 47, 0.75, 1.7),
  salamander: sheet(150, 62, 13, 41, 52, 57, 0.68, 1.5),
  emberWasp: sheet(100, 100, 28, 60, 29, 60, 1, 2.1),
  boneArcher: sheet(148, 100, 20, 72, 22, 44, 1.2, 2.4),
  boneHound: sheet(166, 86, 13, 60, 52, 108, 1, 2.2),
  shadowSpider: sheet(152, 108, 34, 57, 46, 51, 0.95, 2.1),
  cursedMiner: sheet(148, 110, 24, 72, 22, 44, 1.2, 2.5),
  blindCrawler: sheet(160, 80, 19, 48, 42, 47, 0.8, 1.8),
  cobra: sheet(142, 92, 16, 66, 36, 40, 1.1, 2.5),
  crocodile: sheet(180, 62, 13, 36, 58, 65, 0.6, 1.3),
  swampWitch: sheet(170, 106, 11, 84, 25, 43, 1.4, 2.9),
  spearTroll: sheet(232, 178, 29, 108, 35, 59, 1.8, 3.4),
  caveBear: sheet(224, 124, 21, 90, 63, 131, 1.5, 3),
  acolyte: sheet(166, 118, 26, 81, 24, 47, 1.35, 2.7),
  livingStatue: sheet(212, 150, 20, 105, 32, 58, 1.75, 3.3),
  wisp: sheet(108, 84, 12, 66, 22, 60, 1.1, 2.3),
  quartzGolem: sheet(234, 150, 29, 117, 35, 67, 1.95, 3.5),
  thunderHarpy: sheet(168, 148, 40, 84, 41, 60, 1.4, 2.9),
  thunderRam: sheet(170, 108, 13, 78, 50, 102, 1.3, 2.7),
  orcShaman: sheet(196, 136, 13, 96, 29, 51, 1.6, 3.1),
  hellhound: sheet(172, 110, 15, 78, 55, 114, 1.3, 2.7),
  yeti: sheet(230, 152, 34, 114, 34, 64, 1.9, 3.6),
  mammoth: sheet(264, 141, 15, 110, 71, 146, 2.2, 3.7),
  iceBarbarian: sheet(210, 134, 20, 102, 31, 56, 1.7, 3.2),
  ghoul: sheet(158, 108, 20, 78, 23, 49, 1.3, 2.7),
  necromancer: sheet(162, 122, 12, 84, 25, 48, 1.4, 2.9),
  vampire: sheet(178, 104, 13, 87, 26, 53, 1.45, 3),
  carnivorousPlant: sheet(178, 130, 37, 78, 40, 44, 1.3, 2.7),
  gorgon: sheet(178, 112, 21, 87, 26, 46, 1.45, 3),
  forgeDwarf: sheet(132, 86, 15, 63, 19, 41, 1.05, 2.2),
  lightElemental: sheet(112, 100, 13, 81, 24, 60, 1.35, 2.7),
  goldenGolem: sheet(228, 148, 29, 114, 34, 68, 1.9, 3.5),
  lion: sheet(154, 102, 14, 69, 49, 100, 1.15, 2.4),
  gladiator: sheet(184, 134, 24, 90, 27, 51, 1.5, 3),
  griffin: sheet(220, 140, 18, 102, 70, 145, 1.7, 3.3),
  gargoyle: sheet(186, 144, 38, 90, 32, 50, 1.5, 3),
  stormMage: sheet(182, 118, 12, 90, 27, 47, 1.5, 3),
  drownedPirate: sheet(172, 126, 16, 84, 25, 48, 1.4, 2.9),
  triton: sheet(184, 140, 24, 90, 30, 49, 1.5, 3),
  abyssCrab: sheet(220, 150, 37, 72, 60, 67, 1.2, 2.6),
  drake: sheet(180, 122, 16, 87, 58, 119, 1.45, 3),
  magmaScorpion: sheet(178, 128, 36, 72, 50, 55, 1.2, 2.6),
  ifrit: sheet(196, 108, 7, 96, 29, 50, 1.6, 3.1),
  wyvern: sheet(244, 144, 18, 108, 73, 152, 1.8, 3.4),
  basilisk: sheet(180, 96, 16, 63, 59, 123, 1.05, 2.3),
  fallenAngel: sheet(220, 188, 42, 108, 50, 61, 1.8, 3.4),
  nightmare: sheet(212, 140, 14, 105, 66, 137, 1.75, 3.3),
  corruptPaladin: sheet(190, 122, 20, 93, 28, 50, 1.55, 3.1),
  deathKnight: sheet(204, 164, 26, 99, 30, 55, 1.65, 3.2),
  livingArmor: sheet(202, 140, 29, 99, 30, 53, 1.65, 3.2),
  royalMummy: sheet(196, 126, 14, 96, 29, 55, 1.6, 3.1),
  beholder: sheet(110, 114, 17, 90, 27, 60, 1.5, 3),
  soulDevourer: sheet(142, 132, 20, 102, 31, 60, 1.7, 3.3),
  solarEagle: sheet(184, 168, 50, 90, 54, 60, 1.5, 3),
  cloudGiant: sheet(264, 188, 18, 132, 40, 78, 2.2, 3.8),
  goldenDragon: sheet(278, 172, 21, 126, 87, 180, 2.1, 3.8),
  lightningGuard: sheet(202, 166, 29, 99, 30, 53, 1.65, 3.2),
  chimera: sheet(212, 142, 19, 108, 67, 139, 1.8, 3.4),
  royalSorcerer: sheet(194, 134, 14, 96, 29, 54, 1.6, 3.1),
  giantScarab: sheet(188, 118, 20, 66, 45, 50, 1.1, 2.4),
  sandGolem: sheet(240, 160, 32, 120, 36, 76, 2, 3.6),
  sphinx: sheet(210, 148, 19, 108, 63, 129, 1.8, 3.4),
  phoenix: sheet(180, 172, 50, 96, 54, 60, 1.6, 3.2),
  ashLord: sheet(220, 160, 20, 108, 32, 57, 1.8, 3.4),
  magmaDragon: sheet(278, 172, 21, 126, 89, 184, 2.1, 3.8),
  nagaWarrior: sheet(154, 164, 36, 96, 43, 48, 1.6, 3.1),
  ancientTurtle: sheet(224, 132, 17, 96, 70, 144, 1.6, 3.2),
  crystalKnight: sheet(202, 148, 19, 99, 30, 53, 1.65, 3.2),
  stainedGolem: sheet(240, 154, 29, 120, 36, 69, 2, 3.6),
  glassSeraph: sheet(172, 138, 23, 108, 49, 60, 1.8, 3.4),
  bronzeColossus: sheet(276, 178, 35, 138, 41, 75, 2.3, 3.9),
  behemoth: sheet(286, 158, 20, 126, 83, 172, 2.1, 3.8),
  stormElemental: sheet(138, 128, 17, 102, 32, 60, 1.7, 3.3),
  kraken: sheet(228, 164, 36, 114, 50, 60, 1.9, 3.6),
  leviathan: sheet(242, 184, 46, 126, 76, 84, 2.1, 3.8),
  wendigo: sheet(230, 144, 26, 114, 34, 59, 1.9, 3.5),
  darkEnt: sheet(266, 172, 34, 132, 40, 69, 2.2, 3.8),
  shadowWorm: sheet(204, 120, 23, 78, 69, 76, 1.3, 2.8),
  sunLion: sheet(184, 116, 16, 81, 56, 116, 1.35, 2.8),
  sunGuardian: sheet(214, 166, 30, 105, 32, 57, 1.75, 3.3),
  sunHerald: sheet(208, 178, 39, 108, 44, 55, 1.8, 3.4),
  brakkar: sheet(244, 156, 15, 120, 36, 56, 2.1, 3.1),
  ignivar: sheet(256, 160, 17, 120, 36, 56, 2.1, 3.1),
  skadryn: sheet(254, 158, 16, 120, 36, 56, 2.1, 3.1),
  voltharion: sheet(252, 162, 17, 120, 36, 56, 2.1, 3.1),
  morgrum: sheet(232, 156, 14, 120, 36, 56, 2.1, 3.1),
  serapheon: sheet(254, 164, 21, 120, 39, 56, 2.1, 3.1),
  nyxara: sheet(258, 164, 17, 120, 46, 56, 2.1, 3.1),
  ashkaryn: sheet(272, 176, 25, 128, 38, 60, 2.3, 3.3),
};
export const sheetOf = (name: string): Sheet => MONSTERS[name.split("-")[0]] ?? HERO;

/** Quanto o desenho cresce na luta para ficar do tamanho da criatura. */
export function sizeOf(name: string, boss = false): number {
  const { tall, top } = sheetOf(name);
  return (tall[boss ? 1 : 0] * HERO_TOP) / top;
}

/** Quem já tem os desenhos novos, animados por fantoche. */
const DRAWN = new Set(["warrior", "mage", "druid", "priest", "warlock", "archer", "arbalist", ...Object.keys(MONSTERS)]);

/** Arquivo do desenho. O chefe tem folha própria, maior, com o mesmo tamanho de ponto. */
export function fileOf(name: string, boss = false): string {
  const [monster, element] = name.split("-");
  return `luta/${monster}${boss ? "-chefe" : ""}${element ? `-${element}` : ""}.${DRAWN.has(monster) ? "webp" : "png"}`;
}

/** O herói na luta e na vila, no tamanho em que é desenhado, feito por prototipo/tools/hero_sheets.py: a folha inteira ocupa 28 MB aberta, e esta, 9. */
export const sceneFileOf = (name: string, boss = false): string => (sheetOf(name) === HERO ? `luta/cena/${name}.webp` : fileOf(name, boss));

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
