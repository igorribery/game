// Efeitos da luta: golpes, projéteis, magias e partículas. Só desenho; quem decide a hora é a cena.
import { ABILITIES, type AbilityId } from "../../../shared/abilities.js";
import { SKILLS, type Element, type SkillId } from "../../../shared/catalog.js";
import { easeInOutSine, easeInQuad, easeOutCubic } from "./easing.js";
import type { Painter } from "./painter.js";
import { createPool } from "./pool.js";
import { GROUND, SPELLS, type SpellArt } from "./sheets.js";

export type Palette = readonly [light: string, main: string, dark: string];
/** `chest` é a altura do peito; sem ela, vale a de um herói. */
export interface Point { x: number; y: number; chest?: number }

export const GOLD: Palette = ["#fff", "#ffe27a", "#d89a3c"];
export const HEALING: Palette = ["#f0ffe0", "#8df08a", "#2f9a4c"];
export const TINTS: Readonly<Record<Element, Palette>> = {
  fisico: ["#fff", "#bfe3ff", "#6ea6ff"],
  fogo: ["#fff3b0", "#ff9a2b", "#d8371a"],
  gelo: ["#fff", "#8fe9ff", "#3c8ad8"],
  raio: ["#fff", "#ffe45c", "#a884ff"],
  terra: ["#f3e2b8", "#c79a5a", "#6b4526"],
  luz: ["#fff", "#fff3b0", "#e8b84a"],
  trevas: ["#f0d8ff", "#a05ae8", "#3a1a66"],
};
const isShot = (skill: SkillId): boolean => skill === "bow" || skill === "crossbow";
export const paletteOf = (skill: SkillId): Palette => (isShot(skill) ? GOLD : TINTS[SKILLS[skill].element ?? "luz"]);
const FERN: Palette = ["#f4ffd8", "#9fe86a", "#3f8a3a"];
const BLOOD: Palette = ["#ffd0c8", "#e8413a", "#6a0f1a"];
const STEEL: Palette = ["#fff", "#9fc4e8", "#4a6a94"];
const WAR: Palette = ["#ffe6b8", "#ff7a3a", "#a82a1a"];
/** Habilidades com cor própria. As outras usam a do elemento. */
const COLORS: Partial<Record<AbilityId, Palette>> = {
  ironAura: STEEL, warAura: WAR, bulwark: GOLD, mending: HEALING, lightTouch: HEALING, resurrection: TINTS.luz, aegis: TINTS.luz, plague: ["#e8ffb0", "#9be04a", "#4a2a7a"],
  bloodPact: BLOOD, hunterMark: BLOOD, rapidFire: FERN, explosive: TINTS.fogo, finisher: BLOOD, stunBolt: TINTS.raio,
};
export const colorsOf = (id: AbilityId): Palette => COLORS[id] ?? paletteOf(ABILITIES[id].skill);
/** Altura do arco que o projétil faz no ar. */
const ARCH: Partial<Record<SkillId, number>> = { bow: 26, crossbow: 0, lightning: 0, ice: 4, holy: 16, earth: 22 };
/** Altura do peito, onde os golpes acertam. */
const CHEST = 34;
/** A poeira deixa ver o que está atrás. */
const DUST_ALPHA = 0.6;
const chestOf = (at: Point): number => at.y - (at.chest ?? CHEST);

interface Particle { x: number; y: number; vx: number; vy: number; gravity: number; at: number; lasts: number; color: string; size: number }
interface Effect { at: number; lasts: number; draw(progress: number): void }
/** `kind`: tiro do herói, bola que cai do céu, meteoro ou flecha da chuva. */
interface Shot { kind: "shot" | "falling" | "meteor" | "arrow"; at: number; lasts: number; fromX: number; fromY: number; target: Point; dx: number; skill: SkillId; colors: Palette; art: SpellArt; arrows: boolean; size: number }
/** O tiro de um monstro usa o mesmo desenho da skill daquele elemento. */
const SHOT_OF: Readonly<Record<Element, SkillId>> = { fisico: "bow", fogo: "fire", gelo: "ice", raio: "lightning", terra: "earth", luz: "holy", trevas: "dark" };
const HOME: Point = { x: 0, y: 0 };
/** De onde o meteoro vem, em pontos até o alvo, e a inclinação da queda. */
const METEOR = { side: 300, high: 430, turn: 0.96 };

const between = (a: number, b: number): number => a + Math.random() * (b - a);

export type Magic = ReturnType<typeof createMagic>;

