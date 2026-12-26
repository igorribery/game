// Encena a caça. Usa as mesmas fórmulas do servidor para o ritmo, mas não decide nada:
// ouro, itens, níveis e andar vêm sempre da GameView.
import { damage, front, healing, life, mob, PACK_SIZE, REST_SECONDS, wave } from "../../../shared/balance.js";
import { FRONT_ORDER, huntById, type ClassId, type HuntId, type Kind, type Tier } from "../../../shared/catalog.js";
import { fighters, type Report } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";

const MAX_TICK = 0.05;
const MARCH_SECONDS = 1.9;
const MOB_ATTACK_EVERY = 2;
const HEAL_EVERY = 2.5;
const CRIT_CHANCE = 0.15;
const LUCK_SPREAD = 0.05;
/** Tempo entre o gesto e o acerto: o guerreiro bate de perto, os outros atiram. */
const REACH = { melee: 0.16, ranged: 0.42 };
/** Depois de uma ausência longa, só os itens mais raros aparecem na luta. O baú mostra todos. */
const MAX_DROPS_SHOWN = 6;

export interface SceneMob {
  sprite: string;
  golden: boolean;
  hp: number;
  max: number;
}

export interface Drop {
  kind: Kind;
  tier: Tier;
}

export interface Hud {
  team: readonly ClassId[];
  front: ClassId;
  /** Vida do herói da frente, de 0 a 1. */
  life: number;
  place: string;
}

export interface BattleScene {
  wave(hunt: HuntId, mobs: SceneMob[], fresh: boolean): void;
  attack(cls: ClassId, mob: SceneMob, crit: boolean, delay: number): void;
  hit(mob: SceneMob, cls: ClassId, amount: number, crit: boolean): void;
  mobAttack(mob: SceneMob, target: ClassId, amount: number): void;
  heal(from: ClassId, target: ClassId, amount: number): void;
  kill(mob: SceneMob, drop: Drop | null): void;
  levelUp(cls: ClassId, level: number): void;
  banner(text: string, color: string): void;
  draw(now: number, dt: number, hud: Hud): void;
}

interface Cue {
  at: number;
  play(): void;
}

export interface Battle {
  setView(view: GameView, report: Report | null): void;
  tick(dtSeconds: number): void;
  /** Saiu da conta: esquece a luta, mas o relógio segue, porque a cena guarda horários dele. */
  reset(): void;
}

