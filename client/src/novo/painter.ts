// Ferramentas de desenho da cena: imagens, brilhos, bonecos, barras e textos.
// A cena é pintada em baixa resolução (buffer) e ampliada `scale` vezes; os textos vão direto na tela.
import { clamp01 } from "./easing.js";
import { FLAMES } from "./stages.js";
import { SHEET, SPELLS, type Sheet, type SpellArt } from "./sheets.js";
import { openSheet } from "./sheet-store.js";

/** Altura da luta em pontos do cenário e pontos da tela para cada um deles: 540 no total. */
export const VIEW_HEIGHT = 480;
export const SCALE = 1.125;
const FRAMES = 10;
/** Lado de cada peça na folha da classe e no chão da luta. */
const ITEM = { cell: 64, drawn: 32 };
const ASSETS = "/assets/novo/";
/** A mesma letra das telas. Ela é mais larga que o tamanho pedido pela cena, por isso a redução. */
const fontOf = (size: number): string => `700 ${Math.round(size * 0.8)}px "Google Sans",sans-serif`;
const OUTLINE = "#120d18";
const SHADOW_COLOR = "#08050c";
/** Meia-lua de linhas que forma a sombra: [deslocamento vertical, largura relativa]. */
const SHADOW = [[-3, 0.7], [-2, 0.92], [-1, 1], [0, 1], [1, 0.92], [2, 0.7]] as const;

export interface SpriteOptions {
  scaleX?: number;
  scaleY?: number;
  flash?: boolean;
  alpha?: number;
  lift?: number;
  /** Vira o boneco para a esquerda. */
  flip?: boolean;
  shadow?: number;
}

export interface CelOptions {
  /** Aumento do desenho. O chefe já vem maior na folha dele. */
  scale?: number;
  alpha?: number;
  lift?: number;
  flip?: boolean;
  shadow?: number;
  /** Estica e achata o desenho a partir dos pés. */
  stretch?: readonly [x: number, y: number];
  /** Clarão do golpe: cor e força, de 0 a 1. */
  flash?: readonly [color: string, strength: number];
}

export interface StampOptions {
  scale?: number;
  alpha?: number;
  flip?: boolean;
  /** Em radianos. */
  turn?: number;
}

/** Largura e altura visíveis, em pontos do cenário, para a largura e a altura que a página oferece. */
export type SizeFor = (space: number, room: number) => readonly [width: number, height: number];
/** Menor e maior largura da luta, e o passo dela, que mantém a tela em pontos inteiros (8 × 1,125 = 9). */
const WIDTHS = { min: 520, max: 1704, step: 8 };
/** A luta tem altura fixa e mostra mais ou menos cenário, na proporção da área que a página oferece. */
export const battleSize: SizeFor = (space, room) => {
  const wide = room ? (VIEW_HEIGHT * space) / room : WIDTHS.min;
  return [Math.round(Math.max(WIDTHS.min, Math.min(WIDTHS.max, wide)) / WIDTHS.step) * WIDTHS.step, VIEW_HEIGHT];
};

/** Textos prontos guardados: os números se repetem, e contornar letras em todo quadro é caro. */
const LABELS = 220;
interface Label { canvas: HTMLCanvasElement; left: number; base: number }

function newCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export class Painter {
  /** Largura visível, em pontos do cenário. */
  width = 0;
  height = 0;
  /** Contexto do cenário, em baixa resolução. */
  low!: CanvasRenderingContext2D;
  /** Contexto da tela, para textos nítidos. */
  readonly high: CanvasRenderingContext2D;
  private buffer!: HTMLCanvasElement;
  private readonly images = new Map<string, HTMLImageElement>();
  private readonly flashes = new Map<string, HTMLCanvasElement>();
  private readonly scratch = newCanvas(1, 1);
  private readonly glows = new Map<string, HTMLCanvasElement>();
  private readonly labels = new Map<string, Label>();
  private readonly widths = new Map<string, number>();
  private strip: HTMLCanvasElement | null = null;
  private lettered = false;

  constructor(readonly canvas: HTMLCanvasElement, private readonly sizeFor = battleSize, private readonly folder = "cena/", private readonly scale = SCALE, private readonly density = 1) {
    this.high = canvas.getContext("2d")!;
  }

  /** Ajusta a largura ao espaço da página. Devolve se mudou. */
  fit(): boolean {
    const space = this.canvas.clientWidth;
    if (!space && this.width) return false; // escondido: mantém o último tamanho
    const [width, height] = this.sizeFor(space || 640, this.canvas.clientHeight);
    if (width === this.width && height === this.height) return false;
    this.width = width;
    this.height = height;
    this.canvas.width = width * this.scale;
    this.canvas.height = height * this.scale;
    this.buffer = newCanvas(width * this.density, height * this.density);
    this.low = this.buffer.getContext("2d")!;
    this.low.scale(this.density, this.density);
    this.low.imageSmoothingEnabled = false;
    return true;
  }

  /** Encaixa a posição no menor passo que o cenário mostra. */
  snap(value: number): number {
    return Math.round(value * this.density) / this.density;
  }

  image(name: string): HTMLImageElement {
    let image = this.images.get(name);
    if (!image) {
      image = new Image();
      image.src = ASSETS + name;
      this.images.set(name, image);
    }
    return image;
  }

  ready(name: string): HTMLImageElement | null {
    const image = this.image(name);
    return image.complete && image.naturalWidth ? image : null;
  }

  /** Deixa uma folha da luta pronta antes de ela aparecer. */
  prepare(file: string): void {
    openSheet(ASSETS + file);
  }

  glow(x: number, y: number, radius: number, color: string, alpha: number): void {
    if (radius < 2) return;
    const { low } = this;
    const before = low.globalAlpha;
    low.globalCompositeOperation = "lighter";
    low.globalAlpha = alpha * 0.6;
    low.drawImage(this.glowOf(color), x - radius, y - radius, radius * 2, radius * 2);
    low.globalCompositeOperation = "source-over";
    low.globalAlpha = before;
  }

  /** Mancha macia de sombra, achatada como o chão. */
  shade(x: number, y: number, radius: number, color: string, alpha: number): void {
    const { low } = this;
    low.globalAlpha = alpha;
    low.drawImage(this.glowOf(color), x - radius, y - radius * 0.5, radius * 2, radius);
    low.globalAlpha = 1;
  }

  /** Tinge o cenário inteiro. */
  tint(color: string): void {
    const { low } = this;
    low.globalCompositeOperation = "multiply";
    low.fillStyle = color;
    low.fillRect(0, 0, this.width, this.height);
    low.globalCompositeOperation = "source-over";
  }

  private glowOf(color: string): HTMLCanvasElement {
    let glow = this.glows.get(color);
    if (!glow) {
      glow = newCanvas(64, 64);
      const ctx = glow.getContext("2d")!;
      const long = color.length > 4;
      const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      gradient.addColorStop(0, color);
      gradient.addColorStop(0.4, color + (long ? "66" : "6"));
      gradient.addColorStop(1, color + (long ? "00" : "0"));
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 64, 64);
      this.glows.set(color, glow);
    }
    return glow;
  }

  /** Repete uma camada do fundo, deslocada pela câmera. Tudo em pontos da tela, para não haver emenda. */
  layer(name: string, offset: number, y = 0): void {
    const image = openSheet(ASSETS + name);
    if (!image) return;
    const { low, buffer } = this;
    const { width } = image;
    low.save();
    low.setTransform(1, 0, 0, 1, 0, 0);
    for (let x = -(((Math.round(offset) % width) + width) % width); x < buffer.width; x += width) low.drawImage(image, x, y);
    low.restore();
  }

  /** Chama do cenário, com a base em (x, y). `tint` é o nome da cor dela. */
  flame(x: number, y: number, size: number, time: number, tint = ""): void {
    const image = this.ready(`fase/chama${tint && `-${tint}`}.png`);
    if (!image) return;
    const { low } = this;
    const { sizes, cell, frames, seconds } = FLAMES;
    const row = sizes.findIndex((one) => one >= size);
    const frame = Math.floor((time / seconds) * frames) % frames;
    low.save();
    low.setTransform(1, 0, 0, 1, Math.round(x * this.density) - cell, Math.round(y * this.density) - cell * 2);
    low.drawImage(image, frame * cell, (row < 0 ? sizes.length - 1 : row) * cell, cell, cell, 0, 0, cell * 2, cell * 2);
    low.restore();
  }

  sprite(name: string, frame: number, x: number, y: number, options: SpriteOptions = {}): void {
    const file = `${this.folder}${name}.png`;
    const image = this.ready(file);
    if (!image) return;
    const { low } = this;
    const { scaleX = 1, scaleY = 1, alpha = 1, lift = 0, flip = false, shadow = 42 } = options;
    const width = image.naturalWidth / FRAMES;
    const height = image.naturalHeight;
    const drawnWidth = Math.round(width * scaleX);
    const drawnHeight = Math.round(height * scaleY);
    low.globalAlpha = 0.4 * alpha;
    low.fillStyle = SHADOW_COLOR;
    for (const [dy, spread] of SHADOW) low.fillRect(Math.round(x - (shadow / 2) * spread), y + dy, Math.round(shadow * spread), 1);
    low.globalAlpha = alpha;
    const source = options.flash ? this.whiteCopy(file, image) : image;
    low.save();
    low.translate(Math.round(x), Math.round(y - drawnHeight - lift));
    if (flip) low.scale(-1, 1);
    low.drawImage(source, frame * width, 0, width, height, -Math.round(drawnWidth / 2), 0, drawnWidth, drawnHeight);
    low.restore();
    low.globalAlpha = 1;
  }

  /** Um quadro das folhas da luta, com os pés em (x, y). */
  cel(file: string, { width, height, foot }: Sheet, [column, row]: readonly [number, number], x: number, y: number, options: CelOptions = {}): void {
    const image = openSheet(ASSETS + file);
    if (!image) return;
    const { low } = this;
    const { scale = 1, alpha = 1, lift = 0, flip = false, shadow = 42, flash, stretch } = options;
    const [wide, high] = stretch ?? [1, 1];
    const cellWidth = image.width / SHEET.columns, cellHeight = image.height / SHEET.rows;
    this.footprint(x, y, shadow, alpha);
    const source = flash && flash[1] > 0 ? this.lit(image, column * cellWidth, row * cellHeight, cellWidth, cellHeight, flash) : null;
    const drawnWidth = Math.round(width * scale * wide * this.density), drawnHeight = Math.round(height * scale * high * this.density);
    const left = Math.round(x * this.density - drawnWidth / 2), bottom = Math.round((y + (foot - 1) * scale * high - lift) * this.density);
    low.save();
    // Em pontos inteiros da tela: o desenho do mesmo tamanho sai igual ao original, e o resto é suavizado.
    low.setTransform(flip ? -1 : 1, 0, 0, 1, flip ? left + drawnWidth : left, bottom - drawnHeight);
    low.imageSmoothingEnabled = true;
    low.imageSmoothingQuality = "high";
    low.globalAlpha = alpha;
    if (source) low.drawImage(source, 0, 0, cellWidth, cellHeight, 0, 0, drawnWidth, drawnHeight);
    else low.drawImage(image, column * cellWidth, row * cellHeight, cellWidth, cellHeight, 0, 0, drawnWidth, drawnHeight);
    low.restore();
  }

  private footprint(x: number, y: number, width: number, alpha: number): void {
    if (!width) return;
    const { low } = this;
    low.fillStyle = SHADOW_COLOR;
    for (const [spread, strength] of [[1.15, 0.18], [0.9, 0.3]] as const) { // borda mais clara que o meio
      low.globalAlpha = strength * alpha;
      low.beginPath();
      low.ellipse(x, y - 1, (width / 2) * spread, Math.min(14, width * 0.11) * spread, 0, 0, 7);
      low.fill();
    }
    low.globalAlpha = 1;
  }

  /** Cópia de um quadro tingida pelo clarão do golpe. */
  private lit(image: ImageBitmap, x: number, y: number, width: number, height: number, [color, strength]: readonly [string, number]): HTMLCanvasElement {
    const { scratch } = this;
    if (scratch.width < width || scratch.height < height) {
      scratch.width = Math.max(scratch.width, width);
      scratch.height = Math.max(scratch.height, height);
    }
    const ctx = scratch.getContext("2d")!;
    ctx.clearRect(0, 0, scratch.width, scratch.height);
    ctx.drawImage(image, x, y, width, height, 0, 0, width, height);
    ctx.globalCompositeOperation = "source-atop";
    ctx.globalAlpha = Math.min(1, strength);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    return scratch;
  }

  /** Um quadro de magia, com o centro em (x, y). */
  stamp(name: SpellArt, progress: number, x: number, y: number, { scale = 1, alpha = 1, flip = false, turn = 0 }: StampOptions = {}): void {
    const image = this.ready(`luta/magia/${name}.png`);
    if (!image) return;
    const [width, height, frames] = SPELLS[name];
    const frame = Math.min(frames - 1, Math.floor(progress * frames));
    const { low } = this;
    low.save();
    low.globalAlpha = alpha;
    low.translate(this.snap(x), this.snap(y));
    if (turn) low.rotate(turn);
    if (flip) low.scale(-1, 1);
    low.drawImage(image, frame * width, 0, width, height, (-width * scale) / 2, (-height * scale) / 2, width * scale, height * scale);
    low.restore();
  }

  private whiteCopy(name: string, image: HTMLImageElement): HTMLCanvasElement {
    let copy = this.flashes.get(name);
    if (!copy) {
      copy = newCanvas(image.naturalWidth, image.naturalHeight);
      const ctx = copy.getContext("2d")!;
      ctx.drawImage(image, 0, 0);
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, copy.width, copy.height);
      this.flashes.set(name, copy);
    }
    return copy;
  }

  /** Peça no chão, tirada da folha da classe. */
  item(file: string, row: number, tier: number, x: number, y: number): void {
    const image = this.ready(file);
    if (image) this.low.drawImage(image, tier * ITEM.cell, row * ITEM.cell, ITEM.cell, ITEM.cell, x - ITEM.drawn / 2, y - ITEM.drawn + 1, ITEM.drawn, ITEM.drawn);
  }

  disc(x: number, y: number, radius: number, color: string): void {
    this.low.fillStyle = color;
    this.low.beginPath();
    this.low.arc(x, y, radius, 0, 7);
    this.low.fill();
  }

  /** Barra de `width` pontos da tela, centrada em `centerX`. `trail` é o rastro claro do que acabou de sair. */
  lifeBar(centerX: number, y: number, part: number, color: string, width = 46, trail = 0): void {
    const { low } = this;
    const filled = Math.round(width * clamp01(part));
    low.save();
    low.setTransform(1, 0, 0, 1, Math.round(centerX * this.density - width / 2), Math.round(y * this.density));
    low.fillStyle = OUTLINE;
    low.fillRect(-2, -2, width + 4, 9);
    low.fillStyle = "#4a3a40";
    low.fillRect(0, 0, width, 5);
    if (trail > part) {
      low.fillStyle = "#ffe9b0";
      low.fillRect(0, 0, Math.round(width * clamp01(trail)), 5);
    }
    low.fillStyle = color;
    low.fillRect(0, 0, filled, 5);
    low.fillStyle = "#ffffff55";
    low.fillRect(0, 0, filled, 2);
    low.restore();
  }

  /** Leva o cenário pronto para a tela, com o tremor pedido, em pontos da tela. */
  present(shakeX: number, shakeY: number): void {
    const { high, canvas } = this;
    high.imageSmoothingEnabled = false;
    high.globalAlpha = 1;
    high.fillStyle = "#0a0710";
    high.fillRect(0, 0, canvas.width, canvas.height);
    high.drawImage(this.buffer, Math.round(shakeX), Math.round(shakeY), canvas.width, canvas.height);
  }

  /** A letra do jogo já chegou? Antes disso nada é guardado, para não guardar a letra errada. */
  private hasFont(): boolean {
    this.lettered ||= document.fonts.check(fontOf(24));
    return this.lettered;
  }

  textWidth(text: string, size: number): number {
    const key = `${size}|${text}`;
    let width = this.widths.get(key);
    if (width === undefined) {
      this.high.font = fontOf(size);
      width = this.high.measureText(text).width;
      if (this.widths.size > LABELS) this.widths.clear();
      if (this.hasFont()) this.widths.set(key, width);
    }
    return width;
  }

  text(text: string, x: number, y: number, size: number, color: string, align: "center" | "left" = "center", outline = 6): void {
    const { high } = this;
    if (!this.hasFont()) return this.letter(high, text, align === "left" ? x : x - this.textWidth(text, size) / 2, y, size, color, outline);
    const { canvas, left, base } = this.labelOf(text, size, color, outline);
    high.drawImage(canvas, align === "left" ? Math.round(x) - left : Math.round(x - canvas.width / 2), Math.round(y) - base);
  }

  private letter(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string, outline: number): void {
    ctx.font = fontOf(size);
    ctx.textAlign = "left";
    ctx.lineWidth = outline;
    ctx.lineJoin = "round";
    ctx.strokeStyle = OUTLINE;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  /** Texto já contornado, em uma tela auxiliar. A mais antiga é reaproveitada quando há muitas. */
  private labelOf(text: string, size: number, color: string, outline: number): Label {
    const key = `${size}|${color}|${outline}|${text}`;
    let label = this.labels.get(key);
    if (label) return label;
    const [oldest, spare] = this.labels.size >= LABELS ? this.labels.entries().next().value! : [];
    if (oldest) this.labels.delete(oldest);
    label = spare ?? { canvas: newCanvas(1, 1), left: 0, base: 0 };
    label.left = Math.ceil(outline / 2) + 1;
    label.base = Math.ceil(size * 0.8 + outline / 2);
    label.canvas.width = Math.ceil(this.textWidth(text, size)) + label.left * 2;
    label.canvas.height = label.base + Math.ceil(size * 0.3 + outline / 2);
    this.letter(label.canvas.getContext("2d")!, text, label.left, label.base, size, color, outline);
    this.labels.set(key, label);
    return label;
  }

  /** Faixa escura dos títulos, que some nas pontas. */
  ribbon(y: number, height: number): void {
    const { width } = this.canvas;
    if (this.strip?.width !== width) {
      this.strip = newCanvas(width, 1);
      const ctx = this.strip.getContext("2d")!;
      const fade = ctx.createLinearGradient(0, 0, width, 0);
      for (const [at, alpha] of [[0, 0], [0.3, 1], [0.7, 1], [1, 0]]) fade.addColorStop(at, `rgba(10,7,16,${alpha})`);
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, width, 1);
    }
    this.high.drawImage(this.strip, 0, y, width, height);
  }

  box(x: number, y: number, width: number, height: number, border: string): void {
    const { high } = this;
    high.fillStyle = "rgba(14,10,20,.82)";
    high.fillRect(x, y, width, height);
    high.strokeStyle = border;
    high.lineWidth = 2;
    high.strokeRect(x + 1, y + 1, width - 2, height - 2);
  }
}
