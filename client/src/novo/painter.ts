// Ferramentas de desenho da cena: imagens, brilhos, bonecos, barras e textos.
// A cena é pintada em baixa resolução (buffer) e ampliada; os textos vão direto na tela.
export const VIEW_HEIGHT = 240;
export const SCALE = 2;
const FRAMES = 10;
const ASSETS = "/assets/novo/";
const FONT = '"Jersey 15",monospace';
const OUTLINE = "#120d18";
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

/** Largura e altura visíveis, em pontos do cenário, para o espaço que a página oferece. */
export type SizeFor = (space: number) => readonly [width: number, height: number];
const battleSize: SizeFor = (space) => [space < 620 ? 340 : space < 900 ? 640 : 800, VIEW_HEIGHT];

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
  private readonly glows = new Map<string, HTMLCanvasElement>();

  constructor(readonly canvas: HTMLCanvasElement, private readonly sizeFor = battleSize, private readonly folder = "cena/") {
    this.high = canvas.getContext("2d")!;
  }

  /** Ajusta a largura ao espaço da página. Devolve se mudou. */
  fit(): boolean {
    const space = this.canvas.clientWidth;
    if (!space && this.width) return false; // escondido: mantém o último tamanho
    const [width, height] = this.sizeFor(space || 640);
    if (width === this.width && height === this.height) return false;
    this.width = width;
    this.height = height;
    this.canvas.width = width * SCALE;
    this.canvas.height = height * SCALE;
    this.buffer = newCanvas(width, height);
    this.low = this.buffer.getContext("2d")!;
    this.low.imageSmoothingEnabled = false;
    return true;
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

  /** Repete uma camada do fundo, deslocada pela câmera. */
  tile(name: string, offset: number): void {
    const image = this.ready(name);
    if (!image) return;
    const width = image.naturalWidth;
    for (let x = -(((Math.round(offset) % width) + width) % width); x < this.width; x += width) this.low.drawImage(image, x, 0);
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
    low.fillStyle = "#08050c";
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

  item(kind: number, tier: number, x: number, y: number): void {
    const image = this.ready("itens.png");
    if (image) this.low.drawImage(image, tier * 48, kind * 48, 48, 48, x - 14, y - 27, 28, 28);
  }

  disc(x: number, y: number, radius: number, color: string): void {
    this.low.fillStyle = color;
    this.low.beginPath();
    this.low.arc(x, y, radius, 0, 7);
    this.low.fill();
  }

  lifeBar(centerX: number, y: number, part: number, color: string): void {
    const { low } = this;
    const width = 30;
    const x = Math.round(centerX - width / 2);
    const filled = Math.round(width * Math.max(0, Math.min(1, part)));
    low.fillStyle = OUTLINE;
    low.fillRect(x - 1, y - 1, width + 2, 5);
    low.fillStyle = "#4a3a40";
    low.fillRect(x, y, width, 3);
    low.fillStyle = color;
    low.fillRect(x, y, filled, 3);
    low.fillStyle = "#ffffff55";
    low.fillRect(x, y, filled, 1);
  }

  /** Leva o cenário pronto para a tela, com o tremor pedido. */
  present(shakeX: number, shakeY: number): void {
    const { high, canvas } = this;
    high.imageSmoothingEnabled = false;
    high.globalAlpha = 1;
    high.fillStyle = "#0a0710";
    high.fillRect(0, 0, canvas.width, canvas.height);
    high.drawImage(this.buffer, Math.round(shakeX) * SCALE, Math.round(shakeY) * SCALE, canvas.width, canvas.height);
  }

  textWidth(text: string, size: number): number {
    this.high.font = `400 ${size}px ${FONT}`;
    return this.high.measureText(text).width;
  }

  text(text: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = "center", outline = 6): void {
    const { high } = this;
    high.font = `400 ${size}px ${FONT}`;
    high.textAlign = align;
    high.lineWidth = outline;
    high.lineJoin = "round";
    high.strokeStyle = OUTLINE;
    high.strokeText(text, x, y);
    high.fillStyle = color;
    high.fillText(text, x, y);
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