export function createBattle(scene: BattleScene, random: () => number): Battle {
  let view: GameView | null = null;
  let now = 0;
  let startedAt = 0;
  let endsAt = 0;
  let cues: Cue[] = [];
  let lifeAt: (fightTime: number) => number = () => 1;
  let place = "";
  let drops: Drop[] = [];
  let golden = 0;

  function startWave(fresh: boolean): void {
    const { hunt, team } = view!;
    const squad = fighters(view!);
    const enemy = mob(hunt.floor);
    const luck = 1 + (random() * 2 - 1) * LUCK_SPREAD;
    const { win, seconds } = wave(squad, hunt.floor, luck);
    const fight = seconds - REST_SECONDS;
    const secondsPerMob = enemy.hp / (squad.reduce((sum, f) => sum + damage(f), 0) * luck);
    const mobs = Array.from({ length: PACK_SIZE }, () => newMob(huntById(hunt.id).monster, enemy.hp));
    const tank = front(squad);
    const maxLife = life(tank);
    const heal = healing(squad);

    startedAt = now;
    endsAt = now + seconds;
    place = `${huntById(hunt.id).name} · Andar ${hunt.floor}`;
    lifeAt = (time) => frontLife(time, fight, secondsPerMob, enemy.atk, heal, maxLife) / maxLife;
    cues = [
      ...mobs.flatMap((target, i) => heroBlows(target, i * secondsPerMob, secondsPerMob, team)),
      ...mobs.flatMap((attacker, i) => mobBlows(attacker, i, Math.min(fight, (i + 1) * secondsPerMob), enemy.atk, tank.cls)),
      ...(team.includes("druid") && heal > 0 ? heals(fight, heal, tank.cls) : []),
      { at: fight, play: () => (win ? undefined : scene.banner("Recuo", "#ff8a7a")) },
    ]
      .filter((cue) => cue.at <= fight + 1e-9)
      .sort((a, b) => a.at - b.at);
    scene.wave(hunt.id, mobs, fresh);
    scene.banner(place, "#fff");
  }

  function newMob(monster: string, hp: number): SceneMob {
    const isGolden = golden > 0;
    if (isGolden) golden--;
    const roll = random();
    const look = isGolden ? "-dourado" : roll < 0.12 ? "-sombra" : roll < 0.27 ? "-gelo" : "";
    return { sprite: monster + look, golden: isGolden, hp, max: hp };
  }

  /** Reparte a vida do monstro em golpes, com o último exatamente na hora em que ele cai. */
  function heroBlows(target: SceneMob, from: number, lasts: number, team: readonly ClassId[]): Cue[] {
    const count = Math.max(1, Math.round(lasts * team.length));
    return Array.from({ length: count }, (_, n) => n + 1).flatMap((n) => {
      const cls = team[n % team.length];
      const crit = random() < CRIT_CHANCE;
      const amount = (target.max / count) * (0.85 + random() * 0.3) * (crit ? 1.5 : 1);
      const lands = from + (lasts * n) / count;
      const delay = Math.min(lands, cls === "warrior" ? REACH.melee : REACH.ranged);
      const land = () => {
        target.hp = target.max * (1 - n / count);
        scene.hit(target, cls, amount, crit);
        if (n === count) scene.kill(target, drops.shift() ?? null);
      };
      return [{ at: lands - delay, play: () => scene.attack(cls, target, crit, delay) }, { at: lands, play: land }];
    });
  }

  function mobBlows(attacker: SceneMob, index: number, until: number, attack: number, target: ClassId): Cue[] {
    const cues: Cue[] = [];
    for (let at = 0.6 + index * 0.5; at < until; at += MOB_ATTACK_EVERY) {
      const amount = attack * MOB_ATTACK_EVERY * (0.85 + random() * 0.3);
      cues.push({ at, play: () => scene.mobAttack(attacker, target, amount) });
    }
    return cues;
  }

  function heals(fight: number, perSecond: number, target: ClassId): Cue[] {
    const cues: Cue[] = [];
    for (let at = HEAL_EVERY; at < fight; at += HEAL_EVERY) {
      cues.push({ at, play: () => scene.heal("druid", target, perSecond * HEAL_EVERY) });
    }
    return cues;
  }

  function collect(report: Report): void {
    golden += report.golden;
    for (const [kind, tiers] of report.items.entries()) {
      for (const [tier, count] of tiers.entries()) {
        for (let i = 0; i < Math.min(count, MAX_DROPS_SHOWN); i++) drops.push({ kind: kind as Kind, tier: tier as Tier });
      }
    }
    drops = drops.sort((a, b) => b.tier - a.tier).slice(0, MAX_DROPS_SHOWN);
    golden = Math.min(golden, PACK_SIZE);
  }

  return {
    setView(next, report) {
      const last = view;
      view = next;
      if (report) collect(report);
      const moved = !last || last.hunt.id !== next.hunt.id || last.team.join() !== next.team.join();
      if (moved) startWave(true);
      for (const hero of last ? next.heroes : []) {
        const before = last!.heroes.find((h) => h.cls === hero.cls);
        if (before && hero.level > before.level && next.team.includes(hero.cls)) scene.levelUp(hero.cls, hero.level);
      }
    },
    reset() {
      view = null;
      cues = [];
      drops = [];
      golden = 0;
    },
    tick(dtSeconds) {
      if (!view) return;
      const dt = Math.min(MAX_TICK, dtSeconds);
      now += dt;
      const time = now - startedAt - MARCH_SECONDS;
      while (cues.length && cues[0].at <= time) cues.shift()!.play();
      scene.draw(now, dt, { team: view.team, front: FRONT_ORDER.find((cls) => view!.team.includes(cls))!, life: lifeAt(time), place });
      if (now >= endsAt) startWave(lifeAt(time) <= 0);
    },
  };
}

/** Vida do herói da frente em cada instante, igual à conta de wave(). */
function frontLife(time: number, fight: number, secondsPerMob: number, attack: number, heal: number, maxLife: number): number {
  let hp = maxLife;
  let left = Math.max(0, Math.min(time, fight));
  for (let alive = PACK_SIZE; alive > 0 && left > 0; alive--) {
    const span = Math.min(left, secondsPerMob);
    hp = Math.min(maxLife, hp - (attack * alive - heal) * span);
    left -= span;
  }
  return hp < maxLife * 1e-6 ? 0 : hp;
}
