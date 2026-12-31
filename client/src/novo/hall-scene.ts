// Fundo da tela de entrada: o salão dos vitrais com os sete heróis. Desenho aprovado em prototipo/tela-inicial/tela-3-salao.html.
import type { ClassId } from "../../../shared/catalog.js";
import type { HuntId } from "../../../shared/dungeons.js";
import { isSaving } from "./energy.js";
import { IDLE_FRAMES, menuFileOf } from "./sheets.js";

const SIZE = { width: 1920, height: 1080 };
/** Parte da sobra cortada de cima quando a janela não tem a proporção do palco. */
const CUT_TOP = 0.3;
const PLACE: HuntId = "glassCathedral";
/** Quadro do boneco no menu e distância do pé até a borda de baixo, em pontos do palco. */
const FIGURE = { width: 288, height: 264, foot: 42 };

/** Meio do corpo, chão, tamanho e se olha para a esquerda. Quem está atrás vem primeiro. */
const HEROES: readonly (readonly [ClassId, x: number, floor: number, scale: number, flip?: true])[] = [
  ["priest", 120, 854, 1.31], ["archer", 400, 854, 1.31], ["mage", 262, 924, 1.38],
  ["warlock", 1800, 854, 1.31, true], ["arbalist", 1530, 854, 1.31, true], ["druid", 1665, 924, 1.38, true],
  ["warrior", 575, 936, 1.45],
];
type Glow = readonly [x: number, y: number, radius: number, color: string];
const WINDOWS: readonly Glow[] = [
  [960, 270, 620, "#ffd88a90"], [-100, 400, 260, "#7ab0ff66"], [60, 400, 260, "#ffd07066"], [220, 400, 260, "#ff8aa066"], [1860, 400, 260, "#7ab0ff66"],
];
const STAVES: readonly Glow[] = [
  [355, 790, 110, "#ff6a2a80"], [1570, 770, 100, "#4dff9a60"], [1722, 715, 100, "#b45cff70"], [195, 710, 110, "#ffe08a70"],
];
const BEAMS = [["#7ab0ff", 27], ["#ffd070", 0], ["#ff8aa0", -27]] as const;

const glow = ([x, y, radius, color]: Glow): string =>
  `<i class="hall-glow" style="left:${x - radius}px;top:${y - radius}px;width:${radius * 2}px;height:${radius * 2}px;--c:${color}"></i>`;

function hero([cls, x, floor, scale, flip]: (typeof HEROES)[number], still: boolean): string {
  const width = FIGURE.width * scale, height = FIGURE.height * scale;
  // Cada um respira no seu tempo.
  return `<i class="hall-shadow" style="left:${x - 55 * scale}px;top:${floor - 12 * scale}px;width:${110 * scale}px;height:${22 * scale}px"></i>
    <i class="hall-hero" style="--w:${width}px;left:${x - width / 2}px;top:${floor - height + FIGURE.foot * scale}px;height:${height}px;scale:${flip ? -1 : 1} 1;animation-delay:${-(x % 13) / 10}s;background-image:url(/assets/novo/${menuFileOf(cls, still)});background-size:${still ? "" : `${width * IDLE_FRAMES}px `}100%"></i>`;
}

const layers = (): string => ["ceu", "longe", "perto"].map((part) => `<i class="hall-${part}" style="background-image:url(/assets/novo/fase/${PLACE}-${part}.webp)"></i>`).join("");

function stageOf(still: boolean): string {
  const beams = BEAMS.map(([color, turn]) => `<i class="hall-beam" style="rotate:${turn}deg;--c:${color}"></i>`).join("");
  return `<div class="hall-stage">${layers()}<i class="hall-tint"></i>${WINDOWS.map(glow).join("")}${beams}${HEROES.map((one) => hero(one, still)).join("")}${STAVES.map(glow).join("")}</div><i class="hall-shade"></i><canvas></canvas>`;
}

const DUST = { count: 60, colors: ["#ffe6a1", "#a9c8ff", "#ffb0c4"], rise: 0.008, size: 7 };
/** Um grão de luz por cor, desenhado uma vez. */
function dustSprite(color: string): HTMLCanvasElement {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 32;
  const brush = sprite.getContext("2d")!;
  const light = brush.createRadialGradient(16, 16, 0, 16, 16, 16);
  light.addColorStop(0, "#fff");
  light.addColorStop(0.2, color);
  light.addColorStop(1, "#0000");
  brush.fillStyle = light;
  brush.fillRect(0, 0, 32, 32);
  return sprite;
}

/** Poeira iluminada que sobe devagar. Todos os grãos nascem aqui: a animação não cria nada. */
function createDust(canvas: HTMLCanvasElement): (seconds: number) => void {
  const brush = canvas.getContext("2d")!;
  const sprites = DUST.colors.map(dustSprite);
  const grains = Array.from({ length: DUST.count }, (_, i) => ({ x: Math.random(), y: Math.random(), scale: 0.5 + Math.random(), phase: Math.random() * 6.28, sprite: sprites[i % sprites.length] }));
  return (seconds) => {
    brush.clearRect(0, 0, canvas.width, canvas.height);
    brush.globalCompositeOperation = "lighter";
    for (const { x, y, scale, phase, sprite } of grains) {
      const height = (((y - seconds * DUST.rise * scale) % 1) + 1) % 1;
      const side = DUST.size * 2 * scale;
      brush.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(seconds * 0.9 + phase));
      brush.drawImage(sprite, (x + Math.sin(seconds * 0.6 + phase) * 0.012) * canvas.width - side / 2, height * canvas.height - side / 2, side, side);
    }
  };
}

export interface HallScene { show(visible: boolean): void }

/** `show` pode ser chamado a cada redesenho: a cena só é montada ao abrir e some da memória ao fechar. */
export function createHallScene(root: HTMLElement, calm: boolean): HallScene {
  let frame = 0;
  let open = false;

  function fit(): void {
    const stage = root.querySelector<HTMLElement>(".hall-stage")!;
    const canvas = root.querySelector("canvas")!;
    const scale = Math.max(innerWidth / SIZE.width, innerHeight / SIZE.height);
    stage.style.transform = `translate(${(innerWidth - SIZE.width * scale) / 2}px,${(innerHeight - SIZE.height * scale) * CUT_TOP}px) scale(${scale})`;
    canvas.width = innerWidth;
    canvas.height = innerHeight;
  }

  function start(): void {
    const still = calm || isSaving();
    root.innerHTML = stageOf(still);
    root.toggleAttribute("data-still", still);
    fit();
    addEventListener("resize", fit);
    if (still) return;
    const drawDust = createDust(root.querySelector("canvas")!);
    const step = (now: number): void => {
      drawDust(now / 1000);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }

  function stop(): void {
    cancelAnimationFrame(frame);
    removeEventListener("resize", fit);
    root.innerHTML = "";
  }

  return {
    show(visible) {
      if (visible === open) return;
      open = visible;
      if (visible) start();
      else stop();
    },
  };
}
