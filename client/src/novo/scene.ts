// Desenho da luta: visão lateral, grupo em marcha, câmera, golpes e luzes.
// Só mostra o que battle.ts manda; nenhuma regra do jogo mora aqui.
import { ABILITIES, type AbilityId } from "../../../shared/abilities.js";
import { CLASS_IDS, TIERS, type ClassId } from "../../../shared/catalog.js";
import type { BossSkillId } from "../../../shared/boss-skills.js";
import type { HeroEffect, MobEffect } from "../../../shared/combat.js";
import type { HuntId } from "../../../shared/dungeons.js";
import type { BattleScene, Drop, Hud, Lives, SceneMob } from "./battle.js";
import { short, fightStats } from "./format.js";
import type { Role } from "../../../shared/waves.js";
import { isRanged } from "../../../shared/waves.js";
import { biteLeap, frontOf, placeQueue, swordStep } from "./formation.js";
import { clamp01, easeInOutSine, easeInQuad, easeOutBack, easeOutCubic, easeOutElastic } from "./easing.js";
import { colorsOf, createMagic, GOLD, HEALING, lookOf, paletteOf, TINTS, type Palette, type Point } from "./magic.js";
import { blend, moveGauge, newBody, newGauge, place, remember, settle, stretchOfBlow, wobble, type Body, type Gauge, type Stretch } from "./motion.js";
import { createPool } from "./pool.js";
import { Painter, SCALE, VIEW_HEIGHT } from "./painter.js";
import { cellOf, chantAt, sceneFileOf, HERO_TOP, RAISED, sheetOf, sizeOf, STRIKE } from "./sheets.js";
import { LAYERS, STAGE_WIDTH, marksOf, type Mark } from "./stages.js";
import { itemArt } from "./slots.js";
import { airOf } from "./scenery.js";

const WAVE_DISTANCE = 250;
/** Distância de onde os monstros surgem até a linha da luta, e segundos em que vão aparecendo. */
const SPAWN_DISTANCE = 460;
const APPEAR_SECONDS = 0.4;
/** As paisagens antigas têm 1280 x 240 pontos e aparecem com o dobro do tamanho. */
/** Clarão do fogo comum. */
const FIRE_GLOW = "#ff6e28";
/** Abaixo desta largura o grupo anda mais junto, para o último herói não sair pela borda. */
const NARROW = 720;
const LANES = [390, 402, 377];
/** Espaço atrás do Guerreiro, que vai destacado na frente, e entre os outros heróis: tela larga e estreita. */
const HERO_GAPS = { wide: { guard: 112, others: 84 }, narrow: { guard: 66, others: 48 } };
/** Altura do chão de cada monstro, da frente para trás: a fila entra e sai para ninguém tapar o outro. */
const MOB_LANES = [388, 398, 378, 402, 384, 394, 376];
/** Tamanho de cada função, em cima do tamanho da criatura. */
const ROLE_SIZE: Readonly<Record<Role, number>> = { common: 1, small: 0.78, brute: 1.18, shooter: 0.95, caster: 1, captain: 1, boss: 1.25 };
/** Quem ataca de longe fica afastado do primeiro herói mesmo quando a frente morre. */
const SHOOTER_AT = { wide: 210, narrow: 90 };
/** Distância do herói da frente à borda esquerda, em parte da tela. */
const FRONT_AT = 0.36;
/** Folga no fim da marcha, para todos já estarem parados no primeiro golpe. */
const SETTLE_SECONDS = 0.55;
/** Quem vem atrasado nunca sai pela esquerda: fica no mínimo a esta distância da borda. */
const EDGE = 30;
/** Linha dos nomes das habilidades do herói da frente, em pontos da tela. */
const NAMES_Y = (LANES[0] - HERO_TOP - 84) * SCALE;
/** Segundos de volta à guarda depois do golpe. */
const RECOVER = { hero: 0.4, mob: 0.45 };
const HURT_SECONDS = 0.32;
/** Clarão branco de quem levou o golpe. */
const FLASH_SECONDS = 0.08;
/** Tremor da tela, em pontos: nunca passa de 3. */
const SHAKE = { step: 1, crit: 1.6, sweep: 2.4, strong: 2.6, max: 3 };
/** As que sacodem o chão mais que as outras. */
const HEAVIEST: readonly AbilityId[] = ["meteor", "quake"];
/** Cor de quem está lento: do gelo ou da maldição. */
const SLOWED = 0.34;
/** Quanto o nome da habilidade fica na tela, e o mínimo quando outro já vem atrás. */
const NAME_SECONDS = { most: 0.8, least: 0.5 };
/** Pose de quem ergue uma aura sem parar para lançar. */
const AURA_POSE = 0.55;
/** Altura de onde o chefe cai ao entrar. */
const BOSS_DROP = 170;
/** Vultos que a investida deixa para trás: atraso em segundos e força. */
const ECHOES = [[0.09, 0.12], [0.06, 0.2], [0.03, 0.3]] as const;
/** Os números do canto mudam neste intervalo, em segundos. */
const STATS_EVERY = 0.15;
/** O empurrão do boss: tempo no ar, altura do voo, distância e espaço entre os que param na borda. */
const THROW = { seconds: 0.45, height: 26, far: 230, part: 0.25, apart: 28 };
const SKILL_COLORS: Readonly<Record<BossSkillId, Palette>> = {
  stun: ["#fff8d0", "#ffe45c", "#7a4a12"], silence: ["#f0e2ff", "#b78bff", "#3d2466"], push: ["#f2fbff", "#9fd8ff", "#2c5878"], summon: ["#ffe0d0", "#ff8a5a", "#6a2418"],
};
const TEXTS = 48, PIECES = 40;
const FALL_SECONDS = 0.6;

/** Efeito que ainda dura, e a habilidade que o pôs. */
interface Lasting { until: number; ability: AbilityId }
interface Actor extends Body { speed: number; moving: boolean; gauge: Gauge }
interface HeroActor extends Actor {
  cls: ClassId; visible: boolean; rank: number;
  attackAt: number; reach: number; dash: number; dashFrom: number; raised: boolean;
  /** Até quando vem atrasado, num passo que o faz chegar nessa hora. */
  arriveAt: number;
  hurtAt: number; calls: { ability: AbilityId; at: number }[]; casting: AbilityId; auras: Partial<Record<HeroEffect, Lasting>>; chantAt: number; chantUntil: number; fallen: boolean; fellAt: number;
  /** Até quando está atordoado e sem voz, e quando o boss o jogou para trás. */
  stunUntil: number; muteUntil: number; thrownAt: number;
}
/** `post`: onde fica quem ataca de longe; nulo para quem bate de perto e vem até o herói. */
interface MobActor extends Actor { ref: SceneMob; post: number | null; curses: Partial<Record<MobEffect, Lasting>>; attackAt: number; reach: number; dash: number; raised: boolean; chantAt: number; chantUntil: number; hitAt: number; hitColor: string; bornAt: number; landed: boolean; diedAt: number | null; phase: number; chest: number }
interface FloatingText { owner: Actor; text: string; color: string; size: number; big: boolean; at: number; x: number; y: number; lasts: number }
interface Loot extends Body { vx: number; vy: number; floor: number; at: number; drop: Drop | null }
interface Mote { x: number; y: number; depth: number; phase: number }

