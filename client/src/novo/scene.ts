// Desenho da luta: visão lateral, grupo em marcha, câmera, golpes e luzes.
// Só mostra o que battle.ts manda; nenhuma regra do jogo mora aqui.
import { CLASS_IDS, FRONT_ORDER, TIERS, type ClassId, type HuntId } from "../../../shared/catalog.js";
import type { BattleScene, Drop, Hud, SceneMob } from "./battle.js";
import { short } from "./format.js";
import { LIGHTS } from "./lights.js";
import { Painter, SCALE, VIEW_HEIGHT } from "./painter.js";

type Palette = readonly [light: string, main: string, dark: string];

const WAVE_DISTANCE = 250;
const LIGHTS_WIDTH = 1280;
const NARROW = 400;
const LANES = [204, 212, 196];
const MOB_LANES = [203, 211, 197];
const WIDE_MOBS = /^(dragon|rotworm|rat)/;

const SKILLS: Record<ClassId, readonly [name: string, color: string]> = {
  warrior: ["Corte giratório", "#bfe3ff"],
  paladin: ["Flecha perfurante", "#ffe27a"],
  mage: ["Chama viva", "#ff9a4a"],
  druid: ["Lança de gelo", "#8fe9ff"],
};
const GOLD: Palette = ["#fff", "#ffe27a", "#d89a3c"];
const HEALING: Palette = ["#f0ffe0", "#8df08a", "#2f9a4c"];
const TINTS: Record<ClassId, Palette> = {
  warrior: ["#fff", "#bfe3ff", "#6ea6ff"],
  paladin: GOLD,
  mage: ["#fff3b0", "#ff9a2b", "#d8371a"],
  druid: ["#fff", "#8fe9ff", "#3c8ad8"],
};
/** Poeira, brasas e vaga-lumes: cor e velocidade vertical. */
const AIR: Record<HuntId, readonly [color: string, speed: number]> = {
  rats: ["#ffcf8a", 5], bugs: ["#8dffb0", -5], rotworms: ["#e8c07a", -3], trolls: ["#a8c4ff", 4],
  orcs: ["#ff9a4a", -14], minotaurs: ["#c8d8f5", 4], dragons: ["#ff7a2b", -20],
};

interface Actor { x: number; y: number; moving: boolean }
interface HeroActor extends Actor { cls: ClassId; visible: boolean; rank: number; attackAt: number; reach: number; hurtAt: number; castAt: number; healAt: number }
interface MobActor extends Actor { ref: SceneMob; attackAt: number; hitAt: number; diedAt: number | null; kick: number; phase: number }
interface Particle { x: number; y: number; vx: number; vy: number; gravity: number; at: number; lasts: number; color: string; size: number }
interface Effect { at: number; lasts: number; draw(progress: number): void }
interface FloatingText { owner: Actor; text: string; color: string; size: number; big: boolean; at: number; x: number; y: number; lasts: number }
interface Loot { x: number; y: number; vx: number; vy: number; floor: number; at: number; drop: Drop | null }
interface Mote { x: number; y: number; depth: number; phase: number }

const between = (a: number, b: number): number => a + Math.random() * (b - a);
const wrap = (value: number, size: number): number => ((value % size) + size) % size;
const chestOf = (actor: Actor): number => actor.y - 34;

function mobPalette({ sprite }: SceneMob): Palette {
  if (sprite.endsWith("gelo")) return TINTS.druid;
  if (sprite.endsWith("sombra")) return ["#e0b8ff", "#8a4ad8", "#3a1a66"];
  if (sprite.endsWith("dourado")) return GOLD;
  return ["#fff", "#ffb08a", "#a83a3a"];
}

