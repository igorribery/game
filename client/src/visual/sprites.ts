/**
 * Sprite sheets + fundos top-down Ashoria (pixel art original).
 * Magenta/rosa de fundo dos sheets = chroma key.
 */

export type SpriteSheetDef = {
  id: string;
  src: string;
  frames: number;
  keyBlack?: boolean;
  drawH: number;
};

export type PreparedSheet = {
  id: string;
  canvas: HTMLCanvasElement;
  frames: number;
  frameW: number;
  frameH: number;
  drawH: number;
  ready: boolean;
};

export const SPRITE_DEFS: Record<string, SpriteSheetDef> = {
  // ── heróis ──
  druid: { id: "druid", src: "assets/sprites/druid_sheet.jpg", frames: 4, drawH: 72 },
  mage: { id: "mage", src: "assets/sprites/mage_sheet.jpg", frames: 4, drawH: 72 },
  warrior: { id: "warrior", src: "assets/sprites/warrior_sheet.jpg", frames: 4, drawH: 72 },
  paladin: { id: "paladin", src: "assets/sprites/paladin_sheet.jpg", frames: 4, drawH: 72 },
  // ── monstros ──
  rat: { id: "rat", src: "assets/sprites/rat_sheet.jpg", frames: 4, drawH: 48 },
  bug: { id: "bug", src: "assets/sprites/bug_sheet.jpg", frames: 4, drawH: 48 },
  troll: { id: "troll", src: "assets/sprites/troll_sheet.jpg", frames: 4, drawH: 64 },
  rotworm: { id: "rotworm", src: "assets/sprites/rotworm_sheet.jpg", frames: 4, drawH: 52 },
  minotaur: { id: "minotaur", src: "assets/sprites/minotaur_sheet.jpg", frames: 4, drawH: 68 },
  orc: { id: "orc", src: "assets/sprites/orc_sheet.jpg", frames: 4, drawH: 64 },
  dragon: { id: "dragon", src: "assets/sprites/dragon_sheet.jpg", frames: 4, drawH: 80 },
  // ── FX ──
  ice_fx: {
    id: "ice_fx",
    src: "assets/sprites/ice_fx_sheet.jpg",
    frames: 6,
    keyBlack: true,
    drawH: 44,
  },
  fire_fx: {
    id: "fire_fx",
    src: "assets/sprites/fire_fx_sheet.jpg",
    frames: 6,
    keyBlack: true,
    drawH: 44,
  },
};

/** Hunt id → fundo top-down temático */
export const HUNT_BG: Record<string, string> = {
  rats: "assets/sprites/bg_rats.jpg",
  bugs: "assets/sprites/bg_bugs.jpg",
  trolls: "assets/sprites/bg_trolls.jpg",
  rotworms: "assets/sprites/bg_rotworms.jpg",
  minotaurs: "assets/sprites/bg_minotaurs.jpg",
  orcs: "assets/sprites/bg_orcs.jpg",
  dragons: "assets/sprites/bg_dragons.jpg",
  forest: "assets/sprites/bg_rats.jpg",
  city: "assets/sprites/bg_rats.jpg",
};

export const HERO_FRAME = { idleA: 0, idleB: 1, cast: 2, attack: 3 };
export const DRUID_FRAME = HERO_FRAME;
export const MOB_FRAME = { idleA: 0, idleB: 1, attack: 2, hurt: 3 };
export const RAT_FRAME = MOB_FRAME;

export function heroSheetId(classId: string): string | null {
  switch (classId) {
    case "druid":
      return "druid";
    case "mage":
      return "mage";
    case "warrior":
      return "warrior";
    case "paladin":
      return "paladin";
    default:
      return null;
  }
}

const HERO_IDS = new Set(["druid", "mage", "warrior", "paladin"]);
const FX_IDS = new Set(["ice_fx", "fire_fx"]);

/** monstro templateId → sheet id (se existir sprite) */
export function mobSheetId(templateId: string): string | null {
  if (!templateId || HERO_IDS.has(templateId) || FX_IDS.has(templateId)) return null;
  if (SPRITE_DEFS[templateId]) return templateId;
  return null;
}

const cache: Record<string, PreparedSheet> = {};
const loading: Record<string, Promise<PreparedSheet | null>> = {};