const between = (a: number, b: number): number => a + Math.random() * (b - a);
const wrap = (value: number, size: number): number => ((value % size) + size) % size;
const chestOf = (actor: Actor & { chest?: number }): number => actor.y - (actor.chest ?? 34);
/** Nenhuma criatura passa de 4 heróis de altura. */
const mobSize = (ref: SceneMob): number => Math.min(sizeOf(ref.sprite, ref.boss) * ROLE_SIZE[ref.role], (4 * HERO_TOP) / sheetOf(ref.sprite).top);
const halfOf = (ref: SceneMob): number => sheetOf(ref.sprite).half * mobSize(ref);
/** Altura do corpo na cena. */
const tallOf = (ref: SceneMob): number => sheetOf(ref.sprite).top * mobSize(ref);
/** Efeitos crescem com a criatura, mas menos que ela. */
const effectSize = (ref: SceneMob): number => (tallOf(ref) / HERO_TOP) ** 0.6;

function mobPalette({ sprite }: SceneMob): Palette {
  if (sprite.endsWith("dourado")) return GOLD;
  return ["#fff", "#ffb08a", "#a83a3a"];
}

/** Ponto do golpe, de 0 a 1: prepara até acertar e depois volta à guarda. */
function blowAt(since: number, reach: number, recover: number, raised: boolean): number {
  const from = raised ? RAISED : 0;
  return since < reach ? from + ((STRIKE - from) * since) / reach : STRIKE + (1 - STRIKE) * ((since - reach) / recover);
}

/** Investida: avança enquanto prepara, segura no acerto e recua. Vai de 0 a 1. */
function dashAt(since: number, reach: number, recover: number): number {
  if (since < reach) return easeInQuad(clamp01(since / reach));
  const back = (since - reach - 0.1) / (recover - 0.1);
  return 1 - easeInOutSine(clamp01(back));
}

/** Barra do chefe: a altura normal, a da tela estreita com o quadro do canto e o espaço que ela pede abaixo dos quadros da página. */
const BOSS_BAR = { y: 46, narrow: 104, gap: 44 };
/** A partir desta largura, em pontos, a barra do chefe cabe entre os quadros da página. */
const ROOMY = 1400;

export interface Scene extends BattleScene {
  /** Até onde descem os quadros da página sobre a luta, em pixels dela. Nulo: não há quadros, e a cena desenha o do canto. */
  setFrames(bottom: number | null): void;
}

