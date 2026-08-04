/**
 * Procedural Sprite Generator — Pixel art para TODOS monstros/bosses/itens/gold.
 * Gera sprites 4-frame (idle A/B, attack, hurt) como canvases.
 * Registra no cache do sistema de sprites como PreparedSheet.
 */
import {
  type PreparedSheet,
  SPRITE_DEFS,
  cache as spriteCache,
  getSheet,
} from "./sprites";
import { MONSTER_PALETTES } from "./arena";

const FRAME_W = 64;
const FRAME_H = 80;
const FRAMES = 4;

// ── helpers de desenho ──
function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.fillRect(x, y, w, h);
}

function makeSheet(id: string, drawH: number, drawFn: (ctx: CanvasRenderingContext2D, w: number, h: number, frame: number, pal: any) => void, pal: any): PreparedSheet {
  const canvas = document.createElement("canvas");
  canvas.width = FRAME_W * FRAMES;
  canvas.height = FRAME_H;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;

  for (let f = 0; f < FRAMES; f++) {
    const ox = f * FRAME_W;
    ctx.save();
    ctx.translate(ox, 0);
    // fundo transparente
    ctx.clearRect(0, 0, FRAME_W, FRAME_H);
    drawFn(ctx, FRAME_W, FRAME_H, f, pal);
    ctx.restore();
  }

  const sheet: PreparedSheet = {
    id,
    canvas,
    frames: FRAMES,
    frameW: FRAME_W,
    frameH: FRAME_H,
    drawH,
    ready: true,
  };
  spriteCache[id] = sheet;
  return sheet;
}

// ═══════════════════════════════════════════
// GENERATORS POR TIPO DE MONSTRO
// ═══════════════════════════════════════════

function drawBeast(ctx: CanvasRenderingContext2D, w: number, h: number, frame: number, pal: any) {
  const s = 3; // pixel scale
  const cx = w / 2;
  const baseY = h - 12;
  const bob = frame === 0 ? 0 : frame === 1 ? -1 : frame === 2 ? -2 : 0;
  const y = baseY + bob;
  const atkLean = frame === 2 ? 4 : 0;

  // corpo
  ctx.fillStyle = pal.body;
  px(ctx, cx - 8 * s + atkLean, y - 14 * s, 16 * s, 12 * s);
  // cabeça
  ctx.fillStyle = pal.body;
  px(ctx, cx + 3 * s + atkLean, y - 20 * s, 9 * s, 7 * s);
  // olhos
  ctx.fillStyle = pal.eye;
  px(ctx, cx + 8 * s + atkLean, y - 18 * s, 2 * s, 2 * s);
  // patas
  ctx.fillStyle = pal.dark;
  px(ctx, cx - 7 * s + atkLean, y - 2 * s, 3 * s, 5 * s);
  px(ctx, cx + 4 * s + atkLean, y - 2 * s, 3 * s, 5 * s);
  px(ctx, cx - 8 * s + atkLean, y - 4 * s, 2 * s, 5 * s);
  px(ctx, cx + 6 * s + atkLean, y - 4 * s, 2 * s, 5 * s);
  // cauda
  ctx.fillStyle = pal.dark;
  px(ctx, cx - 11 * s + atkLean, y - 8 * s, 4 * s, 2 * s);
  // detalhes
  ctx.fillStyle = "#1a1a1a";
  px(ctx, cx + 8 * s + atkLean + (frame === 3 ? 1 : 0), y - 18 * s, 1 * s, 1 * s); // pupila
  if (frame === 3) {
    ctx.fillStyle = "#ff8888";
    px(ctx, cx + 9 * s + atkLean, y - 13 * s, 2 * s, 2 * s); // damage glow
  }
}

