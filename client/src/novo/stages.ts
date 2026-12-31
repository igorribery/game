// Cenário da luta de cada masmorra, em três camadas de 540 pontos de altura.
import type { HuntId } from "../../../shared/dungeons.js";
import { MARKS } from "./stage-marks.js";

/** `color` é a cor do clarão. Na chama é o nome da folha dela ("azul", "roxa"...), e sem ele vale a comum. */
export type Mark = readonly [kind: "fire" | "light" | "flame" | "smoke", x: number, y: number, radius: number, color?: string];

export const marksOf = (hunt: HuntId): readonly Mark[] => MARKS[hunt];
/** As três camadas juntas em uma imagem pequena, para a tela de masmorras. */
export const cardOf = (hunt: HuntId): string => `/assets/novo/fase/${hunt}-cartao.webp`;
/** A mesma imagem em tamanho de lista, com menos da metade do peso. */
export const miniOf = (hunt: HuntId): string => `/assets/novo/fase/${hunt}-mini.webp`;

/** Camadas do fundo para a frente: quanto cada uma anda com a câmera e onde começa, em pontos da tela. */
export const LAYERS = [
  { part: "ceu", speed: 0.08, x: 0, y: 0 },
  { part: "longe", speed: 0.3, x: 300, y: 20 },
  { part: "perto", speed: 1, x: 0, y: 0 },
] as const;
/** Largura da camada da frente, que se repete com as luzes dela. */
export const STAGE_WIDTH = 2880;
/** Folha de chamas: uma linha por tamanho, desenhada na metade do ponto da tela. */
export const FLAMES = { sizes: [8, 13, 17, 30, 38], cell: 40, frames: 20, seconds: 1.5 };
