// O que há na vila e onde. As posições tiradas do desenho ficam em village-layout.ts, gerado com ele.
import { SPOTS } from "./village-layout.js";

export { COVERS, LIGHTS, NIGHT_LIGHTS, SMOKE, SOLIDS } from "./village-layout.js";

/** Retângulo no mapa: esquerda, topo, direita e base. */
export type Box = readonly [left: number, top: number, right: number, bottom: number];
/** Centro e raios. */
export type Oval = readonly [x: number, y: number, radiusX: number, radiusY: number];
export type Light = readonly [x: number, y: number, radius: number, color: string];

export interface PlaceSpot {
  /** Frente da porta: onde o boneco para. */
  door: readonly [x: number, y: number];
  /** Parte do desenho que pode ser tocada. */
  area: Box;
  /** Nomes das três fases, na ordem de predios.jpg. */
  phases: readonly [string, string, string];
}

export const MAP = { width: 1632, height: 996, start: [730, 640] } as const;

export const PLACE_SPOTS = {
  gate: { ...SPOTS.gate, phases: ["Cerca", "Portão de pedra", "Fortaleza"] },
  temple: { ...SPOTS.temple, phases: ["Pequeno", "Capela", "Grande templo"] },
  forge: { ...SPOTS.forge, phases: ["Oficina", "Forja reforçada", "Grande fundição"] },
  training: { ...SPOTS.training, phases: ["Campo", "Quartel", "Academia militar"] },
  alchemy: { ...SPOTS.alchemy, phases: ["Cabana", "Laboratório", "Torre mágica"] },
  depot: { ...SPOTS.depot, phases: ["Abrigo", "Armazém", "Cofre"] },
} as const satisfies Record<string, PlaceSpot>;
/** Linhas de predios.jpg. */
export const PHASE_ROWS = ["temple", "forge", "training", "alchemy", "depot", "gate"] as const;

export const OVALS: readonly Oval[] = [
  [818, 968, 254, 92], // lago
  [850, 622, 96, 64], // fonte
];

/** Brilhos que piscam na água do lago e da fonte. */
export const SPARKLES = [[640, 950], [700, 925], [752, 900], [812, 922], [850, 905], [890, 940], [1000, 950], [806, 606], [894, 606], [826, 628], [876, 630]] as const;
/** Onde treina quem não está caçando. O último valor vira o boneco para a esquerda. */
export const TRAINING_SPOTS = [[1278, 420, false], [1336, 416, false], [1392, 420, false], [1306, 452, false], [1364, 456, false], [1424, 446, true], [1222, 482, false]] as const;