function drawSpider(ctx: CanvasRenderingContext2D, w: number, h: number, frame: number, pal: any) {
  const s = 2.5;
  const cx = w / 2;
  const baseY = h - 8;
  const bob = frame === 0 ? 0 : frame === 1 ? 1 : frame === 2 ? -3 : 0;
  const y = baseY + bob;

  // corpo oval
  ctx.fillStyle = pal.body;
  ctx.beginPath();
  ctx.ellipse(cx, y - 10 * s, 7 * s, 5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // cabeça
  ctx.fillStyle = pal.dark;
  ctx.beginPath();
  ctx.arc(cx + 5 * s, y - 14 * s, 3.5 * s, 0, Math.PI * 2);
  ctx.fill();
  // olhos
  ctx.fillStyle = pal.eye;
  px(ctx, cx + 6 * s, y - 16 * s, 2 * s, 2 * s);
  px(ctx, cx + 3 * s, y - 16 * s, 2 * s, 2 * s);
  // 8 patas
  ctx.strokeStyle = pal.dark;
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const legBob = frame === 2 ? 2 : 0;
    ctx.beginPath();
    ctx.moveTo(cx - 3 * s, y - 8 * s);
    ctx.lineTo(cx - 8 * s - i * 1.5, y - 6 * s + i * 3 + legBob);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 3 * s, y - 8 * s);
    ctx.lineTo(cx + 8 * s + i * 1.5, y - 6 * s + i * 3 + legBob);
    ctx.stroke();
  }
  if (frame === 3) {
    ctx.fillStyle = "rgba(255,100,100,0.6)";
    ctx.beginPath();
    ctx.arc(cx, y - 10 * s, 8 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSlime(ctx: CanvasRenderingContext2D, w: number, h: number, frame: number, pal: any) {
  const s = 3;
  const cx = w / 2;
  const baseY = h - 4;
  const squash = frame === 0 ? 0 : frame === 1 ? -1 : frame === 2 ? -2 : 1;
  const y = baseY;

  // corpo
  ctx.fillStyle = pal.body;
  ctx.beginPath();
  ctx.ellipse(cx, y - 10 * s, 9 * s, 7 * s + squash, 0, 0, Math.PI * 2);
  ctx.fill();
  // brilho
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  ctx.beginPath();
  ctx.ellipse(cx - 2 * s, y - 13 * s, 4 * s, 2.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // olhos
  ctx.fillStyle = pal.eye;
  px(ctx, cx - 3 * s, y - 14 * s, 2 * s, 2.5 * s);
  px(ctx, cx + 2 * s, y - 14 * s, 2 * s, 2.5 * s);
  // boca
  ctx.fillStyle = pal.dark;
  px(ctx, cx - 2 * s, y - 8 * s + (frame === 2 ? 1 : 0), 5 * s, 1.5 * s);
  if (frame === 3) {
    ctx.fillStyle = "rgba(255,150,150,0.5)";
    ctx.beginPath();
    ctx.ellipse(cx, y - 10 * s, 10 * s, 8 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHumanoid(ctx: CanvasRenderingContext2D, w: number, h: number, frame: number, pal: any) {
  const s = 2.8;
  const cx = w / 2;
  const baseY = h - 4;
  const bob = frame === 0 ? 0 : frame === 1 ? -1 : frame === 2 ? -3 : 0;
  const y = baseY + bob;
  const atkArm = frame === 2 ? 3 : 0;

  // pernas
  ctx.fillStyle = pal.dark;
  px(ctx, cx - 3 * s, y - 6 * s, 3 * s, 8 * s);
  px(ctx, cx + 1 * s, y - 6 * s, 3 * s, 8 * s);
  // corpo
  ctx.fillStyle = pal.body;
  px(ctx, cx - 4 * s, y - 14 * s, 9 * s, 8 * s);
  // braços
  ctx.fillStyle = pal.body;
  px(ctx, cx - 8 * s - atkArm, y - 12 * s, 4 * s, 7 * s);
  px(ctx, cx + 5 * s + atkArm, y - 13 * s + atkArm, 3 * s, 6 * s);
  // arma (braço direito)
  ctx.fillStyle = "#c8ccd4";
  px(ctx, cx + 8 * s + atkArm, y - 18 * s + atkArm * 1.5, 2 * s, 8 * s);
  // cabeça
  ctx.fillStyle = pal.body;
  px(ctx, cx - 2 * s, y - 21 * s, 5 * s, 6 * s);
  // olhos
  ctx.fillStyle = pal.eye;
  px(ctx, cx - 1 * s, y - 19 * s, 1.5 * s, 1.5 * s);
  px(ctx, cx + 2 * s, y - 19 * s, 1.5 * s, 1.5 * s);
  if (frame === 3) {
    ctx.fillStyle = "rgba(255,120,120,0.5)";
    px(ctx, cx - 5 * s, y - 22 * s, 11 * s, 18 * s);
  }
}

function drawBrute(ctx: CanvasRenderingContext2D, w: number, h: number, frame: number, pal: any) {
  const s = 3.2;
  const cx = w / 2;
  const baseY = h - 4;
  const bob = frame === 0 ? 0 : frame === 1 ? -1 : frame === 2 ? -2 : 0;
  const y = baseY + bob;
  const atkArm = frame === 2 ? 3 : 0;

  // pernas grossas
  ctx.fillStyle = pal.dark;
  px(ctx, cx - 4 * s, y - 7 * s, 4 * s, 8 * s);
  px(ctx, cx + 1 * s, y - 7 * s, 4 * s, 8 * s);
  // corpo grande
  ctx.fillStyle = pal.body;
  px(ctx, cx - 5 * s, y - 16 * s, 11 * s, 9 * s);
  // músculos
  ctx.fillStyle = pal.dark;
  px(ctx, cx - 3 * s, y - 13 * s, 7 * s, 2 * s);
  // braços
  ctx.fillStyle = pal.body;
  px(ctx, cx - 9 * s - atkArm, y - 14 * s, 4 * s, 8 * s);
  px(ctx, cx + 6 * s + atkArm, y - 14 * s, 4 * s, 8 * s);
  // arma
  ctx.fillStyle = "#c8ccd4";
  px(ctx, cx + 10 * s + atkArm, y - 20 * s + atkArm * 1.5, 2.5 * s, 10 * s);
  // cabeça grande
  ctx.fillStyle = pal.body;
  px(ctx, cx - 3 * s, y - 23 * s, 7 * s, 7 * s);
  // olhos
  ctx.fillStyle = pal.eye;
  px(ctx, cx - 1.5 * s, y - 21 * s, 2 * s, 2 * s);
  px(ctx, cx + 1.5 * s, y - 21 * s, 2 * s, 2 * s);
  if (frame === 3) {
    ctx.fillStyle = "rgba(255,100,100,0.5)";
    px(ctx, cx - 6 * s, y - 24 * s, 13 * s, 20 * s);
  }
}

function drawGhost(ctx: CanvasRenderingContext2D, w: number, h: number, frame: number, pal: any) {
  const s = 3;
  const cx = w / 2;
  const baseY = h - 8;
  const bob = frame === 0 ? 0 : frame === 1 ? -2 : frame === 2 ? -4 : -1;
  const y = baseY + bob;
  const alpha = frame === 3 ? 0.7 : 0.88;

  ctx.globalAlpha = alpha;
  // corpo fantasma
  ctx.fillStyle = pal.body;
  ctx.beginPath();
  ctx.arc(cx, y - 14 * s, 8 * s, Math.PI, 0);
  ctx.lineTo(cx + 8 * s, y);
  ctx.lineTo(cx + 4 * s, y - 4 * s);
  ctx.lineTo(cx, y);
  ctx.lineTo(cx - 4 * s, y - 4 * s);
  ctx.lineTo(cx - 8 * s, y);
  ctx.closePath();
  ctx.fill();
  // olhos flamejantes
  ctx.fillStyle = pal.eye;
  px(ctx, cx - 3 * s, y - 16 * s, 3 * s, 3 * s);
  px(ctx, cx + 1 * s, y - 16 * s, 3 * s, 3 * s);
  // glow
  ctx.shadowColor = pal.body;
  ctx.shadowBlur = 8 + (frame === 2 ? 4 : 0);
  ctx.fillStyle = pal.body;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
  if (frame === 3) {
    ctx.fillStyle = "rgba(255,255,255,0.4)";
    ctx.beginPath();
    ctx.arc(cx, y - 14 * s, 10 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDragon(ctx: CanvasRenderingContext2D, w: number, h: number, frame: number, pal: any) {
  const s = 3;
  const cx = w / 2;
  const baseY = h - 6;
  const bob = frame === 0 ? 0 : frame === 1 ? 1 : frame === 2 ? -3 : 0;
  const y = baseY + bob;

  // cauda
  ctx.fillStyle = pal.dark;
  px(ctx, cx - 12 * s, y - 2 * s, 6 * s, 3 * s);
  // corpo
  ctx.fillStyle = pal.body;
  px(ctx, cx - 7 * s, y - 12 * s, 14 * s, 9 * s);
  // barriga
  ctx.fillStyle = pal.dark;
  px(ctx, cx - 3 * s, y - 8 * s, 6 * s, 4 * s);
  // pernas
  ctx.fillStyle = pal.dark;
  px(ctx, cx - 6 * s, y - 3 * s, 3 * s, 5 * s);
  px(ctx, cx + 3 * s, y - 3 * s, 3 * s, 5 * s);
  // pescoço
  ctx.fillStyle = pal.body;
  px(ctx, cx + 4 * s, y - 18 * s, 4 * s, 8 * s);
  // cabeça
  ctx.fillStyle = pal.body;
  px(ctx, cx + 3 * s, y - 23 * s, 8 * s, 6 * s);
  // olho
  ctx.fillStyle = pal.eye;
  px(ctx, cx + 7 * s, y - 21 * s, 2 * s, 2 * s);
  // chifres
  ctx.fillStyle = pal.dark;
  px(ctx, cx + 2 * s, y - 25 * s, 2 * s, 4 * s);
  px(ctx, cx + 8 * s, y - 25 * s, 2 * s, 3 * s);
  // asas (só no idle B)
  if (frame !== 2) {
    ctx.fillStyle = pal.body;
    const wingSpan = frame === 1 ? 10 : 7;
    px(ctx, cx - 3 * s, y - 18 * s, -wingSpan * s, 8 * s);
    px(ctx, cx + 8 * s, y - 18 * s, wingSpan * s, 8 * s);
  }
  // fogo (ataque)
  if (frame === 2) {
    ctx.fillStyle = "#ff6b35";
    ctx.beginPath();
    ctx.arc(cx + 11 * s, y - 19 * s, 4 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffcc00";
    ctx.beginPath();
    ctx.arc(cx + 12 * s, y - 19 * s, 2 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  if (frame === 3) {
    ctx.fillStyle = "rgba(255,150,100,0.4)";
    px(ctx, cx - 7 * s, y - 23 * s, 18 * s, 22 * s);
  }
}

// ═══════════════════════════════════════════
// REGISTRO DE TODOS OS SPRITES
// ═══════════════════════════════════════════

/** Mapeia templateId → função de desenho */
const MONSTER_GENERATORS: Record<string, { fn: Function; drawH: number }> = {};

function reg(id: string, fn: Function, drawH = 90) {
  MONSTER_GENERATORS[id] = { fn, drawH };
}

// Bestas
reg("rat", drawBeast, 70);
reg("rotworm", drawBeast, 76);
reg("serpent", drawBeast, 88);

// Aranhas/insetos
reg("bug", drawSpider, 72);

// Slimes
reg("slime", drawSlime, 68);

// Humanoides
reg("troll", drawHumanoid, 90);
reg("skeleton", drawHumanoid, 92);
reg("ghoul", drawHumanoid, 90);
reg("mummy", drawHumanoid, 90);
reg("orc", drawHumanoid, 88);
reg("vampire", drawHumanoid, 94);
reg("necromancer", drawHumanoid, 96);
reg("warlock", drawHumanoid, 96);
reg("dark_knight", drawHumanoid, 100);
reg("dwarf_guard", drawHumanoid, 86);

// Brutos (grandes)
reg("minotaur", drawBrute, 100);
reg("cyclops", drawBrute, 106);
reg("behemoth", drawBrute, 112);
reg("frost_giant", drawBrute, 116);

// Fantasmas
reg("ghost", drawGhost, 84);
reg("spectre", drawGhost, 90);
reg("lich", drawGhost, 94);

// Dragões
reg("dragon", drawDragon, 110);
reg("wyvern", drawDragon, 104);
reg("hydra", drawDragon, 116);
reg("phoenix", drawDragon, 110);
reg("draken", drawDragon, 112);
reg("demon", drawDragon, 118);
reg("archdemon", drawDragon, 124);
reg("elder_dragon", drawDragon, 130);
reg("abomination", drawDragon, 120);
reg("celestial_guard", drawDragon, 126);

export function generateAllSprites() {
  const ids = Object.keys(MONSTER_GENERATORS);
  for (const id of ids) {
    // Pula se já tem sprite sheet carregado
    if (SPRITE_DEFS[id]) continue;
    const { fn, drawH } = MONSTER_GENERATORS[id];
    const pal = (MONSTER_PALETTES as any)[id] || MONSTER_PALETTES.rat;
    makeSheet(id, drawH, fn, pal);
  }
}

/** Gera sprite de gold coin (ícone) */
export function generateGoldIcon(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;

  // Círculo dourado
  ctx.fillStyle = "#ffc857";
  ctx.beginPath();
  ctx.arc(16, 15, 13, 0, Math.PI * 2);
  ctx.fill();
  // Borda
  ctx.strokeStyle = "#c9a227";
  ctx.lineWidth = 2;
  ctx.stroke();
  // Brilho
  ctx.fillStyle = "#ffe8a0";
  ctx.beginPath();
  ctx.arc(12, 11, 5, 0, Math.PI * 2);
  ctx.fill();
  // Símbolo $
  ctx.fillStyle = "#c9a227";
  ctx.font = "bold 16px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("$", 16, 16);

  return canvas;
}

/** Gera sprite de item genérico (ícone pequeno) */
export function generateItemIcon(icon: string, color: string): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 24;
  canvas.height = 24;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;

  // Fundo
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath();
  ctx.roundRect(1, 1, 22, 22, 4);
  ctx.fill();
  // Borda
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(1, 1, 22, 22, 4);
  ctx.stroke();
  // Emoji
  ctx.font = "14px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(icon, 12, 12);

  return canvas;
}
