// Posições e luzes da vila. Gerado por prototipo/tools/village_art.py; não edite à mão.

/** Ponto de luz relativo ao canto da figura: [x, y, raio, cor, tem chama]. */
export type VillageLight = readonly [x: number, y: number, radius: number, color: string, fire: number];

export interface VillageArt {
  /** Ponto da figura que encosta no chão. */
  foot: readonly [x: number, y: number];
  /** Largura e profundidade que ninguém atravessa. */
  solid: readonly [width: number, depth: number] | null;
  lights: readonly VillageLight[];
  smoke: readonly (readonly [x: number, y: number])[];
}

export const MAP = { width: 1280, height: 960, start: [540, 690] } as const;
/** Lago: centro e raios. */
export const POND = [640, 878, 128, 38] as const;

export const ART: Readonly<Record<string, VillageArt>> = {
  "temple-1": { foot: [131, 163], solid: [224, 100], lights: [[131, 119, 60, "#ffd27a", 0], [131, 44, 34, "#8fe9ff", 0], [13, 126, 48, "#ff9a3c", 1], [249, 126, 48, "#ff9a3c", 1]], smoke: [] },
  "temple-2": { foot: [153, 192], solid: [224, 100], lights: [[153, 141, 60, "#ffd27a", 0], [153, 49, 34, "#8fe9ff", 0], [13, 155, 48, "#ff9a3c", 1], [293, 155, 48, "#ff9a3c", 1]], smoke: [] },
  "temple-3": { foot: [175, 307], solid: [224, 100], lights: [[51, 106, 26, "#8fe9ff", 0], [299, 106, 26, "#8fe9ff", 0], [175, 249, 60, "#ffd27a", 0], [175, 141, 34, "#8fe9ff", 0], [13, 270, 48, "#ff9a3c", 1], [337, 270, 48, "#ff9a3c", 1]], smoke: [] },
  "training-1": { foot: [141, 125], solid: [196, 62], lights: [[81, 88, 26, "#ffb84a", 0], [201, 88, 26, "#ffb84a", 0]], smoke: [] },
  "training-2": { foot: [157, 147], solid: [196, 62], lights: [[89, 96, 26, "#ffb84a", 0], [225, 96, 26, "#ffb84a", 0]], smoke: [] },
  "training-3": { foot: [174, 179], solid: [196, 62], lights: [[97, 116, 26, "#ffb84a", 0], [251, 116, 26, "#ffb84a", 0]], smoke: [] },
  "forge-1": { foot: [102, 174], solid: [182, 62], lights: [[68, 160, 76, "#ff7a1f", 0]], smoke: [[155, -2]] },
  "forge-2": { foot: [118, 198], solid: [182, 62], lights: [[71, 184, 76, "#ff7a1f", 0]], smoke: [[187, -2]] },
  "forge-3": { foot: [132, 220], solid: [182, 62], lights: [[74, 206, 76, "#ff7a1f", 0]], smoke: [[215, -2], [61, -2]] },
  "alchemy-1": { foot: [97, 166], solid: [142, 62], lights: [[97, 65, 44, "#7dffb0", 0], [133, 128, 26, "#7dffb0", 0], [23, 134, 44, "#5dff9a", 0]], smoke: [[51, -2]] },
  "alchemy-2": { foot: [107, 243], solid: [142, 62], lights: [[179, 111, 26, "#7dffb0", 0], [107, 123, 44, "#7dffb0", 0], [143, 189, 26, "#7dffb0", 0], [23, 211, 44, "#5dff9a", 0]], smoke: [[51, 49]] },
  "alchemy-3": { foot: [115, 283], solid: [142, 62], lights: [[195, 133, 26, "#7dffb0", 0], [197, 16, 30, "#d0a2ee", 0], [115, 148, 44, "#7dffb0", 0], [151, 217, 26, "#7dffb0", 0], [23, 251, 44, "#5dff9a", 0]], smoke: [[51, 67]] },
  "depot-1": { foot: [123, 131], solid: [210, 62], lights: [[49, 87, 26, "#ffb84a", 0], [197, 87, 26, "#ffb84a", 0]], smoke: [] },
  "depot-2": { foot: [163, 151], solid: [210, 62], lights: [[75, 95, 26, "#ffb84a", 0], [251, 95, 26, "#ffb84a", 0]], smoke: [] },
  "depot-3": { foot: [176, 167], solid: [210, 62], lights: [[75, 101, 26, "#ffb84a", 0], [277, 101, 26, "#ffb84a", 0]], smoke: [] },
  "gate-1": { foot: [100, 143], solid: [204, 40], lights: [[100, 103, 60, "#e8f0a0", 0], [30, 73, 46, "#ff9a3c", 1], [170, 73, 46, "#ff9a3c", 1]], smoke: [] },
  "gate-2": { foot: [106, 178], solid: [204, 40], lights: [[106, 138, 60, "#e8f0a0", 0], [34, 108, 46, "#ff9a3c", 1], [178, 108, 46, "#ff9a3c", 1]], smoke: [] },
  "gate-3": { foot: [118, 253], solid: [204, 40], lights: [[118, 213, 60, "#e8f0a0", 0], [44, 183, 46, "#ff9a3c", 1], [192, 183, 46, "#ff9a3c", 1]], smoke: [] },
  "oak": { foot: [55, 128], solid: [26, 14], lights: [], smoke: [] },
  "pine": { foot: [41, 125], solid: [24, 12], lights: [], smoke: [] },
  "bush": { foot: [27, 31], solid: [40, 12], lights: [], smoke: [] },
  "lamp": { foot: [12, 92], solid: [12, 8], lights: [[12, 18, 58, "#ffc05a", 0]], smoke: [] },
  "fountain": { foot: [76, 127], solid: [150, 56], lights: [[76, 21, 40, "#8fe9ff", 0]], smoke: [] },
  "logs": { foot: [53, 52], solid: [84, 22], lights: [], smoke: [] },
  "flowers": { foot: [28, 18], solid: null, lights: [], smoke: [] },
};