/** `onScreen` leva do cenário para a tela. `calm` corta partículas e clarões. */
export function createMagic(painter: Painter, calm: boolean, onScreen: (x: number) => number) {
  let now = 0;
  const effects = createPool<Effect>(160, () => ({ at: 0, lasts: 0, draw: () => {} }));
  const particles = createPool<Particle>(520, () => ({ x: 0, y: 0, vx: 0, vy: 0, gravity: 0, at: 0, lasts: 0, color: "", size: 0 }));
  const shots = createPool<Shot>(48, () => ({ kind: "shot", at: 0, lasts: 0, fromX: 0, fromY: 0, target: HOME, dx: 0, skill: "attack", colors: GOLD, art: "bola-fogo", arrows: false, size: 1 }));
  let dimmed = -9;
  for (const name of Object.keys(SPELLS)) painter.image(`luta/magia/${name}.png`);

  function add(lasts: number, draw: (progress: number) => void, wait = 0): void {
    const effect = effects.take();
    effect.at = now + wait;
    effect.lasts = lasts;
    effect.draw = draw;
  }

  function spark(x: number, y: number, vx: number, vy: number, gravity: number, lasts: number, color: string, size: number): void {
    Object.assign(particles.take(), { x, y, vx, vy, gravity, at: now, lasts, color, size });
  }

  function burst(x: number, y: number, colors: readonly string[], count: number, force = 90, lift = 0): void {
    for (let i = 0; i < (calm ? Math.ceil(count / 4) : count); i++) {
      const angle = between(0, 6.3);
      const speed = between(0.2, 1) * force;
      spark(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed - lift, 190, between(0.25, 0.75), colors[i % colors.length], between(1, 3));
    }
  }

  /** Partículas que sobem devagar, como brasas e centelhas. */
  function embers(x: number, y: number, colors: readonly string[], count: number, spread: number): void {
    for (let i = 0; i < (calm ? 2 : count); i++) {
      spark(x + between(-spread, spread), y - between(0, 20), between(-14, 14), between(-120, -30), -10, between(0.5, 1.2), colors[i % colors.length], between(1, 2.6));
    }
  }

  /** Toca uma folha de magia uma vez. As que nascem do chão ficam nos pés do alvo. */
  function show(name: SpellArt, target: Point, { scale = 1, lasts = 0.5, wait = 0, flip = false, turn = 0, dy = 0 } = {}): void {
    const ground = GROUND[name];
    const half = (SPELLS[name][1] * scale) / 2;
    add(lasts, (p) => {
      const y = ground === undefined ? chestOf(target) : target.y + ground * scale - half;
      painter.stamp(name, p, onScreen(target.x), y + dy, { scale, flip, turn, alpha: name === "golpe-fisico" ? DUST_ALPHA : 1 });
    }, wait);
  }

  /** Clarão macio que some. */
  function flare(target: Point, color: string, radius: number, lasts = 0.3, wait = 0): void {
    add(lasts, (p) => painter.glow(onScreen(target.x), chestOf(target), radius * (0.7 + 0.5 * easeOutCubic(p)), color, 1.3 * (1 - easeInOutSine(p))), wait);
  }

  function ring(target: Point, color: string, radius: number): void {
    add(0.45, (p) => {
      const { low } = painter;
      const open = easeOutCubic(p);
      low.globalAlpha = 1 - p;
      low.strokeStyle = color;
      low.lineWidth = 3 * (1 - p) + 0.5;
      low.beginPath();
      low.ellipse(onScreen(target.x), target.y - 2, radius * open, radius * open * 0.3, 0, 0, 7);
      low.stroke();
    });
  }

  /** Escurece o cenário por um instante, para a magia forte brilhar. */
  const dim = (): void => {
    if (!calm) dimmed = now;
  };

  // ---------- raio ----------
  /** Caminho torto entre dois pontos, partido ao meio várias vezes. */
  function crack(from: Point, to: Point, sway: number): Point[] {
    let path = [from, to];
    for (let bend = sway; bend > 1.4; bend *= 0.54) {
      path = path.flatMap((a, i) => {
        const b = path[i + 1];
        return b ? [a, { x: (a.x + b.x) / 2 + between(-bend, bend), y: (a.y + b.y) / 2 + between(-bend, bend) * 0.4 }] : [a];
      });
    }
    return path;
  }

  function strokePath(path: readonly Point[], width: number, color: string): void {
    const { low } = painter;
    low.strokeStyle = color;
    low.lineWidth = width;
    low.lineJoin = "round";
    low.beginPath();
    path.forEach(({ x, y }, i) => (i ? low.lineTo(x, y) : low.moveTo(x, y)));
    low.stroke();
  }

  /** O raio cai do céu, com galhos, e pisca trocando de forma. */
  function thunder(target: Point, width: number, wait = 0): void {
    const [light, main, dark] = TINTS.raio;
    const start = between(-46, 46);
    const shape = (): Point[][] => {
      const trunk = crack({ x: start, y: -4 }, { x: 0, y: target.y - 4 }, 30);
      const forks = width < 2 ? [] : [0.3, 0.5, 0.68].map((at) => {
        const root = trunk[Math.floor(trunk.length * at)];
        return crack(root, { x: root.x + between(-58, 58), y: root.y + between(24, 60) }, 13);
      });
      return [trunk, ...forks];
    };
    let bolts = shape();
    let flicker = 0;
    add(0.38, (p) => {
      if (Math.floor(p * 4) !== flicker) {
        flicker = Math.floor(p * 4);
        bolts = shape();
      }
      const { low } = painter;
      const x = onScreen(target.x), strength = (1 - p) * (flicker % 2 ? 0.7 : 1);
      low.save();
      low.translate(x, 0);
      bolts.forEach((bolt, i) => {
        const size = (i ? 0.5 : 1) * width;
        for (const [grow, color, alpha] of [[3.4, dark, 0.45], [1.7, main, 0.9], [0.8, light, 1]] as const) {
          low.globalAlpha = alpha * strength;
          strokePath(bolt, size * grow, color);
        }
      });
      low.restore();
      painter.glow(x, target.y - 20, 80 * strength, main, 1.2);
    }, wait);
  }

  // ---------- projéteis ----------
  function drawArrow(x: number, y: number, turn: number, [light, main]: Palette, size: number): void {
    const { low } = painter;
    low.save();
    low.translate(painter.snap(x), painter.snap(y));
    low.rotate(turn);
    low.fillStyle = main;
    for (let i = 0; i < 4; i++) {
      low.globalAlpha = 0.42 - i * 0.1;
      low.fillRect(-18 - (i + 1) * 9 * size, -size * (1 - i * 0.2), 9 * size, 2 * size * (1 - i * 0.2));
    }
    low.globalAlpha = 1;
    low.fillStyle = "#2b1a14";
    low.fillRect(-16, -1.5, 18, 3);
    low.fillStyle = "#e8d8b0";
    low.fillRect(-15, -0.5, 16, 1);
    low.fillStyle = light;
    low.fillRect(1, -1.5, 4, 3);
    low.fillRect(5, -0.5, 2, 1);
    low.fillStyle = main;
    low.fillRect(-18, -2.5, 4, 1.5);
    low.fillRect(-18, 1, 4, 1.5);
    low.restore();
  }

  /** Projétil do herói até o alvo, que chega depois de `flight` segundos. */
  function shoot(from: Point, target: Point, skill: SkillId, shoots: boolean, size: number, flight: number, wait: number, colors = paletteOf(skill)): void {
    const art = `bola-${SKILLS[skill].element!}` as SpellArt;
    Object.assign(shots.take(), { kind: "shot", at: now + wait, lasts: flight, fromX: from.x, fromY: from.y, target, skill, colors, art, arrows: shoots, size });
  }

  /** Tiro de um monstro: flecha, pedra ou o elemento dele. */
  function mobShoot(from: Point, target: Point, element: Element, arrow: boolean, size: number, flight: number, wait: number): void {
    shoot(from, target, element === "fisico" && !arrow ? "earth" : SHOT_OF[element], arrow, size, flight, wait);
  }

  /** Onde um tiro está em `p` do caminho, e para onde aponta. Acelera um pouco até o alvo. */
  function pathOf({ fromX, fromY, target, skill }: Shot, p: number): readonly [x: number, y: number, turn: number] {
    const part = 0.55 * p + 0.45 * easeInQuad(p), goal = chestOf(target);
    const arch = (ARCH[skill] ?? 8) * Math.min(1, Math.abs(target.x - fromX) / 320); // de perto, o tiro vai quase reto
    const y = fromY + (goal - fromY) * part - Math.sin(part * Math.PI) * arch;
    return [fromX + (target.x - fromX) * part, y, Math.atan2(goal - fromY - Math.cos(part * Math.PI) * Math.PI * arch, target.x - fromX)];
  }

  const meteorAt = ({ target, size }: Shot, p: number): readonly [x: number, y: number] => {
    const away = 1 - (0.35 * p + 0.65 * easeInQuad(p));
    return [target.x - METEOR.side * away, target.y - 34 * size - METEOR.high * away];
  };

  function drawShot(shot: Shot, p: number): void {
    const { kind, target, dx, skill, colors, art, arrows, size } = shot;
    if (kind === "meteor") {
      const [x, y] = meteorAt(shot, p);
      painter.glow(onScreen(x), y, 120 * size, colors[1], 1);
      painter.stamp(art, (now * 2) % 1, onScreen(x), y, { scale: 2.6 * size, turn: METEOR.turn });
      painter.stamp(art, (now * 2 + 0.5) % 1, onScreen(x) - 12, y - 18, { scale: 1.9 * size, turn: METEOR.turn, alpha: 0.7 });
    } else if (kind === "falling") {
      const away = 1 - easeInQuad(p), x = onScreen(target.x + dx - 90 * away), y = target.y - 190 * away - 10;
      painter.glow(x, y, 30 * size, colors[1], 0.9);
      painter.stamp(art, (now * 2.4 + dx) % 1, x, y, { scale: size, turn: 1.13 });
    } else if (kind === "arrow") {
      const away = 1 - easeInQuad(p);
      drawArrow(onScreen(target.x + dx - 50 * away), target.y - 200 * away, 1.33, GOLD, 1.1);
    } else {
      const [x, y, turn] = pathOf(shot, p);
      painter.glow(onScreen(x), y, 34 * size, colors[1], 1);
      if (!arrows || skill === "holy") painter.stamp(art, (now * 2.4) % 1, onScreen(x) - 8, y, { scale: arrows ? 0.7 : size, turn });
      if (arrows) drawArrow(onScreen(x), y, turn, colors, size);
    }
  }

  /** Brasas que os tiros no ar deixam para trás, no mesmo ritmo em qualquer tela. */
  function trail(): void {
    if (calm) return;
    shots.sweep((shot) => {
      const p = (now - shot.at) / shot.lasts;
      if (shot.kind === "shot" && p > 0 && p < 1 && Math.random() < 0.6) {
        const [x, y] = pathOf(shot, p);
        embers(x - 8, y + 10, shot.colors, 1, 4);
      } else if (shot.kind === "meteor" && p > 0 && p < 1) {
        const [x, y] = meteorAt(shot, p);
        embers(x - 16, y - 6, shot.colors, 2, 20 * shot.size);
      }
      return true;
    });
  }

  /** Lanças de gelo que caem do céu em volta do alvo, a última junto com o acerto. `gap`: distância entre elas. */
  function iceRain(target: Point, count: number, gap: number, size: number, falls: number, wait: number): void {
    for (let i = 0; i < count; i++) {
      const dx = (i - (count - 1) / 2) * gap + between(-5, 5);
      const late = wait + (i / count) * falls * 0.5;
      Object.assign(shots.take(), { kind: "falling", at: now + late, lasts: falls * 0.5, target, dx, skill: "ice", colors: TINTS.gelo, art: "bola-gelo", size });
      if (i < count - 1) show("estilhaco", { x: target.x + dx, y: target.y + 20 }, { scale: 0.8 * size, lasts: 0.35, wait: late + falls * 0.5 });
    }
  }

  /** Uma bola de fogo enorme atravessa a tela e chega junto com o acerto. */
  function meteor(target: Point, lasts: number, wait: number): void {
    Object.assign(shots.take(), { kind: "meteor", at: now + wait, lasts, target, dx: 0, skill: "fire", colors: TINTS.fogo, art: "bola-fogo", size: 1 });
    dangerMark(target, TINTS.fogo[1]);
  }

  /** Coluna de luz do céu até os pés do alvo. */
  function pillar(target: Point, [light, main]: Palette, width: number, lasts: number, wait = 0): void {
    add(lasts, (p) => {
      const { low } = painter;
      const x = onScreen(target.x), open = easeOutCubic(Math.min(1, p * 5)) * (1 - easeInQuad(p));
      low.save();
      low.globalCompositeOperation = "lighter";
      for (const [part, color, alpha] of [[1, main, 0.28], [0.6, main, 0.4], [0.24, light, 0.85]] as const) {
        low.globalAlpha = alpha * open;
        low.fillStyle = color;
        low.fillRect(x - (width * part * open) / 2, 0, width * part * open, target.y);
      }
      low.restore();
      painter.glow(x, target.y - 10, width * 1.2 * open, main, 1);
    }, wait);
  }

  /** O raio salta de um corpo para o outro, trocando de forma. */
  function arc(from: Point, to: Point, wait = 0): void {
    const [light, main, dark] = TINTS.raio;
    let path: Point[] = [], flicker = -1;
    add(0.32, (p) => {
      const turn = Math.floor(p * 5);
      if (turn !== flicker) {
        flicker = turn;
        path = crack({ x: onScreen(from.x), y: chestOf(from) }, { x: onScreen(to.x), y: chestOf(to) }, 20);
      }
      for (const [width, color, alpha] of [[8, dark, 0.4], [4, main, 0.9], [1.6, light, 1]] as const) {
        painter.low.globalAlpha = alpha * (1 - p);
        strokePath(path, width, color);
      }
    }, wait);
  }

  /** O chão treme e solta poeira em volta de um ponto. */
  function dust(at: Point, size: number): void {
    show("golpe-fisico", at, { scale: 0.8 * size, lasts: 0.6 });
    burst(at.x, at.y - 4, ["#cbb596", "#8a7458", "#6b4526"], 12, 120 * size, 60);
  }

  function arrowRain(target: Point, wait: number): void {
    for (let i = 0; i < 12; i++) {
      const x = target.x + between(-34, 76), y = target.y + between(-4, 10);
      Object.assign(shots.take(), { kind: "arrow", at: now + wait + i * 0.028, lasts: 0.2, target: { x, y }, dx: 0, size: 1 });
      add(0.5, (p) => { // fica fincada no chão
        painter.low.globalAlpha = 1 - p;
        painter.low.fillStyle = "#2b1a14";
        painter.low.fillRect(painter.snap(onScreen(x) - 4), y - 14, 2, 14);
        painter.low.fillStyle = "#e8d8b0";
        painter.low.fillRect(painter.snap(onScreen(x) - 5), y - 16, 4, 4);
      }, wait + i * 0.028 + 0.2);
    }
  }

  /** O chão racha do druida até o alvo. */
  function groundCrack(from: Point, target: Point, lasts: number, wait: number): void {
    for (let i = 1; i <= 5; i++) {
      const at = { x: from.x + ((target.x - from.x) * i) / 5.6, y: target.y };
      show("golpe-terra", at, { scale: 0.22 + i * 0.05, lasts: 0.4, wait: wait + (lasts * i) / 6 });
    }
  }

  // ---------- magias ----------
  /** O que se vê entre o gesto e o acerto de uma habilidade. Devolve falso se ela usa o projétil comum. */
  function approach(id: AbilityId, from: Point, target: Point, lasts: number, wait: number): boolean {
    switch (id) {
      case "meteor": meteor(target, lasts, wait); return true;
      case "iceLances": iceRain(target, 4, 26, 1, lasts, wait); return true;
      case "blizzard": iceRain({ x: target.x + 40, y: target.y }, 11, 28, 0.55, lasts, wait); return true;
      case "spikes": groundCrack(from, target, lasts, wait); return true;
      case "quake": groundCrack(from, { x: target.x + 60, y: target.y }, lasts, wait); return true;
      case "arrowRain": arrowRain(target, wait + lasts * 0.35); return true;
      case "thunderbolt":
      case "chain": add(lasts, (p) => painter.glow(onScreen(target.x), 14, 90 * p, TINTS.raio[2], 1.2), wait); return true;
      case "judgment": add(lasts, (p) => painter.glow(onScreen(target.x), 10, 110 * p, TINTS.luz[1], 1.2), wait); return true;
      case "weakness": add(lasts, (p) => circle(target, colorsOf(id), p), wait); return true;
      default: return false;
    }
  }

  /** O acerto da habilidade no alvo. `size` acompanha o tamanho dele. */
  function special(id: AbilityId, target: Point, size: number): void {
    const palette = colorsOf(id);
    const rise = (count: number, spread: number): void => embers(target.x, target.y, palette, count, spread * size);
    dim();
    flare(target, palette[1], 110 * size, 0.45);
    switch (id) {
      case "whirl": return show("golpe-fisico", target, { scale: 0.8 * size, lasts: 0.55 });
      case "meteor":
        flare(target, "#fff3b0", 220, 0.4);
        show("golpe-fogo", target, { scale: 1.8 * size, lasts: 0.9, dy: -26 });
        ring(target, palette[1], 190);
        ring({ x: target.x, y: target.y - 3 }, palette[0], 120);
        dust(target, 1.4);
        return rise(46, 90);
      case "combustion":
        show("golpe-fogo", target, { scale: 0.95 * size, lasts: 0.7, dy: -8 });
        return rise(26, 40);
      case "iceLances":
        show("golpe-gelo", target, { scale: 0.85 * size, lasts: 0.95 });
        return rise(18, 40);
      case "blizzard":
        show("golpe-gelo", target, { scale: 0.7 * size, lasts: 1.1 });
        ring(target, palette[1], 150);
        return rise(34, 130);
      case "spikes":
        show("golpe-terra", target, { scale: 0.9 * size, lasts: 0.9 });
        return dust(target, size);
      case "quake":
        ring(target, palette[1], 210);
        ring(target, palette[0], 130);
        for (const dx of [-70, 0, 80]) dust({ x: target.x + dx, y: target.y }, 1);
        return show("golpe-terra", target, { scale: 0.6 * size, lasts: 0.8 });
      case "thunderbolt":
        thunder(target, 3);
        thunder({ x: target.x + 22, y: target.y }, 1.6, 0.09);
        thunder({ x: target.x - 18, y: target.y }, 1.6, 0.17);
        return show("golpe-raio", target, { scale: 0.95 * size, lasts: 0.5 });
      case "chain":
        thunder(target, 1.8);
        return show("golpe-raio", target, { scale: 0.7 * size, lasts: 0.4 });
      case "judgment":
        pillar(target, palette, 34 * size, 0.3);
        show("golpe-luz", target, { scale: 0.95 * size, lasts: 0.5 });
        return rise(24, 22);
      case "lightArrow":
        show("golpe-luz", target, { scale: 0.9 * size, lasts: 0.7 });
        return rise(20, 20);
      case "siphon":
      case "weakness":
        show("golpe-trevas", target, { scale: 0.95 * size, lasts: 0.8 });
        return rise(20, 36);
      case "plague":
        show("golpe-trevas", target, { scale: 0.7 * size, lasts: 0.7 });
        return rise(34, 44);
      case "explosive":
        show("golpe-fogo", target, { scale: 1.05 * size, lasts: 0.65, dy: -8 });
        ring(target, palette[1], 96);
        return rise(22, 40);
      case "stunBolt":
        show("golpe-raio", target, { scale: 0.7 * size, lasts: 0.4 });
        return lance(target, palette);
      case "piercing":
      case "finisher":
        show("impacto", target, { scale: 1.7 * size, lasts: 0.35 });
        return lance(target, palette);
      default: show("impacto", target, { scale: 1.4 * size, lasts: 0.35 });
    }
  }

  /** A habilidade em quem estava em volta do alvo. */
  function splash(id: AbilityId, target: Point, size: number): void {
    if (id === "meteor") return show("golpe-fogo", target, { scale: 0.85 * size, lasts: 0.6, dy: -8, wait: 0.05 });
    if (id === "quake") return dust(target, 0.8);
    if (id === "explosive") return show("golpe-fogo", target, { scale: 0.5 * size, lasts: 0.45 });
    if (id === "chain") return show("golpe-raio", target, { scale: 0.55 * size, lasts: 0.35 });
    touch(ABILITIES[id].skill, target, 1.15 * size);
  }

  /** O virote atravessa o alvo e segue. */
  function lance(target: Point, [light, main, dark]: Palette): void {
    add(0.28, (p) => {
      const { low } = painter;
      low.globalAlpha = 1 - p;
      for (const [height, color] of [[7, dark], [4, main], [1.5, light]] as const) {
        low.fillStyle = color;
        low.fillRect(onScreen(target.x) - 100 + 90 * p, chestOf(target) - (height * (1 - p)) / 2, 250 * (1 - p * 0.4), height * (1 - p));
      }
    });
  }

  /** O acerto comum de cada elemento. */
  function touch(skill: SkillId, target: Point, size: number): void {
    const palette = paletteOf(skill);
    flare(target, palette[1], 46 * size, 0.2);
    if (skill === "fire") show("golpe-fogo", target, { scale: 0.46 * size, lasts: 0.4 });
    else if (skill === "ice") show("estilhaco", target, { scale: 0.95 * size, lasts: 0.3 });
    else if (skill === "earth") show("golpe-fisico", { ...target, y: target.y - 18 }, { scale: 0.5 * size, lasts: 0.4 });
    else if (skill === "dark") show("golpe-trevas", target, { scale: 0.42 * size, lasts: 0.42 });
    else if (skill === "lightning") {
      thunder(target, 1.2);
      show("golpe-raio", target, { scale: 0.5 * size, lasts: 0.3 });
    } else show("impacto", target, { scale: 0.8 * size, lasts: 0.26, turn: between(-0.6, 0.6) });
  }

  /** O golpe em área do monstro chegando em um herói. */
  function engulf(element: Element, hero: Point, wait: number): void {
    const [, main] = TINTS[element];
    flare(hero, main, 70, 0.4, wait);
    show(`golpe-${element}`, hero, { scale: element === "luz" ? 0.8 : 0.6, lasts: 0.55, wait });
  }

  /** Círculo mágico no chão, de quem está lançando. `part` vai de 0 a 1. */
  function circle(at: Point, [light, main]: Palette, part: number): void {
    const { low } = painter;
    const open = easeOutCubic(Math.min(1, part * 4));
    low.save();
    low.translate(onScreen(at.x), at.y);
    low.scale(open, open * 0.32);
    low.rotate(calm ? 0 : now * 1.5);
    low.globalCompositeOperation = "lighter";
    low.strokeStyle = main;
    low.globalAlpha = 0.45 + 0.45 * part;
    low.lineWidth = 2;
    for (const radius of [38, 29]) {
      low.beginPath();
      low.arc(0, 0, radius, 0, 7);
      low.stroke();
    }
    low.lineWidth = 1.6;
    low.beginPath();
    for (let i = 0; i <= 5; i++) low.lineTo(Math.cos((i * 4 * Math.PI) / 5) * 29, Math.sin((i * 4 * Math.PI) / 5) * 29);
    low.stroke();
    low.fillStyle = light;
    for (let i = 0; i < 10; i++) {
      low.rotate(Math.PI / 5);
      low.fillRect(31, -1.5, 5, 3);
    }
    low.restore();
    low.globalAlpha = 1;
  }

  // ---------- estados que ficam ----------
  /** Aro no chão de quem está sob uma aura. */
  function auraRing(at: Point, [light, main]: Palette, left: number, turn: number): void {
    const { low } = painter;
    const strength = Math.min(1, left * 2);
    low.save();
    low.globalCompositeOperation = "lighter";
    low.translate(onScreen(at.x), at.y - 1);
    low.scale(1, 0.3);
    low.rotate((calm ? 0 : now * 1.8) + turn);
    low.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      low.globalAlpha = 0.75 * strength;
      low.strokeStyle = i ? main : light;
      low.beginPath();
      low.arc(0, 0, 34, (i * 2 * Math.PI) / 3, (i * 2 * Math.PI) / 3 + 1.5);
      low.stroke();
    }
    low.restore();
    painter.glow(onScreen(at.x), at.y - 6, 40, main, 0.35 * strength);
  }

  /** Cúpula de quem está imune ou atrás de um escudo de luz. */
  function dome(at: Point, [light, main]: Palette, left: number, solid: number): void {
    const { low } = painter;
    const x = onScreen(at.x), strength = Math.min(1, left * 3), pulse = calm ? 1 : 1 + Math.sin(now * 5) * 0.03;
    low.save();
    low.globalCompositeOperation = "lighter";
    low.translate(x, at.y - 34);
    low.scale(0.86 * pulse, 1.1 * pulse);
    low.beginPath();
    low.arc(0, 0, 46, 0, 7);
    low.globalAlpha = 0.16 * solid * strength;
    low.fillStyle = main;
    low.fill();
    low.globalAlpha = 0.85 * strength;
    low.strokeStyle = main;
    low.lineWidth = 2.5;
    low.stroke();
    low.strokeStyle = light;
    low.lineWidth = 3;
    low.beginPath();
    low.arc(0, 0, 41, -2.5, -1.5);
    low.stroke();
    low.restore();
    painter.glow(x, at.y - 34, 66, main, 0.4 * solid * strength);
  }

  /** Estrelas rodando sobre a cabeça de quem está atordoado. */
  function stars(x: number, y: number, wide: number): void {
    const { low } = painter;
    for (let i = 0; i < 4; i++) {
      const angle = (calm ? 0 : now * 4) + (i * Math.PI) / 2;
      const sx = painter.snap(onScreen(x) + Math.cos(angle) * wide), sy = painter.snap(y + Math.sin(angle) * wide * 0.28);
      low.globalAlpha = Math.sin(angle) > 0 ? 1 : 0.55;
      low.fillStyle = "#7a4a12";
      low.fillRect(sx - 4, sy - 2, 9, 5);
      low.fillRect(sx - 2, sy - 4, 5, 9);
      low.fillStyle = "#ffe45c";
      low.fillRect(sx - 3, sy - 1, 7, 3);
      low.fillRect(sx - 1, sy - 3, 3, 7);
    }
    low.globalAlpha = 1;
  }

  /** Mira vermelha no peito do alvo marcado. */
  function reticle(target: Point, [light, main]: Palette, size: number): void {
    const { low } = painter;
    const radius = 20 * size * (calm ? 1 : 1 + Math.sin(now * 6) * 0.06);
    low.save();
    low.translate(onScreen(target.x), chestOf(target));
    low.rotate(calm ? 0 : now * 0.9);
    for (const [color, width] of [["#2a0a0e", 5], [main, 2.5]] as const) {
      low.strokeStyle = color;
      low.lineWidth = width;
      low.beginPath();
      low.arc(0, 0, radius, 0, 7);
      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2;
        low.moveTo(Math.cos(angle) * radius * 0.6, Math.sin(angle) * radius * 0.6);
        low.lineTo(Math.cos(angle) * radius * 1.35, Math.sin(angle) * radius * 1.35);
      }
      low.stroke();
    }
    low.fillStyle = light;
    low.fillRect(-1.5, -1.5, 3, 3);
    low.restore();
  }

  /** Balão riscado sobre quem está sem voz. */
  function muted(at: Point, left: number): void {
    const { low } = painter;
    const x = painter.snap(onScreen(at.x)), y = painter.snap(at.y - 122 + (calm ? 0 : Math.sin(now * 3) * 1.5));
    low.globalAlpha = Math.min(1, left * 3);
    low.fillStyle = "#2a1846";
    low.fillRect(x - 11, y - 9, 22, 16);
    low.fillRect(x - 3, y + 7, 6, 4);
    low.fillStyle = "#e9dcff";
    low.fillRect(x - 9, y - 7, 18, 12);
    low.fillStyle = "#c2313f";
    for (let i = -4; i <= 4; i++) {
      low.fillRect(x + i - 1, y - 1 + i, 3, 2);
      low.fillRect(x + i - 1, y - 1 - i, 3, 2);
    }
    low.globalAlpha = 1;
  }

  /** Marca no chão de quem vai ser atingido. */
  function dangerMark(target: Point, color: string): void {
    add(0.9, (p) => {
      const { low } = painter;
      low.globalAlpha = calm ? 0.35 : 0.25 + 0.3 * Math.abs(Math.sin(p * 12));
      low.fillStyle = color;
      low.beginPath();
      low.ellipse(onScreen(target.x), target.y - 1, 12 + 14 * easeOutCubic(p), 4 + 4 * easeOutCubic(p), 0, 0, 7);
      low.fill();
    });
  }

  function stream(from: Point, to: Point, colors: Palette): void {
    add(0.6, (p) => {
      const { low } = painter;
      const x = onScreen(from.x), y = from.y - 44;
      const dx = onScreen(to.x) - x, dy = chestOf(to) - y;
      for (let i = 0; i < 22; i++) {
        const part = p * 1.4 - i * 0.02;
        if (part < 0 || part > 1) continue;
        low.globalAlpha = 1 - i / 22;
        low.fillStyle = colors[i % 2];
        const size = 4 - i * 0.14;
        low.fillRect(x + dx * part, y + dy * part - Math.sin(part * Math.PI) * 22 + Math.sin(part * 12) * 3, size, size);
      }
    });
  }

  return {
    add, burst, embers, show, flare, ring, shoot, mobShoot, approach, special, splash, touch, arc, pillar, engulf, circle, auraRing, dome, stars, muted, reticle, dangerMark, stream,
    /** O corte comum acompanha quem golpeia. */
    swing(hero: Point, strong: boolean, wait: number): void {
      const name: SpellArt = strong ? "giro" : "corte";
      add(strong ? 0.42 : 0.24, (p) => {
        const { x, y } = hero;
        painter.stamp(name, p, onScreen(x) + (strong ? 6 : 12), y - (strong ? 26 : 34), { scale: strong ? 0.95 : 0.82, alpha: 0.95 });
      }, wait);
    },
    /** O rastro do golpe do monstro, virado para os heróis. */
    slash(mob: Point, reach: number, size: number, wait: number): void {
      add(0.22, (p) => painter.stamp("corte", easeOutCubic(p), onScreen(mob.x) - reach, chestOf(mob), { scale: 0.7 * size, alpha: 0.85, flip: true }), wait);
    },
    clear(): void {
      effects.clear();
      particles.clear();
      shots.clear();
    },
    tick(time: number): void {
      now = time;
    },
    /** Um passo fixo: só o que nasce no caminho. */
    step: trail,
    /** Fica entre o cenário e os bonecos. */
    drawShade(): void {
      const p = (now - dimmed) / 0.55;
      if (p >= 1) return;
      painter.low.globalAlpha = 0.5 * (1 - easeInOutSine(p));
      painter.low.fillStyle = "#07040f";
      painter.low.fillRect(0, 0, painter.width, painter.height);
      painter.low.globalAlpha = 1;
    },
    draw(): void {
      const { low } = painter;
      effects.sweep((effect) => {
        const p = (now - effect.at) / effect.lasts;
        if (p >= 1) return false;
        if (p >= 0) effect.draw(p);
        low.globalAlpha = 1;
        return true;
      });
      shots.sweep((shot) => {
        const p = (now - shot.at) / shot.lasts;
        if (p >= 1) return false;
        if (p >= 0) drawShot(shot, p);
        return true;
      });
      particles.sweep(({ x, y, vx, vy, gravity, at, lasts, color, size: full }) => {
        const age = now - at, p = age / lasts;
        if (p >= 1) return false;
        const size = Math.max(1, painter.snap(full * (1 - easeInQuad(p) * 0.8)));
        low.fillStyle = color;
        low.fillRect(painter.snap(onScreen(x + vx * age)), painter.snap(y + vy * age + (gravity * age * age) / 2), size, size);
        return true;
      });
    },
  };
}