function isChromaKey(r: number, g: number, b: number): boolean {
  if (r >= 160 && b >= 160 && g <= 145 && r + b > g * 2.1) return true;
  if (r >= 200 && b >= 170 && g >= 100 && g <= 200 && r > g + 20 && b > g) return true;
  if (r > 180 && b > 150 && g < 160 && Math.abs(r - b) < 80) return true;
  // grid rosa do sheet
  if (r > 220 && b > 180 && g > 80 && g < 190 && r > g) return true;
  return false;
}

function isNearBlack(r: number, g: number, b: number): boolean {
  return r < 35 && g < 35 && b < 45;
}

function processChroma(img: HTMLImageElement, keyBlack: boolean): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = img.naturalWidth || img.width;
  c.height = img.naturalHeight || img.height;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0);
  const imageData = ctx.getImageData(0, 0, c.width, c.height);
  const d = imageData.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    if (isChromaKey(r, g, b) || (keyBlack && isNearBlack(r, g, b))) {
      d[i + 3] = 0;
    }
  }
  ctx.putImageData(imageData, 0, 0);
  return c;
}

export function getSheet(id: string): PreparedSheet | null {
  return cache[id] || null;
}

export function ensureSheet(id: string): Promise<PreparedSheet | null> {
  if (cache[id]?.ready) return Promise.resolve(cache[id]);
  if (loading[id]) return loading[id];
  const def = SPRITE_DEFS[id];
  if (!def) return Promise.resolve(null);

  loading[id] = new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      try {
        const canvas = processChroma(img, !!def.keyBlack);
        const prepared: PreparedSheet = {
          id,
          canvas,
          frames: def.frames,
          frameW: Math.floor(canvas.width / def.frames),
          frameH: canvas.height,
          drawH: def.drawH,
          ready: true,
        };
        cache[id] = prepared;
        resolve(prepared);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = def.src;
  });
  return loading[id];
}

export function preloadCoreSprites(): Promise<void> {
  const ids = Object.keys(SPRITE_DEFS);
  return Promise.all(ids.map((id) => ensureSheet(id))).then(() => undefined);
}

export function drawSpriteFrame(
  ctx: CanvasRenderingContext2D,
  sheet: PreparedSheet,
  frameIndex: number,
  dx: number,
  dy: number,
  opts: { flipX?: boolean; scale?: number; alpha?: number } = {}
) {
  if (!sheet?.ready) return;
  const fi = Math.max(0, Math.min(sheet.frames - 1, Math.floor(frameIndex)));
  const scale = opts.scale ?? 1;
  const drawH = sheet.drawH * scale;
  const aspect = sheet.frameW / Math.max(1, sheet.frameH);
  const drawW = drawH * aspect;
  ctx.save();
  if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
  ctx.translate(dx, dy);
  if (opts.flipX) ctx.scale(-1, 1);
  ctx.drawImage(
    sheet.canvas,
    fi * sheet.frameW,
    0,
    sheet.frameW,
    sheet.frameH,
    -drawW / 2,
    -drawH,
    drawW,
    drawH
  );
  ctx.restore();
}

export function idleFrameIndex(t: number, a = 0, b = 1): number {
  return Math.floor(t * 0.45) % 2 === 0 ? a : b;
}

// ─── Backgrounds top-down por hunt ───────────────────────────

const bgCache: Record<string, HTMLImageElement> = {};
const bgLoading: Record<string, Promise<HTMLImageElement | null>> = {};
let currentBgKey = "rats";

export function ensureBackground(huntId?: string): Promise<HTMLImageElement | null> {
  const key = huntId && HUNT_BG[huntId] ? huntId : currentBgKey || "rats";
  currentBgKey = key;
  if (bgCache[key]) return Promise.resolve(bgCache[key]);
  if (bgLoading[key]) return bgLoading[key];

  const src = HUNT_BG[key] || HUNT_BG.rats;
  bgLoading[key] = new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      bgCache[key] = img;
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
  return bgLoading[key];
}

/** Pré-carrega todos os fundos de hunt. */
export function preloadAllBackgrounds(): Promise<void> {
  return Promise.all(Object.keys(HUNT_BG).map((k) => ensureBackground(k))).then(
    () => undefined
  );
}

export function getBackgroundImage(huntId?: string): HTMLImageElement | null {
  const key = huntId || currentBgKey || "rats";
  return bgCache[key] || bgCache.rats || null;
}

export function setBackgroundHunt(huntId: string) {
  currentBgKey = huntId && HUNT_BG[huntId] ? huntId : "rats";
  ensureBackground(currentBgKey);
}