export const PLACE_SPOTS = {
  gate: [640, 200],
  temple: [640, 540],
  forge: [262, 440],
  training: [1018, 440],
  alchemy: [262, 790],
  depot: [1018, 790],
} as const;

export const PROPS: readonly (readonly [art: string, x: number, y: number])[] = [
  ["fountain", 640, 722], ["lamp", 520, 640], ["lamp", 760, 640], ["lamp", 500, 330], ["lamp", 780, 330],
  ["lamp", 380, 850], ["lamp", 900, 850], ["lamp", 380, 545], ["lamp", 900, 545], ["logs", 130, 470],
  ["logs", 118, 805], ["bush", 520, 875], ["bush", 762, 885], ["bush", 395, 640], ["bush", 885, 640],
  ["bush", 560, 312], ["bush", 720, 312], ["bush", 150, 640], ["bush", 1130, 650], ["flowers", 450, 690],
  ["flowers", 840, 700], ["flowers", 330, 650], ["flowers", 960, 640], ["flowers", 480, 900], ["flowers", 800, 905],
  ["flowers", 400, 320], ["flowers", 880, 330], ["flowers", 170, 590], ["flowers", 1110, 600], ["flowers", 600, 830],
  ["flowers", 700, 832], ["oak", 345, 610], ["oak", 945, 600], ["pine", 395, 415], ["pine", 880, 410],
  ["oak", 1175, 640], ["pine", 110, 660], ["pine", 18, 105], ["oak", 80, 131], ["pine", 134, 105],
  ["pine", 190, 131], ["oak", 255, 105], ["pine", 313, 131], ["pine", 360, 105], ["oak", 431, 131],
  ["pine", 476, 105], ["pine", 767, 131], ["oak", 826, 105], ["pine", 892, 131], ["pine", 954, 105],
  ["oak", 1011, 131], ["pine", 1072, 105], ["pine", 1119, 131], ["oak", 1187, 105], ["pine", 1233, 131],
  ["pine", 6, 250], ["oak", 1258, 264], ["pine", 55, 316], ["pine", 1236, 330], ["oak", 13, 382],
  ["pine", 1265, 396], ["pine", 44, 448], ["oak", 1226, 462], ["pine", 21, 514], ["pine", 1269, 528],
  ["oak", 56, 580], ["pine", 1224, 594], ["pine", 20, 646], ["oak", 1262, 660], ["pine", 54, 712],
  ["pine", 1229, 726], ["oak", 17, 778], ["pine", 1273, 792], ["pine", 56, 844], ["oak", 1238, 858],
  ["pine", 18, 910], ["pine", 1274, 924], ["oak", 45, 976], ["pine", 1239, 990], ["pine", 58, 962],
  ["oak", 121, 976], ["pine", 196, 962], ["pine", 257, 976], ["oak", 330, 962], ["pine", 394, 976],
  ["pine", 454, 962], ["oak", 857, 962], ["pine", 915, 976], ["pine", 984, 962], ["oak", 1051, 976],
  ["pine", 1118, 962], ["pine", 1177, 976], ["oak", 1244, 962],
];