/** `calm` respeita quem pede menos movimento: sem tremor, investidas nem partículas no ar. */
export function createScene(canvas: HTMLCanvasElement, calm: boolean): BattleScene {
  const painter = new Painter(canvas);
  const heroes = Object.fromEntries(CLASS_IDS.map((cls) => [cls, newHero(cls)])) as Record<ClassId, HeroActor>;
  const actors = new Map<SceneMob, MobActor>();
  let hunt: HuntId = "rats";
  let now = 0;
  let camera = 0;
  let goal = 0;
  let shake = 0;
  let fadeAt = -9;
  let title: { text: string; color: string; at: number } | null = null;
  let effects: Effect[] = [];
  let particles: Particle[] = [];
  let texts: FloatingText[] = [];
  let loot: Loot[] = [];
  let motes: Mote[] = [];
  let damageLog: { at: number; amount: number }[] = [];
  let killLog: number[] = [];

  const onScreen = (x: number): number => Math.round(x - camera);

  function resize(): void {
    if (!painter.fit()) return;
    motes = Array.from({ length: Math.round(painter.width / 18) }, () => ({ x: between(0, painter.width), y: between(0, 190), depth: between(0.4, 1.2), phase: between(0, 9) }));
  }
  resize();
  addEventListener("resize", resize);
  for (const cls of CLASS_IDS) painter.image(`cena/${cls}.png`);

  // ---------- efeitos ----------
  function addEffect(lasts: number, draw: (progress: number) => void, wait = 0): void {
    effects.push({ at: now + wait, lasts, draw });
  }

  function burst(x: number, y: number, colors: readonly string[], count: number, force = 90, lift = 0): void {
    for (let i = 0; i < (calm ? Math.ceil(count / 4) : count); i++) {
      const angle = between(0, 6.3);
      const speed = between(0.2, 1) * force;
      particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - lift, gravity: 160, at: now, lasts: between(0.25, 0.7), color: colors[i % colors.length], size: between(1, 3.6) });
    }
  }

  function pillar(target: Actor, [light, main, dark]: Palette, width: number, lasts = 0.6): void {
    addEffect(lasts, (p) => {
      const { low } = painter;
      const strength = Math.min(1, p * 8) * (1 - Math.max(0, p - 0.5) * 2);
      const x = onScreen(target.x);
      for (const [color, spread, alpha] of [[dark, 1, 0.45], [main, 0.55, 0.8], [light, 0.22, 1]] as const) {
        low.globalAlpha = alpha * strength;
        low.fillStyle = color;
        low.fillRect(x - width * strength * spread, 0, width * strength * spread * 2, target.y + 2);
      }
      painter.glow(x, target.y - 10, 70 * strength, main, 0.9);
    });
    const colors = [light, main, dark];
    for (let i = 0; i < (calm ? 4 : 22); i++) {
      particles.push({ x: target.x + between(-width, width), y: target.y - between(0, 20), vx: between(-10, 10), vy: between(-190, -60), gravity: 0, at: now, lasts: between(0.4, 0.9), color: colors[i % 3], size: between(1, 3) });
    }
  }

  function ring(target: Actor, color: string, radius: number): void {
    addEffect(0.4, (p) => {
      const { low } = painter;
      low.globalAlpha = 1 - p;
      low.strokeStyle = color;
      low.lineWidth = 3 * (1 - p) + 0.5;
      low.beginPath();
      low.ellipse(onScreen(target.x), target.y - 2, radius * p, radius * p * 0.3, 0, 0, 7);
      low.stroke();
    });
  }

  function slash(target: Actor, [light, main, dark]: Palette, radius: number, flipped: boolean): void {
    addEffect(0.2, (p) => {
      const { low } = painter;
      low.save();
      low.translate(onScreen(target.x), chestOf(target));
      if (flipped) low.scale(1, -1);
      low.globalAlpha = 1 - p * p;
      low.rotate(-1.3 + p * 1.5);
      for (const [size, color] of [[1, dark], [0.93, main], [0.86, light]] as const) {
        low.fillStyle = color;
        low.beginPath();
        low.arc(0, 0, radius * size, -1.1, 1.1);
        low.arc(-radius * 0.32, 0, radius * size * 0.95, 0.95, -0.95, true);
        low.fill();
      }
      low.restore();
    });
  }

  function iceShards(target: Actor, [light, main, dark]: Palette): void {
    const shapes = [[-20, 26, -5], [-9, 44, -3], [4, 56, 0], [15, 40, 4], [25, 24, 6]];
    addEffect(0.55, (p) => {
      const { low } = painter;
      const growth = Math.min(1, p * 6);
      low.globalAlpha = p > 0.6 ? 1 - (p - 0.6) * 2.5 : 1;
      for (const [dx, height, lean] of shapes) {
        const x = onScreen(target.x) + dx;
        for (const [width, color] of [[6, dark], [3.6, main], [1.4, light]] as const) {
          low.fillStyle = color;
          low.beginPath();
          low.moveTo(x - width, target.y);
          low.lineTo(x + lean, target.y - height * growth);
          low.lineTo(x + width, target.y);
          low.fill();
        }
      }
    });
  }

  function piercingLine(target: Actor, color: string): void {
    addEffect(0.25, (p) => {
      const { low } = painter;
      low.globalAlpha = 1 - p;
      low.fillStyle = color;
      low.fillRect(onScreen(target.x) - 90, chestOf(target) - 2 + p, 230, 4 * (1 - p) + 1);
    });
  }

  function arrow(x: number, y: number, [light, main]: Palette, size: number): void {
    const { low } = painter;
    low.fillStyle = main;
    low.globalAlpha = 0.5;
    low.fillRect(x - 34 * size, y - 1, 34 * size, 2 * size);
    low.globalAlpha = 1;
    low.fillStyle = "#2b1a14";
    low.fillRect(x - 15, y - 2, 18, 4);
    low.fillStyle = light;
    low.fillRect(x - 14, y - 1, 20, 2);
    low.fillRect(x + 1, y - 2, 3, 4);
  }

  function orb(x: number, y: number, [light, main, dark]: Palette, size: number): void {
    painter.low.globalAlpha = 1;
    painter.disc(onScreen(x), y, 6 * size, dark);
    painter.disc(onScreen(x), y, 4.4 * size, main);
    painter.disc(onScreen(x), y, 2.4 * size, light);
    if (calm) return;
    particles.push({ x: x - 4, y: y + between(-3, 3), vx: between(-40, -10), vy: between(-12, 12), gravity: 0, at: now, lasts: between(0.15, 0.4), color: Math.random() < 0.5 ? main : dark, size: between(1.5, 4) * size });
  }

  function healingStream(from: Actor, to: Actor): void {
    addEffect(0.7, (p) => {
      const { low } = painter;
      const x = onScreen(from.x), y = from.y - 40;
      const dx = onScreen(to.x) - x, dy = to.y - 34 - y;
      low.globalAlpha = (1 - p) * 0.9;
      for (let i = 0; i < 26; i++) {
        const part = i / 25;
        low.fillStyle = HEALING[i % 2];
        low.fillRect(x + dx * part, y + dy * part + Math.sin(part * 9 + now * 18) * 3, 2, 2);
      }
    });
  }

  function floatText(owner: Actor, text: string, color: string, size: number, big = false): void {
    const near = texts.filter((t) => t.owner === owner && now - t.at < 0.45).length;
    texts.push({ owner, text, color, size, big, at: now, x: owner.x + between(-12, 12), y: owner.y - 66 - (near % 5) * 13, lasts: big ? 1.1 : 0.8 });
  }

  // ---------- movimento ----------
  function moveHeroes(team: readonly ClassId[], dt: number): HeroActor[] {
    const line = FRONT_ORDER.filter((cls) => team.includes(cls)).map((cls) => heroes[cls]);
    const gap = painter.width < NARROW ? 34 : 44;
    for (const hero of Object.values(heroes)) if (!line.includes(hero)) hero.visible = false;
    line.forEach((hero, rank) => {
      if (!hero.visible || Math.abs(hero.x - goal) > 900) {
        hero.visible = true;
        hero.x = Math.min(goal - WAVE_DISTANCE, camera) - 20 - rank * gap;
      }
      const distance = goal - rank * gap - hero.x;
      hero.moving = Math.abs(distance) > 3;
      hero.x += Math.sign(distance) * Math.min(Math.abs(distance), Math.min(Math.abs(distance) * 6, 165 + rank * 4) * dt);
      hero.y = LANES[rank];
      hero.rank = rank;
    });
    return line;
  }

  function moveMobs(dt: number): void {
    let place = 0;
    for (const [ref, mob] of actors) {
      mob.kick *= Math.exp(-dt * 10);
      if (mob.diedAt !== null) {
        if (now - mob.diedAt > 1) actors.delete(ref);
        continue;
      }
      const wide = WIDE_MOBS.test(ref.sprite);
      const distance = goal + (wide ? 70 : 62) + place++ * (wide ? 66 : 48) - mob.x;
      mob.moving = Math.abs(distance) > 3;
      mob.x += Math.sign(distance) * Math.min(Math.abs(distance), Math.min(Math.abs(distance) * 5 + 12, 175) * dt);
    }
  }

  function moveCamera(front: Actor, dt: number): void {
    const target = front.x - painter.width * (painter.width < NARROW ? 0.4 : 0.36);
    camera = Math.abs(target - camera) > 600 ? target : camera + (target - camera) * Math.min(1, dt * 5);
  }

  // ---------- desenho ----------
  function drawBackground(): void {
    painter.low.globalAlpha = 1;
    [0.12, 0.4, 1].forEach((speed, layer) => painter.tile(`cena/bg-${hunt}-${layer}.png`, camera * speed));
    for (const [lightX, y, radius, color, fire] of LIGHTS[hunt]) {
      const wrapped = wrap(lightX - Math.round(camera), LIGHTS_WIDTH);
      const x = wrapped > painter.width + 80 ? wrapped - LIGHTS_WIDTH : wrapped;
      if (x < -80) continue;
      const flicker = calm ? 0 : Math.sin(now * 7 + lightX) * 0.08;
      painter.glow(x, y, radius * (1.3 + flicker), color, fire ? 0.75 : 0.45);
      if (fire) drawFlame(x, y + 6, lightX);
    }
  }

  function drawFlame(x: number, y: number, phase: number): void {
    const { low } = painter;
    for (let i = 0; i < 5; i++) {
      const height = 9 + Math.sin(now * 11 + phase * 3 + i * 2) * 3 - Math.abs(i - 2) * 3;
      low.fillStyle = "#e8501a";
      low.fillRect(x - 5 + i * 2, y - height, 2, height);
      low.fillStyle = "#ffc23d";
      low.fillRect(x - 5 + i * 2, y - height * 0.6, 2, height * 0.6);
    }
    low.fillStyle = "#fff3b0";
    low.fillRect(x - 1, y - 4, 2, 4);
  }

  function drawAir(): void {
    if (calm) return;
    const { low } = painter;
    const [color, speed] = AIR[hunt];
    low.fillStyle = color;
    for (const mote of motes) {
      const x = wrap(mote.x - camera * mote.depth * 0.6 + Math.sin(now + mote.phase) * 8, painter.width);
      const y = wrap(mote.y + now * speed * mote.depth, 200);
      const size = mote.depth > 0.9 ? 2 : 1;
      low.globalAlpha = 0.35 + Math.sin(now * 2 + mote.phase) * 0.3;
      low.fillRect(Math.floor(x), Math.floor(y), size, size);
    }
    low.globalAlpha = 1;
  }

  // Quadros: 0 e 1 parado, 2 a 7 andando, 8 preparando, 9 golpeando.
  function drawHero(hero: HeroActor): void {
    const since = now - hero.attackAt;
    const windup = hero.reach * 0.42;
    const hurt = now - hero.hurtAt;
    let frame = hero.moving ? 2 + (Math.floor(now * 12 + hero.rank) % 6) : Math.floor(now * 2 + hero.rank * 0.6) % 2;
    let dx = 0;
    let squash = {};
    if (since < hero.reach + 0.14) {
      const preparing = since < windup;
      frame = preparing ? 8 : 9;
      if (!calm && preparing) squash = { scaleX: 1.04, scaleY: 0.95 };
      if (!calm && hero.cls === "warrior") dx = preparing ? -5 : 20 * (1 - (since - windup) / (hero.reach * 0.58 + 0.14));
      else if (!calm) dx = preparing ? -2 : 3;
    }
    if (hurt > 0 && hurt < 0.2 && !calm) dx -= 5 * (1 - hurt / 0.2);
    if (now - hero.castAt < 0.5) painter.glow(onScreen(hero.x), chestOf(hero), 54, TINTS[hero.cls][1], 0.8);
    painter.sprite(hero.cls, frame, onScreen(hero.x + dx), hero.y, { ...squash, flash: hurt > 0 && hurt < 0.09 });
  }

  function drawMob(mob: MobActor): void {
    if (mob.diedAt !== null) {
      const p = (now - mob.diedAt) / 0.45;
      if (p < 1) painter.sprite(mob.ref.sprite, 9, onScreen(mob.x + p * 26), mob.y, { alpha: 1 - p, flash: p < 0.25, lift: Math.sin(p * 3) * 12 });
      return;
    }
    const since = now - mob.attackAt;
    let frame = mob.moving ? 2 + (Math.floor(now * 10 + mob.phase) % 6) : Math.floor(now * 2 + mob.phase) % 2;
    let dx = calm ? 0 : mob.kick;
    if (since < 0.42) {
      frame = since < 0.1 ? 0 : 8;
      if (!calm) dx += since < 0.1 ? 6 : -20 * Math.sin(((since - 0.1) / 0.32) * Math.PI);
    } else if (now - mob.hitAt < 0.16) frame = 9;
    painter.sprite(mob.ref.sprite, frame, onScreen(mob.x + dx), mob.y, { flash: now - mob.hitAt < 0.07 });
  }

  function drawLoot(collector: Actor, dt: number): void {
    loot = loot.filter((piece) => {
      const age = now - piece.at;
      const rests = piece.drop ? 1.7 : 0.7;
      if (age < rests) fall(piece, dt);
      else {
        const pull = Math.min(1, dt * 11);
        piece.x += (collector.x - piece.x) * pull;
        piece.y += (chestOf(collector) - piece.y) * pull;
        if (Math.abs(piece.x - collector.x) < 8) return false;
      }
      if (piece.drop) drawDrop(piece, piece.drop, age > 0.3 && age < rests);
      else drawCoin(piece);
      return age < 4;
    });
  }

  function fall(piece: Loot, dt: number): void {
    piece.vy += 480 * dt;
    piece.x += piece.vx * dt;
    piece.y += piece.vy * dt;
    if (piece.y <= piece.floor) return;
    piece.y = piece.floor;
    piece.vy *= -0.45;
    piece.vx *= 0.5;
  }

  function drawCoin(piece: Loot): void {
    const { low } = painter;
    const x = onScreen(piece.x), y = Math.round(piece.y);
    const width = [4, 3, 1, 3][Math.floor(now * 12 + piece.vx) & 3];
    low.fillStyle = "#7a4a12";
    low.fillRect(x - 3, y - 6, 6, 6);
    low.fillStyle = "#ffc23d";
    low.fillRect(x - width / 2, y - 5, width, 4);
  }

  function drawDrop(piece: Loot, drop: Drop, beam: boolean): void {
    const { low } = painter;
    const x = onScreen(piece.x), y = Math.round(piece.y);
    const { color } = TIERS[drop.tier];
    if (beam) {
      low.fillStyle = color;
      low.globalAlpha = 0.35;
      low.fillRect(x - 5, 0, 10, y);
      low.globalAlpha = 0.7;
      low.fillRect(x - 1, 0, 2, y);
      low.globalAlpha = 1;
    }
    painter.glow(x, y - 12, 34, color, 1);
    painter.item(drop.kind, drop.tier, x, y);
  }

  function drawEffects(): void {
    effects = effects.filter((effect) => {
      const p = (now - effect.at) / effect.lasts;
      if (p >= 1) return false;
      if (p >= 0) effect.draw(p);
      painter.low.globalAlpha = 1;
      return true;
    });
  }

  function drawParticles(dt: number): void {
    particles = particles.filter((particle) => {
      const p = (now - particle.at) / particle.lasts;
      if (p >= 1) return false;
      particle.vy += particle.gravity * dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      const size = Math.max(1, Math.round(particle.size * (1 - p * 0.7)));
      painter.low.fillStyle = particle.color;
      painter.low.fillRect(onScreen(particle.x), Math.round(particle.y), size, size);
      return true;
    });
  }

  // ---------- textos sobre a cena ----------
  function drawSkillName(hero: HeroActor): void {
    const healed = now - hero.healAt < 0.8;
    if (!healed && now - hero.castAt >= 0.8) return;
    const [name, color] = healed ? ["Brisa curativa", HEALING[1]] : SKILLS[hero.cls];
    const width = painter.textWidth(name, 24) + 18;
    const x = Math.max(4, Math.min(canvas.width - width - 4, onScreen(hero.x) * SCALE - width / 2));
    const y = (hero.y - 106 - hero.rank * 15) * SCALE;
    painter.box(x, y, width, 28, color);
    painter.text(name, x + width / 2, y + 21, 24, color, "center", 3);
  }

  function drawTexts(): void {
    const { high } = painter;
    texts = texts.filter((t) => now - t.at < t.lasts);
    for (const t of texts) {
      const p = (now - t.at) / t.lasts;
      const pop = calm ? 1 : p < 0.12 ? 0.5 + p * 7 : Math.max(1, 1.34 - (p - 0.12) * 3);
      high.save();
      high.globalAlpha = p > 0.65 ? (1 - p) / 0.35 : 1;
      high.translate(onScreen(t.x) * SCALE, (t.y - (calm ? 0 : p * 16)) * SCALE);
      high.scale(pop, pop);
      if (t.big) high.rotate(-0.06);
      painter.text(t.text, 0, 0, t.size, t.color, "center", t.big ? 9 : 7);
      high.restore();
    }
    for (const piece of loot) {
      const age = now - piece.at;
      if (piece.drop && age > 0.35 && age < 1.7) painter.text(TIERS[piece.drop.tier].name, onScreen(piece.x) * SCALE, Math.round(piece.y) * SCALE + 24, 24, TIERS[piece.drop.tier].color);
    }
  }

  function drawStats(place: string): void {
    painter.box(12, 12, painter.textWidth(place, 28) + 28, 38, "#b98a4a");
    painter.text(place, 26, 40, 28, "#ffe9c0", "left", 3);
    damageLog = damageLog.filter((d) => now - d.at < 5);
    killLog = killLog.filter((at) => now - at < 30);
    const perSecond = damageLog.reduce((sum, d) => sum + d.amount, 0) / Math.min(5, Math.max(1, now));
    const perMinute = (killLog.length * 60) / Math.min(30, Math.max(5, now));
    const left = `Dano/s ${short(perSecond)}`, right = `${Math.round(perMinute)} abates/min`;
    const leftWidth = painter.textWidth(left, 24), y = VIEW_HEIGHT * SCALE - 46;
    painter.box(12, y, leftWidth + painter.textWidth(right, 24) + 46, 34, "#3a2f48");
    painter.text(left, 26, y + 25, 24, "#ffc23d", "left", 3);
    painter.text(right, 44 + leftWidth, y + 25, 24, "#cfd8e8", "left", 3);
  }

  function drawFade(): void {
    const p = (now - fadeAt) / 0.7;
    if (p >= 1) return;
    painter.high.globalAlpha = 1 - p;
    painter.high.fillStyle = "#0a0710";
    painter.high.fillRect(0, 0, canvas.width, canvas.height);
    painter.high.globalAlpha = 1;
  }

  function drawTitle(): void {
    if (!title) return;
    const p = (now - title.at) / 1.5;
    if (p >= 1) return;
    const { high } = painter;
    const alpha = Math.min(1, p * 7, (1 - p) * 4), y = 150;
    const gradient = high.createLinearGradient(0, 0, canvas.width, 0);
    gradient.addColorStop(0, "rgba(10,7,16,0)");
    gradient.addColorStop(0.3, "#0a0710");
    gradient.addColorStop(0.7, "#0a0710");
    gradient.addColorStop(1, "rgba(10,7,16,0)");
    high.globalAlpha = Math.max(0, alpha * 0.75);
    high.fillStyle = gradient;
    high.fillRect(0, y - 38, canvas.width, 56);
    high.globalAlpha = Math.max(0, alpha);
    painter.text(title.text, canvas.width / 2, y + 5, painter.width < NARROW ? 38 : 46, title.color);
    high.globalAlpha = 1;
  }

  return {
    wave(nextHunt, mobs, fresh) {
      if (fresh || nextHunt !== hunt) {
        fadeAt = now;
        hunt = nextHunt;
        particles = [];
        loot = [];
        texts = [];
        effects = [];
      }
      goal += WAVE_DISTANCE;
      for (const [ref, mob] of actors) if (mob.diedAt === null) actors.delete(ref);
      mobs.forEach((ref, i) => {
        actors.set(ref, { ref, x: goal + painter.width * 0.72 + i * 66, y: MOB_LANES[i], moving: true, attackAt: -9, hitAt: -9, diedAt: null, kick: 0, phase: between(0, 6) });
      });
    },
    attack(cls, ref, crit, delay) {
      const hero = heroes[cls], mob = actors.get(ref), palette = TINTS[cls];
      hero.attackAt = now;
      hero.reach = Math.max(0.16, delay);
      if (crit) {
        hero.castAt = now;
        ring(hero, palette[1], 34);
      }
      if (cls === "warrior" || !mob) return;
      const windup = delay * 0.38, size = crit ? 1.7 : 1;
      const startX = hero.x + 24, startY = hero.y - 42;
      addEffect(delay - windup, (p) => {
        const x = startX + (mob.x - startX) * p;
        const y = startY + (chestOf(mob) - startY) * p - Math.sin(p * Math.PI) * (cls === "paladin" ? 5 : 10);
        painter.glow(onScreen(x), y, 26 * size, palette[1], 0.9);
        if (cls === "paladin") arrow(onScreen(x), y, palette, size);
        else orb(x, y, palette, size);
      }, windup);
    },
    hit(ref, cls, amount, crit) {
      const mob = actors.get(ref), palette = TINTS[cls];
      if (!mob) return;
      mob.hitAt = now;
      mob.kick = crit ? 9 : 4;
      damageLog.push({ at: now, amount });
      if (cls === "warrior") {
        slash(mob, palette, 32, Math.random() < 0.5);
        if (crit) {
          slash(mob, palette, 48, true);
          ring(mob, palette[1], 60);
        }
      } else if (crit && cls === "mage") pillar(mob, palette, 24);
      else if (crit && cls === "druid") {
        ring(mob, palette[1], 54);
        iceShards(mob, palette);
      } else if (crit) piercingLine(mob, palette[1]);
      addEffect(0.12, (p) => painter.glow(onScreen(mob.x), chestOf(mob), (crit ? 70 : 40) * (1 - p * 0.5), palette[1], 1));
      burst(mob.x, chestOf(mob), palette, crit ? 26 : 10, crit ? 150 : 90, 20);
      if (crit) shake = 5;
      floatText(mob, short(amount) + (crit ? "!" : ""), crit ? "#ffc23d" : "#fff", crit ? 46 : 30, crit);
    },
    mobAttack(ref, target, amount) {
      const mob = actors.get(ref), hero = heroes[target];
      if (mob) mob.attackAt = now;
      hero.hurtAt = now + 0.16;
      addEffect(0.18, (p) => painter.glow(onScreen(hero.x) + 8, chestOf(hero), 34 * (1 - p), "#ff6a4a", 0.9), 0.16);
      burst(hero.x + 8, hero.y - 36, ["#ff8a7a", "#ffd0a0", "#fff"], 6, 70);
      floatText(hero, `-${short(amount)}`, "#ff8a7a", 26);
    },
    heal(from, target, amount) {
      const healer = heroes[from], hero = heroes[target];
      healer.attackAt = healer.healAt = now;
      healer.reach = 0.42;
      pillar(hero, HEALING, 18, 0.7);
      floatText(hero, `+${short(amount)}`, HEALING[1], 28);
      if (healer !== hero) healingStream(healer, hero);
    },
    kill(ref, drop) {
      const mob = actors.get(ref);
      if (!mob) return;
      const palette = mobPalette(ref);
      mob.diedAt = now;
      killLog.push(now);
      burst(mob.x, chestOf(mob), palette, 34, 120, 50);
      ring(mob, palette[1], 50);
      for (let i = 0; i < (ref.golden ? 16 : 4); i++) {
        loot.push({ x: mob.x, y: mob.y - 30, vx: between(-60, 60), vy: between(-170, -80), floor: mob.y + between(-6, 6), at: now, drop: null });
      }
      if (drop) loot.push({ x: mob.x, y: mob.y - 40, vx: between(-24, 24), vy: -190, floor: mob.y + 4, at: now, drop });
    },
    levelUp(cls, level) {
      pillar(heroes[cls], GOLD, 20, 0.9);
      floatText(heroes[cls], `Nível ${level}`, GOLD[1], 34, true);
    },
    banner(text, color) {
      title = { text, color, at: now };
    },
    draw(time, dt, hud: Hud) {
      now = time;
      const line = moveHeroes(hud.team, dt);
      moveMobs(dt);
      moveCamera(line[0], dt);
      drawBackground();
      drawAir();
      const figures = [
        ...line.map((hero) => ({ y: hero.y, draw: () => drawHero(hero) })),
        ...[...actors.values()].map((mob) => ({ y: mob.y, draw: () => drawMob(mob) })),
      ];
      figures.sort((a, b) => a.y - b.y).forEach((figure) => figure.draw());
      drawLoot(line[0], dt);
      drawEffects();
      drawParticles(dt);
      for (const hero of line) painter.lifeBar(onScreen(hero.x), hero.y - 88, hero.cls === hud.front ? hud.life : 1, "#57d878");
      for (const mob of actors.values()) if (mob.diedAt === null) painter.lifeBar(onScreen(mob.x), mob.y - 80, mob.ref.hp / mob.ref.max, "#ff4a3a");
      shake = calm ? 0 : shake * Math.exp(-dt * 9);
      painter.present(between(-shake, shake), between(-shake, shake) * 0.6);
      for (const hero of line) drawSkillName(hero);
      drawTexts();
      drawStats(hud.place);
      drawFade();
      drawTitle();
    },
  };
}

function newHero(cls: ClassId): HeroActor {
  return { cls, x: -60, y: LANES[0], moving: false, visible: false, rank: 0, attackAt: -9, reach: 0.3, hurtAt: -9, castAt: -9, healAt: -9 };
}