/** `calm` respeita quem pede menos movimento: sem tremor, investidas nem partículas no ar. */
export function createScene(canvas: HTMLCanvasElement, calm: boolean): Scene {
  const painter = new Painter(canvas, undefined, "cena/", SCALE, SCALE);
  const heroes = Object.fromEntries(CLASS_IDS.map((cls) => [cls, newHero(cls)])) as Record<ClassId, HeroActor>;
  const actors = new Map<SceneMob, MobActor>();
  let hunt: HuntId = "rats";
  let now = 0;
  /** A câmera anda como os bonecos: em passos fixos, com o quadro entre dois deles. */
  const eye = newBody(0, 0);
  let goal = 0;
  /** Onde o herói da frente para. Só cresce: quem avançou não volta. */
  let vanguard = 0;
  let shake = 0;
  /** Pontos por segundo da marcha até a próxima onda. */
  let pace = { hero: 165, mob: 165 };
  let fadeAt = -9;
  let title: { text: string; color: string; at: number } | null = null;
  let warning: { name: string; color: string; at: number } | null = null;
  const texts = createPool<FloatingText>(TEXTS, () => ({ owner: heroes.warrior, text: "", color: "", size: 0, big: false, at: 0, x: 0, y: 0, lasts: 1 }));
  const loot = createPool<Loot>(PIECES, () => ({ ...newBody(0, 0), vx: 0, vy: 0, floor: 0, at: 0, drop: null }));
  const bossGauge = newGauge();
  /** Quem é desenhado neste quadro, de trás para a frente. */
  const figures: Actor[] = [];
  let line: HeroActor[] = [];
  let stats = { at: -9, texts: [] as string[] };
  let motes: Mote[] = [];
  let damageLog: { at: number; amount: number }[] = [];
  let killLog: number[] = [];

  const onScreen = (x: number): number => painter.snap(x - eye.x);
  const magic = createMagic(painter, calm, onScreen);

  let frames: number | null = null;
  let bossBarY = BOSS_BAR.y;
  /** A área mudou de tamanho. Trocar o tamanho apaga a tela, então espera o próximo desenho. */
  let outgrown = false;

  function placeBossBar(): void {
    if (frames === null) bossBarY = canvas.width < 1100 ? BOSS_BAR.narrow : BOSS_BAR.y;
    else if (!frames || painter.width >= ROOMY) bossBarY = BOSS_BAR.y;
    else bossBarY = Math.round((frames * canvas.height) / (canvas.clientHeight || canvas.height)) + BOSS_BAR.gap;
  }

  function resize(): void {
    outgrown = false;
    const changed = painter.fit();
    placeBossBar();
    if (!changed) return;
    motes = Array.from({ length: Math.round(painter.width / 18) }, () => ({ x: between(0, painter.width), y: between(0, VIEW_HEIGHT * 0.8), depth: between(0.4, 1.2), phase: between(0, 9) }));
  }
  resize();
  addEventListener("resize", resize);
  new ResizeObserver(() => { outgrown = true; }).observe(canvas);

  /** Mostra o nome da habilidade sobre o herói. Se outro acabou de aparecer, ele espera a vez. */
  function callOut(hero: HeroActor, ability: AbilityId): void {
    const [last] = hero.calls;
    hero.calls = [{ ability, at: Math.max(now, last ? last.at + NAME_SECONDS.least : 0) }, ...(last ? [last] : [])];
    hero.casting = ability;
  }
  const leftOf = (effect: Lasting | undefined): number => (effect ? effect.until - now : 0);

  function floatText(owner: Actor, text: string, color: string, size: number, big = false): void {
    let near = 0;
    texts.sweep((t) => {
      if (t.owner === owner && now - t.at < 0.45) near++;
      return now - t.at < t.lasts;
    });
    Object.assign(texts.take(), { owner, text, color, size, big, at: now, x: ("cls" in owner ? heroX(owner as HeroActor) : owner.x) + between(-12, 12), y: owner.y - headOf(owner) - (near % 5) * 24, lasts: big ? 1.1 : 0.8 });
  }

  /** Altura em que os números de um boneco nascem. */
  const headOf = (owner: Actor): number => ("ref" in owner ? Math.min(tallOf((owner as MobActor).ref), 230) : HERO_TOP) + 20;

  function addLoot(from: MobActor, vx: number, vy: number, floor: number, drop: Drop | null): void {
    const piece = loot.take();
    place(piece, from.x, chestOf(from));
    Object.assign(piece, { vx, vy, floor, at: now, drop });
  }

  /** O tiro sai da mão do monstro no meio do gesto e chega ao herói em `delay` segundos. */
  function launch(mob: MobActor, hero: HeroActor, delay: number): void {
    const { ref } = mob, size = effectSize(ref), wait = delay * 0.45;
    const from = { x: mob.x - halfOf(ref) * 0.8, y: chestOf(mob) - 4 };
    magic.flare({ x: from.x, y: from.y + 34 }, TINTS[ref.element][1], 34 * size, 0.2, wait);
    magic.mobShoot(from, hero, ref.element, /^(skeleton|boneArcher)/.test(ref.sprite), Math.min(1.5, size), delay - wait, wait);
  }

  const tremble = (power: number): void => {
    if (!calm) shake = Math.min(SHAKE.max, Math.max(shake, power));
  };

  /** Último monstro atingido por uma habilidade: a corrente de raios salta dele para o próximo. */
  let struck: MobActor | null = null;
  const isArcher = (cls: ClassId): boolean => cls === "archer" || cls === "arbalist";
  /** De onde sai o tiro: o arco, a besta ou a ponta do cajado. */
  const muzzleOf = ({ cls, x, y }: HeroActor): Point => (cls === "archer" ? { x: x + 32, y: y - 54 } : cls === "arbalist" ? { x: x + 30, y: y - 45 } : { x: x + 44, y: y - 52 });

  /** Começa o gesto que acerta depois de `delay` segundos. O Guerreiro dá um passo até o alvo. */
  function beginBlow(hero: HeroActor, mob: MobActor | undefined, delay: number, raised: boolean): void {
    const melee = hero.cls === "warrior";
    hero.dashFrom = heroX(hero) - hero.x;
    hero.attackAt = now;
    hero.raised = raised;
    hero.reach = melee ? Math.max(0.14, delay) : Math.min(0.35, Math.max(0.14, delay * 0.5));
    hero.dash = melee && mob ? swordStep(mob.x - halfOf(mob.ref) - hero.x) : 0;
    hero.chantUntil = Math.min(hero.chantUntil, now);
  }

  // ---------- movimento ----------
  /** Anda até `target`, ganhando e perdendo velocidade aos poucos. */
  function walk(actor: Actor, target: number, top: number, dt: number): void {
    const distance = target - actor.x;
    const wanted = Math.sign(distance) * Math.min(top, Math.abs(distance) * 7);
    actor.speed += (wanted - actor.speed) * Math.min(1, dt * 11);
    const moved = Math.abs(distance) < 0.4 && Math.abs(actor.speed) < 6 ? distance : actor.speed * dt;
    actor.x += moved;
    actor.walked += Math.abs(moved);
    actor.moving = Math.abs(actor.speed) > 16;
  }

  /** Quem caiu vai para o fim da fila, e o próximo assume a frente. */
  const shooterAt = (): number => (painter.width < NARROW ? SHOOTER_AT.narrow : SHOOTER_AT.wide);
  const queueOf = (refs: readonly SceneMob[]): number[] =>
    placeQueue(refs.map((ref) => ({ role: ref.role, half: halfOf(ref) })), shooterAt(), painter.width * (1 - FRONT_AT));

  function moveHeroes(team: readonly ClassId[], lives: Lives, dt: number): void {
    line = team.map((cls) => heroes[cls]);
    for (const hero of line) hero.fallen = lives[hero.cls] === 0;
    line.sort((a, b) => Number(a.fallen) - Number(b.fallen));
    const { guard, others } = painter.width < NARROW ? HERO_GAPS.narrow : HERO_GAPS.wide;
    const behind = (rank: number): number => (rank ? (line[0].cls === "warrior" ? guard : others) + (rank - 1) * others : 0);
    for (const hero of Object.values(heroes)) if (!line.includes(hero)) hero.visible = false;
    vanguard = frontOf(vanguard, goal, rangedAhead(line[0]));
    line.forEach((hero, rank) => {
      if (!hero.visible || Math.abs(hero.x - goal) > 900) {
        hero.visible = true;
        place(hero, Math.min(goal - WAVE_DISTANCE, eye.x) - 20 - behind(rank), LANES[rank]);
      }
      const down = now - hero.fellAt < FALL_SECONDS + 0.3;
      const spot = vanguard - behind(rank);
      const top = now < hero.arriveAt ? Math.min(pace.hero, (spot - hero.x) / (hero.arriveAt - now)) : pace.hero + rank * 4;
      const flown = (now - hero.thrownAt) / THROW.seconds;
      if (flown < 1) fly(hero, flown, dt);
      else if (!down) walk(hero, spot, Math.max(0, top), dt);
      if (now < hero.arriveAt) hero.x = Math.max(hero.x, eye.x + EDGE + (hero.thrownAt > 0 ? (line.length - 1 - rank) * THROW.apart : 0));
      hero.y += (LANES[rank] - hero.y) * Math.min(1, dt * 8);
      hero.kick *= Math.exp(-dt * 11);
      hero.rank = rank;
      moveGauge(hero.gauge, lives[hero.cls] ?? 1, dt);
    });
  }

  /** Jogado para trás: sai rápido e perde força no ar. */
  function fly(hero: HeroActor, part: number, dt: number): void {
    hero.x -= ((Math.min(THROW.far, painter.width * THROW.part) * 2 * (1 - part)) / THROW.seconds) * dt;
    hero.speed = 0;
    hero.moving = false;
  }
  const flightOf = (hero: HeroActor): number => (calm ? 0 : Math.sin(Math.PI * clamp01((now - hero.thrownAt) / THROW.seconds)) * THROW.height);

  /** Na ordem da fila: o boss fica atrás de quem ele chamou. */
  const living = (): MobActor[] => [...actors.values()].filter(({ diedAt }) => diedAt === null).sort((a, b) => Number(a.ref.boss) - Number(b.ref.boss));

  /** O próximo alvo do Guerreiro, se ele ataca de longe: onde está o corpo dele. */
  function rangedAhead(front: HeroActor): { role: Role; left: number } | undefined {
    const [first] = living();
    if (front.cls !== "warrior" || front.fallen || !first || first.post === null) return;
    return { role: first.ref.role, left: first.post - halfOf(first.ref) - goal };
  }

  function moveMobs(dt: number): void {
    for (const [ref, mob] of actors) {
      mob.kick *= Math.exp(-dt * 10);
      if (mob.diedAt !== null && now - mob.diedAt > 1.1) actors.delete(ref);
    }
    const queue = living(), lefts = queueOf(queue.map(({ ref }) => ref));
    for (const [turn, mob] of queue.entries()) {
      const { ref, walked } = mob;
      walk(mob, mob.post ?? vanguard + lefts[turn] + halfOf(ref), pace.mob, dt);
      moveGauge(ref.boss ? bossGauge : mob.gauge, ref.hp / ref.max, dt);
      if (ref.boss) shakeBySteps(mob, walked);
      if (ref.boss && !mob.landed && now - mob.bornAt >= APPEAR_SECONDS) land(mob);
    }
  }

  /** O chefe entra caindo do alto: poeira e tremor quando pousa. */
  function land(mob: MobActor): void {
    mob.landed = true;
    if (calm) return;
    tremble(SHAKE.max);
    magic.show("golpe-fisico", mob, { scale: effectSize(mob.ref), lasts: 0.6 });
    magic.burst(mob.x, mob.y - 6, ["#cbb596", "#8a7458"], 22, 150, 40);
  }

  /** O chão treme a cada passo do chefe. */
  function shakeBySteps(mob: MobActor, before: number): void {
    const step = (sheetOf(mob.ref.sprite).stride * mobSize(mob.ref)) / 2;
    if (Math.floor(mob.walked / step) !== Math.floor(before / step)) tremble(SHAKE.step);
  }

  /** Com o time jogado para trás, a câmera fica na linha da luta. */
  function moveCamera(front: HeroActor, dt: number): void {
    const target = (front.thrownAt > 0 && now < front.arriveAt ? vanguard : front.x) - painter.width * FRONT_AT;
    if (Math.abs(target - eye.x) > 1000) place(eye, target, 0);
    else eye.x += (target - eye.x) * (1 - Math.exp(-dt * 5));
  }

  /** O monstro entra em cena em `x`. `turn`: o lugar dele na fila, que dá a altura do chão. */
  function enter(ref: SceneMob, x: number, turn: number, post: number | null): MobActor {
    const mob: MobActor = {
      ...newBody(x, MOB_LANES[turn % MOB_LANES.length]), gauge: newGauge(), ref, post, curses: {}, speed: 0, walked: turn * 17, landed: false, moving: true, attackAt: -9, reach: 0.3, dash: 0, raised: false,
      chantAt: -9, chantUntil: -9, hitAt: -9, hitColor: "#fff", bornAt: now, diedAt: null, phase: between(0, 6), chest: tallOf(ref) * 0.47,
    };
    actors.set(ref, mob);
    return mob;
  }

  // ---------- desenho ----------
  function drawBackground(): void {
    painter.low.globalAlpha = 1;
    for (const { part, speed, x, y } of LAYERS) painter.layer(`fase/${hunt}-${part}.webp`, eye.x * SCALE * speed + x, y);
    for (const mark of marksOf(hunt)) {
      repeat(mark[1] / SCALE - eye.x, STAGE_WIDTH / SCALE, painter.width, 160, (x) => drawMark(mark, x));
    }
  }

  /** Repete `draw` para cada cópia visível de um ponto do cenário, que se repete a cada `span`. */
  function repeat(at: number, span: number, width: number, margin: number, draw: (x: number) => void): void {
    for (let x = wrap(at + margin, span) - margin; x < width + margin; x += span) draw(x);
  }

  function drawMark([kind, phase, markY, radius, color]: Mark, x: number): void {
    const y = markY / SCALE;
    if (kind === "flame") painter.flame(x, y + 4, radius, calm ? 0 : now + phase * 0.37, color);
    else if (kind === "smoke") drawSmoke(x, y);
    else {
      const flicker = calm || kind === "light" ? 0 : Math.sin(now * 9 + phase) * 0.05 + Math.sin(now * 17 + phase * 2) * 0.03;
      painter.glow(x, y, (radius / SCALE) * 0.95, color ?? FIRE_GLOW, 0.34 + flicker);
    }
  }

  function drawSmoke(x: number, y: number): void {
    const puffs = 7;
    for (let i = 0; i < puffs; i++) {
      const p = calm ? i / puffs : (now * 0.22 + i / puffs) % 1;
      painter.low.globalAlpha = 0.3 * (1 - p);
      painter.disc(x + Math.sin(p * 5 + i) * 8 + p * 23, y - p * 85, (8 + 20 * p) * (1 - p * 0.4), "#706076");
    }
    painter.low.globalAlpha = 1;
  }

  function drawAir(): void {
    if (calm) return;
    const { low } = painter;
    const [color, speed] = airOf(hunt);
    low.fillStyle = color;
    for (const mote of motes) {
      const x = wrap(mote.x - eye.x * mote.depth * 0.6 + Math.sin(now + mote.phase) * 8, painter.width);
      const y = wrap(mote.y + now * speed * mote.depth, VIEW_HEIGHT * 0.84);
      const size = mote.depth > 0.9 ? 2 : 1;
      low.globalAlpha = 0.35 + Math.sin(now * 2 + mote.phase) * 0.3;
      low.fillRect(painter.snap(x), painter.snap(y), size * 1.8, size * 1.8);
    }
    low.globalAlpha = 1;
  }

  /** Quem caiu acompanha o grupo como um vulto, até o andar recomeçar. */
  function drawGhost(hero: HeroActor): void {
    const since = now - hero.fellAt;
    const file = sceneFileOf(hero.cls), sheet = sheetOf(hero.cls);
    if (since < FALL_SECONDS + 0.3) {
      painter.cel(file, sheet, cellOf("fall", since / FALL_SECONDS), onScreen(hero.x), hero.y, { alpha: 1 - Math.max(0, since - FALL_SECONDS) * 2 });
      return;
    }
    painter.cel(file, sheet, cellOf("idle", now * 0.7), onScreen(hero.x), hero.y, { alpha: 0.32, lift: calm ? 4 : 5 + Math.sin(now * 2 + hero.rank) * 3, shadow: 0 });
  }

  /** Movimento de quem não está golpeando nem lançando. */
  function restCell(actor: Actor & { stunUntil?: number }, stride: number, hurtSince: number, phase: number): readonly [number, number] {
    if (hurtSince >= 0 && hurtSince < HURT_SECONDS && !calm) return cellOf("hurt", hurtSince / HURT_SECONDS);
    if ((actor.stunUntil ?? 0) > now) return cellOf("hurt", 0.5);
    if (actor.moving) return cellOf("run", actor.walked / stride);
    return cellOf("idle", now * 0.75 + phase);
  }

  /** Quanto a investida do golpe leva o herói à frente. */
  function lungeOf(hero: HeroActor, since: number): number {
    if (calm || since < 0 || since > hero.reach + RECOVER.hero) return 0;
    const part = dashAt(since, hero.reach, RECOVER.hero);
    // Golpes seguidos partem de onde o anterior deixou o herói.
    return since < hero.reach ? hero.dashFrom + (hero.dash - hero.dashFrom) * part : hero.dash * part;
  }
  const heroX = (hero: HeroActor): number => hero.x + (calm ? 0 : hero.kick) + lungeOf(hero, now - hero.attackAt);

  /** Clarão branco e curto de quem levou o golpe; mais fraco no chefe, que ocupa meia tela. */
  const flashOf = (since: number, power = 0.85): readonly [string, number] | undefined =>
    (since >= 0 && since < FLASH_SECONDS ? ["#fff", power * (1 - easeInQuad(since / FLASH_SECONDS))] : undefined);

  /** Balanço do passo, somado ao do desenho; parado, só a respiração. */
  const bobOf = (actor: Actor, stride: number, size: number): number => (calm || !actor.moving ? 0 : Math.abs(Math.sin((actor.walked / stride) * 2 * Math.PI)) * 1.8 * size);
  const breathOf = (phase: number): Stretch => (calm ? [1, 1] : [1, 1 + Math.sin(now * 2.6 + phase) * 0.008]);

  /** Vultos claros atrás de quem investe. */
  function drawEchoes(since: number, reach: number, offset: (since: number) => number, draw: (dx: number, alpha: number) => void): void {
    if (calm || since < reach * 0.4 || since > reach + 0.1) return;
    const here = offset(since);
    for (const [late, alpha] of ECHOES) {
      const back = offset(Math.max(0, since - late)) - here;
      if (Math.abs(back) > 5) draw(back, alpha);
    }
  }

  /** Onde o herói está agora; os efeitos presos nele acompanham a investida. */
  const spotOf = (hero: HeroActor): Point => ({
    get x() { return heroX(hero); },
    get y() { return hero.y; },
  });

  function drawHero(hero: HeroActor): void {
    if (hero.fallen) return drawGhost(hero);
    const since = now - hero.attackAt, hurt = now - hero.hurtAt;
    const sheet = sheetOf(hero.cls), x = onScreen(heroX(hero));
    const file = sceneFileOf(hero.cls);
    let cell: readonly [number, number], stretch = breathOf(hero.rank);
    if (since < hero.reach + RECOVER.hero) {
      cell = cellOf("blow", blowAt(since, hero.reach, RECOVER.hero, hero.raised));
      if (!calm) stretch = stretchOfBlow(since, hero.reach, hero.cls === "warrior" ? 1 : 0.55);
      drawEchoes(since, hero.reach, (at) => lungeOf(hero, at), (dx, alpha) => painter.cel(file, sheet, cell, x + dx, hero.y, { alpha, shadow: 0 }));
    } else if (now < hero.chantUntil) {
      const part = (now - hero.chantAt) / (hero.chantUntil - hero.chantAt);
      const palette = colorsOf(hero.casting);
      cell = cellOf("cast", chantAt(now - hero.chantAt));
      magic.circle(hero, palette, part);
      painter.glow(x, chestOf(hero) - 20, 30 + 40 * part, palette[1], 0.4 + part * 0.5);
    } else cell = restCell(hero, sheet.stride, hurt, hero.rank * 0.3);
    if (!calm && hurt >= 0 && hurt < HURT_SECONDS && since > hero.reach) stretch = wobble(hurt, -0.07);
    drawAuras(hero);
    painter.cel(file, sheet, cell, x, hero.y, { stretch, lift: bobOf(hero, sheet.stride, 1) + flightOf(hero), flash: flashOf(hurt) });
    drawShields(hero);
    if (hero.stunUntil > now) magic.stars(heroX(hero), hero.y - HERO_TOP, 20);
    if (hero.muteUntil > now) magic.muted(spotOf(hero), hero.muteUntil - now);
  }

  /** Aros no chão, atrás do boneco: um por aura. */
  function drawAuras(hero: HeroActor): void {
    let turn = 0;
    for (const effect of Object.values(hero.auras)) {
      const left = leftOf(effect);
      if (left > 0) magic.auraRing(spotOf(hero), colorsOf(effect.ability), left, turn++ * 0.9);
    }
  }
  /** Cúpula na frente do boneco: cheia para quem está imune, leve para quem tem o escudo da Sacerdote. */
  function drawShields(hero: HeroActor): void {
    const { immune, guard } = hero.auras;
    if (leftOf(immune) > 0) magic.dome(spotOf(hero), colorsOf(immune!.ability), leftOf(immune), 1.6);
    else if (guard?.ability === "aegis" && leftOf(guard) > 0) magic.dome(spotOf(hero), colorsOf(guard.ability), leftOf(guard), 0.7);
  }

  function drawMob(mob: MobActor): void {
    const { ref } = mob;
    const sheet = sheetOf(ref.sprite), size = mobSize(ref), file = sceneFileOf(ref.sprite, ref.boss);
    const look = { scale: size, shadow: sheet.half * 2.2 * size, alpha: easeOutCubic(clamp01((now - mob.bornAt) / APPEAR_SECONDS)) };
    if (mob.diedAt !== null) {
      const since = now - mob.diedAt;
      const fade = 1 - easeInOutSine(clamp01((since - 0.6) / 0.45));
      if (fade > 0) painter.cel(file, sheet, cellOf("fall", since / 0.5), onScreen(mob.x + easeOutCubic(Math.min(1, since / 0.5)) * 16 * size), mob.y, { ...look, alpha: fade, stretch: calm ? undefined : wobble(since - 0.4, 0.08), flash: flashOf(since, ref.boss ? 0.4 : undefined) });
      return;
    }
    const since = now - mob.attackAt, hit = now - mob.hitAt;
    const lunge = (at: number): number => (calm ? 0 : -mob.dash * dashAt(at, mob.reach, RECOVER.mob));
    let x = mob.x + (calm ? 0 : mob.kick), stretch = arrivalOf(mob);
    let cell: readonly [number, number];
    if (since < mob.reach + RECOVER.mob) {
      cell = cellOf("blow", blowAt(since, mob.reach, RECOVER.mob, mob.raised));
      x += lunge(since);
      if (!calm) stretch = stretchOfBlow(since, mob.reach, ref.boss ? 0.6 : 0.9);
      drawEchoes(since, mob.reach, lunge, (dx, alpha) => painter.cel(file, sheet, cell, onScreen(x + dx), mob.y, { scale: size, alpha, shadow: 0 }));
    } else if (now < mob.chantUntil) cell = cellOf("cast", chantAt(now - mob.chantAt));
    else {
      cell = restCell(mob, sheet.stride * size, hit, mob.phase);
      if (!calm && hit < HURT_SECONDS) stretch = wobble(hit, ref.boss ? -0.03 : -0.09);
    }
    painter.cel(file, sheet, cell, onScreen(x), mob.y, { ...look, stretch, lift: dropOf(mob) + bobOf(mob, sheet.stride * size, size * 0.7), flash: flashOf(hit, ref.boss ? 0.4 : undefined) ?? chillOf(mob) });
    drawCurses(mob);
  }

  /** Quem está lento fica da cor do gelo ou da maldição. */
  const chillOf = ({ curses: { slow } }: MobActor): readonly [string, number] | undefined =>
    (leftOf(slow) > 0 ? [colorsOf(slow!.ability)[1], SLOWED * Math.min(1, leftOf(slow) * 2)] : undefined);

  /** A Luz Vital devolve um pouco a cada flecha: o número aparece uma vez por segundo, com a soma. */
  const stolen = { amount: 0, shownAt: -9 };
  function stealLife(archer: HeroActor, hero: HeroActor, amount: number): void {
    stolen.amount += amount;
    if (now - stolen.shownAt < 1) return;
    floatText(hero, `+${short(stolen.amount)}`, HEALING[1], 22);
    if (archer !== hero) magic.stream(spotOf(archer), spotOf(hero), TINTS.luz);
    Object.assign(stolen, { amount: 0, shownAt: now });
  }

  function drawCurses(mob: MobActor): void {
    const { stun } = mob.curses;
    if (leftOf(stun) > 0) magic.stars(mob.x, mob.y - tallOf(mob.ref) - 26, Math.min(46, halfOf(mob.ref) * 0.8));
  }

  /** O chefe cai do alto e se achata ao pousar; os outros crescem até o tamanho deles. */
  function arrivalOf(mob: MobActor): Stretch {
    const since = now - mob.bornAt;
    if (calm) return [1, 1];
    if (mob.ref.boss) return since < APPEAR_SECONDS ? [0.94, 1.07] : since < APPEAR_SECONDS * 2 ? wobble(since - APPEAR_SECONDS, 0.16) : breathOf(mob.phase);
    if (since >= APPEAR_SECONDS) return breathOf(mob.phase);
    const grown = 0.6 + 0.4 * easeOutBack(since / APPEAR_SECONDS);
    return [grown, grown];
  }
  const dropOf = (mob: MobActor): number => (calm || !mob.ref.boss ? 0 : BOSS_DROP * (1 - easeInQuad(clamp01((now - mob.bornAt) / APPEAR_SECONDS))));

  const restsFor = (piece: Loot): number => (piece.drop ? 1.7 : 0.7);

  /** O que caiu quica, descansa e depois voa para o herói da frente. */
  function moveLoot(collector: Actor, dt: number): void {
    loot.sweep((piece) => {
      remember(piece);
      const age = now - piece.at;
      if (age < restsFor(piece)) fall(piece, dt);
      else {
        const pull = Math.min(1, dt * 11);
        piece.x += (collector.x - piece.x) * pull;
        piece.y += (chestOf(collector) - piece.y) * pull;
        if (Math.abs(piece.x - collector.x) < 8) return false;
      }
      return age < 4;
    });
  }

  function drawLoot(): void {
    loot.sweep((piece) => {
      const age = now - piece.at;
      if (piece.drop) drawDrop(piece, piece.drop, age > 0.3 && age < restsFor(piece));
      else drawCoin(piece);
      return true;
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
    const { file, row } = itemArt(drop.kind);
    painter.item(file, row, drop.tier, x, y);
  }

  // ---------- textos sobre a cena ----------
  function drawSkillName(hero: HeroActor): void {
    const call = hero.calls.find(({ at }) => at <= now);
    if (!call || now - call.at >= NAME_SECONDS.most) return;
    const { name } = ABILITIES[call.ability], [, color] = colorsOf(call.ability);
    const width = painter.textWidth(name, 24) + 18;
    const x = Math.max(4, Math.min(canvas.width - width - 4, onScreen(hero.x) * SCALE - width / 2));
    const y = NAMES_Y - hero.rank * 31;
    painter.box(x, y, width, 28, color);
    painter.text(name, x + width / 2, y + 21, 24, color, "center", 3);
  }

  /** Tamanho do número: o comum dá um pulinho, o crítico balança como mola. */
  const popOf = (age: number, big: boolean): number => (calm ? 1 : big ? 0.35 + 0.65 * easeOutElastic(clamp01(age / 0.6)) + 0.25 * (1 - easeOutCubic(clamp01(age / 0.25))) : 0.45 + 0.55 * easeOutBack(clamp01(age / 0.2)));

  function drawTexts(): void {
    const { high } = painter;
    texts.sweep((t) => {
      const age = now - t.at, p = age / t.lasts;
      if (p >= 1) return false;
      const pop = popOf(age, t.big);
      high.save();
      high.globalAlpha = 1 - easeInOutSine(clamp01((p - 0.6) / 0.4));
      high.translate(onScreen(t.x) * SCALE, (t.y - (calm ? 0 : easeOutCubic(p) * (t.big ? 26 : 20))) * SCALE);
      high.scale(pop, pop);
      if (t.big) high.rotate(-0.06);
      painter.text(t.text, 0, 0, t.size, t.color, "center", t.big ? 9 : 7);
      high.restore();
      return true;
    });
    loot.sweep((piece) => {
      const age = now - piece.at;
      if (piece.drop && age > 0.35 && age < 1.7) painter.text(TIERS[piece.drop.tier].name, onScreen(piece.x) * SCALE, Math.round(piece.y) * SCALE + 24, 24, TIERS[piece.drop.tier].color);
      return true;
    });
  }

  /** Um quadrado por onda e um losango para o capitão. */
  function drawStages(stage: number, waves: number, x: number, y: number): void {
    const { high } = painter;
    for (let i = 0; i <= waves; i++) {
      const size = i === waves ? 13 : 10;
      high.save();
      high.translate(x + i * 20, y);
      if (i === waves) high.rotate(Math.PI / 4);
      high.fillStyle = "#120d18";
      high.fillRect(-size / 2 - 2, -size / 2 - 2, size + 4, size + 4);
      high.fillStyle = i < stage ? "#b98a4a" : i === stage ? "#ffe27a" : i === waves ? "#8a2f24" : "#4a3f58";
      high.fillRect(-size / 2, -size / 2, size, size);
      high.restore();
    }
  }

  function drawBossBar({ name }: NonNullable<Hud["boss"]>): void {
    const { high } = painter;
    const width = Math.min(520, canvas.width - 120), x = (canvas.width - width) / 2, y = bossBarY;
    painter.box(x - 4, y - 4, width + 8, 24, "#ff8a7a");
    high.fillStyle = "#ffe9b0";
    high.fillRect(x, y, width * clamp01(bossGauge.trail), 16);
    high.fillStyle = "#c23c29";
    high.fillRect(x, y, width * clamp01(bossGauge.shown), 16);
    painter.text(name, canvas.width / 2, y - 12, 30, "#ffd0a0");
  }

  /** Refaz as contas do canto só de tempos em tempos: os números param de tremer e o quadro fica leve. */
  function countStats(weakened: boolean, duel: boolean): void {
    if (now - stats.at < STATS_EVERY) return;
    damageLog = damageLog.filter((d) => now - d.at < 5);
    killLog = killLog.filter((at) => now - at < 30);
    const perSecond = damageLog.reduce((sum, d) => sum + d.amount, 0) / Math.min(5, Math.max(1, now));
    const perMinute = (killLog.length * 60) / Math.min(30, Math.max(5, now));
    stats = { at: now, texts: fightStats(perSecond, duel ? null : perMinute, weakened) };
  }

  function drawStats({ place: where, stage, waves, boss, weakened, hunt }: Hud): void {
    if (frames === null) {
      painter.box(12, 12, Math.max(painter.textWidth(where, 28), 118) + 28, 58, "#b98a4a");
      painter.text(where, 26, 38, 28, "#ffe9c0", "left", 3);
      if (stage <= waves) drawStages(stage, waves, 33, 56); // o boss não tem ondas
    }
    if (boss && boss.mob.hp > 0) drawBossBar(boss); // caiu, a barra some junto
    countStats(weakened, hunt.challenge);
    const widths = stats.texts.map((text) => painter.textWidth(text, 24)), y = VIEW_HEIGHT * SCALE - 46;
    painter.box(12, y, widths.reduce((sum, width) => sum + width + 18, 10), 34, "#3a2f48");
    let x = 26;
    stats.texts.forEach((text, i) => {
      painter.text(text, x, y + 25, 24, ["#ffc23d", "#cfd8e8", "#ff7a6a"][i], "left", 3);
      x += widths[i] + 18;
    });
  }

  /** Nome do ataque em área, perto dos monstros, enquanto ele é preparado. */
  function drawWarning(): void {
    if (!warning || now - warning.at > 0.9) return;
    const mob = [...actors.values()].find(({ diedAt }) => diedAt === null);
    if (!mob) return;
    const text = `${warning.name}!`;
    const width = painter.textWidth(text, 26) + 20;
    const x = Math.max(4, Math.min(canvas.width - width - 4, onScreen(mob.x) * SCALE - width / 2));
    const y = mob.ref.boss ? bossBarY + 30 : NAMES_Y - 3 * 31 - 6; // acima dos nomes das habilidades; o do chefe fica logo abaixo da barra de vida dele
    painter.box(x, y, width, 32, warning.color);
    painter.text(text, x + width / 2, y + 24, 26, warning.color, "center", 3);
  }

  function drawFade(): void {
    const p = (now - fadeAt) / 0.7;
    if (p >= 1) return;
    painter.high.globalAlpha = 1 - easeInOutSine(p);
    painter.high.fillStyle = "#0a0710";
    painter.high.fillRect(0, 0, canvas.width, canvas.height);
    painter.high.globalAlpha = 1;
  }

  function drawTitle(): void {
    if (!title) return;
    const p = (now - title.at) / 1.5;
    if (p >= 1) return;
    const { high } = painter;
    const enter = clamp01(p * 6), alpha = easeInOutSine(Math.min(enter, clamp01((1 - p) * 4))), y = Math.max(176, bossBarY + 76);
    const size = calm ? 1 : 0.7 + 0.3 * easeOutBack(enter);
    high.globalAlpha = alpha * 0.75;
    painter.ribbon(y - 38, 56);
    high.globalAlpha = alpha;
    high.save();
    high.translate(canvas.width / 2, y + 5);
    high.scale(size, size);
    painter.text(title.text, 0, 0, painter.width < NARROW ? 38 : 46, title.color);
    high.restore();
    high.globalAlpha = 1;
  }

  return {
    setFrames(bottom) {
      if (bottom === frames) return;
      frames = bottom;
      placeBossBar();
    },
    prepare(mobs) {
      for (const { sprite, boss } of mobs) painter.prepare(sceneFileOf(sprite, boss));
    },
    wave(nextHunt, mobs, fresh, march, late) {
      if (fresh || nextHunt !== hunt) {
        fadeAt = now;
        hunt = nextHunt;
        loot.clear();
        texts.clear();
        magic.clear();
      }
      warning = null;
      for (const hero of Object.values(heroes)) {
        hero.chantUntil = now;
        hero.auras = {};
        hero.stunUntil = hero.muteUntil = hero.thrownAt = -9;
        hero.arriveAt = late[hero.cls] ? now + march + late[hero.cls]! : now;
      }
      goal = Math.max(goal, vanguard) + WAVE_DISTANCE;
      for (const [ref, mob] of actors) if (mob.diedAt === null) actors.delete(ref);
      // Os monstros surgem logo depois da borda da tela e chegam junto com o grupo.
      const spawn = goal + Math.min(SPAWN_DISTANCE, Math.max(90, painter.width * (1 - FRONT_AT) - WAVE_DISTANCE + 50));
      const walking = Math.max(0.5, march - SETTLE_SECONDS);
      pace = { hero: WAVE_DISTANCE / walking, mob: (spawn - goal - 50) / walking };
      const lefts = queueOf(mobs);
      mobs.forEach((ref, i) => {
        painter.prepare(sceneFileOf(ref.sprite, ref.boss));
        if (ref.boss) Object.assign(bossGauge, newGauge());
        enter(ref, spawn + i * 66, i, isRanged(ref.role) ? goal + lefts[i] + halfOf(ref) : null);
      });
    },
    cast(cls, ability, lasts) {
      const hero = heroes[cls];
      callOut(hero, ability);
      hero.chantAt = now;
      hero.chantUntil = now + lasts;
    },
    attack(cls, skill, ref, delay) {
      const hero = heroes[cls], mob = actors.get(ref);
      beginBlow(hero, mob, delay, false);
      if (cls === "warrior") return magic.swing(spotOf(hero), false, hero.reach * 0.72);
      if (!mob) return;
      const from = muzzleOf(hero), wait = hero.reach;
      magic.flare({ x: from.x, y: from.y + 34 }, paletteOf(skill)[1], 34, 0.2, wait);
      magic.shoot(from, mob, skill, isArcher(cls), cls === "arbalist" ? 1.25 : 1, Math.max(0.05, delay - wait), wait);
    },
    unleash(cls, ability, ref, delay) {
      const hero = heroes[cls], mob = actors.get(ref), colors = colorsOf(ability);
      beginBlow(hero, mob, delay, now < hero.chantUntil + 0.2);
      if (!ABILITIES[ability].cast) callOut(hero, ability); // sem lançamento, o nome aparece agora
      if (cls === "warrior") return magic.swing(spotOf(hero), true, hero.reach * 0.72);
      if (!mob) return;
      const from = muzzleOf(hero), wait = hero.reach, flight = Math.max(0.05, delay - wait);
      magic.flare({ x: from.x, y: from.y + 34 }, colors[1], 60, 0.2, wait);
      if (!magic.approach(ability, hero, mob, flight, wait)) magic.shoot(from, mob, lookOf(ability), isArcher(cls), cls === "arbalist" ? 2 : 1.6, flight, wait, colors);
    },
    hit(ref, skill, amount, { crit, ability, edge }) {
      const mob = actors.get(ref), palette = ability ? colorsOf(ability) : paletteOf(skill);
      if (!mob) return;
      const heavy = crit || ability !== null, size = effectSize(ref);
      struck = mob;
      mob.hitAt = now;
      mob.hitColor = palette[1];
      mob.kick = ref.boss ? 3 : heavy ? 14 : 7;
      damageLog.push({ at: now, amount });
      if (ability) magic.special(ability, mob, size);
      else magic.touch(skill, mob, size);
      magic.burst(mob.x, chestOf(mob), palette, heavy ? 26 : 9, heavy ? 170 : 100, 30);
      if (heavy) tremble(ability ? (HEAVIEST.includes(ability) ? SHAKE.max : SHAKE.strong) : SHAKE.crit);
      const color = crit ? "#ffc23d" : edge > 1 ? "#ffe27a" : edge < 1 ? "#a9b2c0" : "#fff";
      floatText(mob, edge === 0 ? "Imune" : short(amount) + (crit ? "!" : ""), color, (edge > 1 ? 32 : edge < 1 ? 24 : 28) + (heavy ? 14 : 0), heavy);
    },
    splash(ref, ability, amount) {
      const mob = actors.get(ref), palette = colorsOf(ability);
      if (!mob) return;
      damageLog.push({ at: now, amount });
      mob.hitAt = now;
      mob.hitColor = palette[1];
      mob.kick = 7;
      if (ability === "chain" && struck) magic.arc(struck, mob);
      struck = mob;
      magic.splash(ability, mob, effectSize(ref));
      floatText(mob, short(amount), palette[1], 22);
    },
    burn(ref, ability, amount) {
      const mob = actors.get(ref), palette = colorsOf(ability);
      if (!mob) return;
      damageLog.push({ at: now, amount });
      magic.embers(mob.x, mob.y - tallOf(ref) * 0.3, palette, 7, halfOf(ref) * 0.7);
      magic.flare(mob, palette[1], 34 * effectSize(ref), 0.35);
      floatText(mob, short(amount), palette[1], 20);
    },
    curse(ref, ability, effect, lasts) {
      const mob = actors.get(ref);
      if (mob && mob.diedAt === null) mob.curses[effect] = { until: now + lasts, ability };
    },
    aura(from, ability, effect, targets, lasts) {
      const caster = heroes[from], palette = colorsOf(ability);
      callOut(caster, ability);
      if (ABILITIES[ability].cast) beginBlow(caster, undefined, 0.2, true);
      else {
        caster.chantAt = now;
        caster.chantUntil = now + AURA_POSE;
      }
      for (const hero of targets.map((cls) => heroes[cls])) {
        hero.auras[effect] = { until: now + lasts, ability };
        const spot = spotOf(hero);
        magic.ring(spot, palette[1], 52);
        magic.flare(spot, palette[1], 64, 0.5);
        magic.embers(spot.x, spot.y, palette, 14, 18);
      }
    },
    pay(cls, amount) {
      const hero = heroes[cls];
      magic.burst(hero.x, hero.y - 36, colorsOf("bloodPact"), 18, 110, 40);
      floatText(hero, `-${short(amount)}`, colorsOf("bloodPact")[1], 24);
    },
    revive(from, target) {
      const healer = heroes[from], hero = heroes[target], spot = spotOf(hero);
      const colors = colorsOf("resurrection");
      callOut(healer, "resurrection");
      beginBlow(healer, undefined, 0.2, true);
      hero.fellAt = -9;
      magic.pillar(spot, colors, 74, 1.1);
      magic.show("golpe-luz", spot, { lasts: 1 });
      magic.embers(spot.x, spot.y, colors, 34, 26);
      floatText(hero, "De pé!", colors[1], 34, true);
    },
    warn(name, element, mobs) {
      const [, main] = TINTS[element];
      warning = { name, color: main, at: now };
      for (const hero of Object.values(heroes)) if (hero.visible && !hero.fallen) magic.dangerMark(spotOf(hero), main);
      for (const mob of mobs.flatMap((ref) => actors.get(ref) ?? [])) {
        mob.chantAt = now;
        mob.chantUntil = now + 1.2;
        magic.flare(mob, main, 70 * effectSize(mob.ref), 0.9);
      }
    },
    mobGesture(refs, target, delay) {
      const hero = heroes[target];
      for (const mob of refs.flatMap((ref) => actors.get(ref) ?? [])) {
        mob.attackAt = now;
        mob.reach = Math.max(0.12, delay);
        mob.raised = now < mob.chantUntil;
        mob.chantUntil = now;
        mob.dash = 0;
        if (mob.ref.role === "caster") { // conjura de longe, sem avançar
          if (!mob.raised) launch(mob, hero, mob.reach);
          continue;
        }
        mob.dash = biteLeap(mob.x - halfOf(mob.ref) - hero.x);
        if (!mob.raised) magic.slash(mob, halfOf(mob.ref) + mob.dash, effectSize(mob.ref), mob.reach * 0.7);
      }
    },
    mobShoot(ref, target, delay) {
      const mob = actors.get(ref);
      if (!mob || mob.diedAt !== null) return;
      mob.attackAt = now;
      mob.reach = delay * 0.55;
      mob.raised = false;
      mob.dash = 0;
      launch(mob, heroes[target], delay);
    },
    mobAttack(refs, hits, sweep) {
      const attackers = refs.flatMap((ref) => actors.get(ref) ?? []);
      const color = sweep ? TINTS[sweep][1] : "#ff6a4a";
      if (sweep && attackers.length) magic.flare(attackers[0], color, 120, 0.4);
      hits.forEach(({ cls, amount }, i) => {
        const hero = heroes[cls], spot = spotOf(hero);
        const lands = sweep ? i * 0.07 : 0;
        hero.hurtAt = now + lands;
        hero.kick = sweep ? -9 : -6;
        if (sweep) magic.engulf(sweep, spot, lands);
        else magic.show("impacto", spot, { scale: 0.6, lasts: 0.22, turn: between(-1, 1) });
        magic.burst(spot.x + 8, spot.y - 36, [color, "#ffd0a0", "#fff"], sweep ? 14 : 6, 80);
        if (amount) floatText(hero, `-${short(amount)}`, sweep ? color : "#ff8a7a", sweep ? 30 : 26);
        else floatText(hero, "Imune", GOLD[1], 28);
      });
      if (sweep) tremble(SHAKE.sweep);
    },
    fall(cls) {
      const hero = heroes[cls];
      hero.chantUntil = now;
      hero.fellAt = now;
      magic.burst(hero.x, hero.y - 30, ["#cfd8e8", "#8a93a8"], 24, 80, 50);
      floatText(hero, "Caiu", "#ff8a7a", 40, true);
    },
    bossSkill(skill, ref, caught, called) {
      const boss = actors.get(ref), colors = SKILL_COLORS[skill];
      if (!boss) return;
      magic.flare(boss, colors[1], 150, 0.5);
      magic.ring(boss, colors[1], 170);
      tremble(SHAKE.max);
      for (const { cls, lasts } of caught) {
        const hero = heroes[cls], spot = spotOf(hero);
        hero.chantUntil = Math.min(hero.chantUntil, now);
        magic.ring(spot, colors[1], 48);
        magic.burst(spot.x, spot.y - 34, colors, 14, 110, 40);
        if (skill === "stun") hero.stunUntil = now + lasts;
        else if (skill === "silence") hero.muteUntil = now + lasts;
        else {
          hero.thrownAt = now;
          hero.arriveAt = now + lasts;
        }
        if (skill !== "push") floatText(hero, skill === "stun" ? "Atordoado" : "Silenciado", colors[1], 28, true);
      }
      called.forEach((one, i) => {
        const x = Math.max(vanguard + 60, boss.x - halfOf(ref)) + i * 44;
        const spot = enter(one, x, i + 1, null);
        magic.pillar(spot, colors, 46, 0.6, i * 0.08);
        magic.embers(spot.x, spot.y, colors, 14, 20);
      });
    },
    heal(from, target, amount, ability) {
      const healer = heroes[from], hero = heroes[target], spot = spotOf(hero);
      if (from === "archer") return stealLife(healer, hero, amount);
      const drains = from === "warlock";
      // O Toque de Luz sai no meio de qualquer coisa: não interrompe a magia que ela lança.
      const instant = ability !== undefined && ABILITIES[ability].instant === true;
      if (!drains) {
        // A cura de uma passiva não interrompe quem está lançando.
        if (instant && now >= healer.chantUntil) callOut(healer, ability);
        if ((ability && !instant) || now >= healer.chantUntil) beginBlow(healer, undefined, 0.2, ability !== undefined && !instant);
        magic.show("cura", spot, { lasts: 0.9, scale: ability ? 1.2 : 1 });
        magic.flare(spot, HEALING[1], ability ? 90 : 60, 0.6);
        magic.embers(spot.x, spot.y, HEALING, ability ? 24 : 12, 18);
      }
      floatText(hero, `+${short(amount)}`, HEALING[1], drains && !ability ? 22 : 28);
      if (healer !== hero) magic.stream(spotOf(healer), spot, drains ? TINTS.trevas : HEALING);
    },
    kill(ref, drop) {
      const mob = actors.get(ref);
      if (!mob) return;
      const palette = mobPalette(ref);
      mob.diedAt = now;
      killLog.push(now);
      magic.burst(mob.x, chestOf(mob), palette, 26, 130, 50);
      magic.show("golpe-fisico", mob, { scale: 0.7 * effectSize(ref), lasts: 0.5, wait: 0.3 });
      if (ref.boss) tremble(SHAKE.max);
      for (let i = 0; i < (ref.golden ? 16 : 4); i++) {
        addLoot(mob, between(-60, 60), between(-170, -80), mob.y + between(-6, 6), null);
      }
      if (drop) addLoot(mob, between(-24, 24), -190, mob.y + 4, drop);
    },
    levelUp(cls, level) {
      const spot = spotOf(heroes[cls]);
      magic.show("golpe-luz", spot, { lasts: 1 });
      magic.embers(spot.x, spot.y, GOLD, 30, 22);
      floatText(heroes[cls], `Nível ${level}`, GOLD[1], 34, true);
    },
    banner(text, color) {
      title = { text, color, at: now };
    },
    step(time, dt, hud) {
      now = time;
      magic.tick(now);
      remember(eye);
      for (const hero of Object.values(heroes)) remember(hero);
      for (const mob of actors.values()) remember(mob);
      moveHeroes(hud.team, hud.lives, dt);
      moveMobs(dt);
      moveCamera(line[0], dt);
      moveLoot(line[0], dt);
      magic.step();
      if (calm) return;
      for (const hero of line) if (now < hero.chantUntil && !hero.fallen && Math.random() < 0.35) magic.embers(hero.x, hero.y, colorsOf(hero.casting), 1, 30);
    },
    draw(time, dt, hud, part) {
      if (!line.length) return;
      if (outgrown) resize();
      now = time;
      magic.tick(now);
      figures.length = 0;
      figures.push(...line, ...actors.values());
      figures.sort((a, b) => a.y - b.y);
      const bodies = (each: (body: Body) => void): void => {
        each(eye);
        figures.forEach(each);
        loot.sweep((piece) => (each(piece), true));
      };
      bodies((body) => blend(body, part));
      drawBackground();
      drawAir();
      magic.drawShade();
      for (const actor of figures) "ref" in actor ? drawMob(actor as MobActor) : drawHero(actor as HeroActor);
      drawLoot();
      magic.draw();
      drawBars();
      shake *= Math.exp(-dt * 9);
      painter.present(shake * Math.sin(now * 97), shake * 0.7 * Math.cos(now * 83));
      for (const hero of line) drawSkillName(hero);
      drawWarning();
      drawTexts();
      drawStats(hud);
      drawFade();
      drawTitle();
      bodies(settle);
    },
  };

  function drawBars(): void {
    for (const hero of line) {
      if (hero.fallen) continue;
      const x = onScreen(heroX(hero)), y = hero.y - HERO_TOP - 16;
      painter.lifeBar(x, y, hero.gauge.shown, "#57d878", 46, hero.gauge.trail);
      if (now < hero.chantUntil) painter.lifeBar(x, y + 7, easeInOutSine(clamp01((now - hero.chantAt) / (hero.chantUntil - hero.chantAt))), colorsOf(hero.casting)[1]);
    }
    for (const mob of actors.values()) if (mob.diedAt === null && !mob.ref.boss) painter.lifeBar(onScreen(mob.x), mob.y - tallOf(mob.ref) - 14, mob.gauge.shown, "#ff4a3a", 58, mob.gauge.trail);
  }
}

function newHero(cls: ClassId): HeroActor {
  return { ...newBody(-60, LANES[0]), gauge: newGauge(), cls, speed: 0, moving: false, visible: false, rank: 0, attackAt: -9, reach: 0.3, dash: 0, dashFrom: 0, raised: false, arriveAt: 0, hurtAt: -9, calls: [], casting: "whirl", auras: {}, chantAt: -9, chantUntil: -9, fallen: false, fellAt: -9, stunUntil: -9, muteUntil: -9, thrownAt: -9 };
}
