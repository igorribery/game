// A luta golpe a golpe. O servidor usa o resultado, e a tela encena os mesmos acontecimentos.
import { isChief, isRanged, wavesOf } from "./waves.js";
import { TRIGGER_LIFE, type AbilityDef, type AbilityId } from "./abilities.js";
import { furyAt, MAX_SUMMONS, secondsOf, SKILL_EVERY, SKILL_FIRST, type BossKit, type BossSkillId } from "./boss-skills.js";
import { calmAt, foesAt, forceOf, summonedAt, HEAL_CAPS, NEUTRAL, type Fighter, type Force, type Power, type Striker } from "./balance.js";
import type { Foe } from "./catalog.js";

/** Segundos entre os ataques dos monstros, e o momento do primeiro. */
export const MOB_EVERY = 2;
/** O boss bate menos vezes e mais forte: o mesmo dano por segundo, em golpes que se sentem. */
export const BOSS_EVERY = 3;
const MOB_FIRST = 1;
/** Um em cada tantos ataques pega também quem está atrás. */
export const AREA_EVERY = 3;
/** Os atiradores atiram entre um golpe e outro dos que batem de perto. */
const SHOT_FIRST = 2;
/** Parte do ataque que o tiro leva a quem está atrás. Sem ninguém atrás, a frente leva o tiro em cheio. */
const SHOT = { back: 0.65, alone: 1.2 };
/** Quanto a mais pesa a área de uma onda com conjurador, porque as outras ondas não têm área. */
const CASTER_AREA = 1.9;
/** O ataque em área pesa como todos os golpes desde o último. */
const EMPTY_WEIGHT = 0.5;
const HEAL_EVERY = 2;
/** Segundos do Guerreiro até o primeiro que ataca de longe na onda, e até cada um seguinte. */
const APPROACH = { first: 1, next: 0.3 };
/** Sobra de arredondamento: menos que isto de vida perdida não é ferimento. */
const SCRATCH = 1e-9;
/** Os heróis não começam todos no mesmo instante. */
const OPENING_GAP = 0.15;
const FLOOR_LIMIT = 5000;
/** Andares seguidos de cada elemento na medida sem fim de `maxFloorOf`. */
const CYCLE_FLOORS = 5;
/** Andares da ala conferidos um a um antes do primeiro perdido. */
const NEAR_FLOORS = 3;

/** Parte da caminhada que serve para lançar de longe. */
const FAR_WALK = 0.6;
const BURN_EVERY = 1;
/** O chefe fica atordoado pela metade do tempo. */
const BOSS_STUN = 0.5;
/** As proteções das auras e da passiva somadas não passam daqui. */
const GUARD_LIMIT = 0.7;

/** Como um herói chega à luta: vida de 0 a 1 e segundos que faltam para cada habilidade, também as que ele deixou de levar.
 * Negativo: já a lança de longe. Sem tempo anotado, ela acabou de entrar e começa com a recarga cheia. */
export interface Vital {
  life: number;
  ready: Partial<Record<AbilityId, number>>;
}

/** Efeito que dura: nos monstros ou nos heróis. */
export type MobEffect = "stun" | "slow" | "mark";
export type HeroEffect = "guard" | "power" | "haste" | "immune";
interface Wound { mob: number; amount: number; hp: number }

export type CombatEvent = { at: number } & (
  | { type: "cast"; hero: number; ability: AbilityId; lasts: number }
  | { type: "hit"; hero: number; mob: number; amount: number; crit: boolean; hp: number }
  | { type: "spell"; hero: number; ability: AbilityId; mob: number; crit: boolean; hits: Wound[] }
  | { type: "burn"; hero: number; ability: AbilityId; hits: Wound[] }
  | { type: "curse"; hero: number; ability: AbilityId; effect: MobEffect; mobs: { mob: number; lasts: number }[] }
  | { type: "aura"; hero: number; ability: AbilityId; effect: HeroEffect; heroes: number[]; lasts: number }
  | { type: "pay"; hero: number; amount: number; life: number }
  | { type: "revive"; hero: number; target: number; life: number }
  | { type: "kill"; mob: number }
  | { type: "mobs"; mobs: number[]; area: boolean; hits: { hero: number; amount: number; life: number }[] }
  | { type: "shots"; shots: { mob: number; hero: number; amount: number; life: number }[] }
  | { type: "heal"; hero: number; target: number; amount: number; life: number; ability?: AbilityId }
  | { type: "fall"; hero: number }
  /** O boss usa uma habilidade: por quantos segundos pega cada herói, e quem ele chamou. */
  | { type: "boss"; skill: BossSkillId; heroes: { hero: number; lasts: number }[]; called: { mob: number; hp: number }[] }
  /** O herói é mais lento que o da frente: entra na luta `seconds` depois. */
  | { type: "late"; hero: number; seconds: number }
  /** O Guerreiro anda até quem ataca de longe antes de bater. */
  | { type: "approach"; hero: number; mob: number; seconds: number }
  /** Faltam `seconds` para esta habilidade. Sai no começo da luta e a cada uso. */
  | { type: "recharge"; hero: number; ability: AbilityId; seconds: number }
);

export interface FightOptions {
  /** Sorte da luta, que multiplica o dano dos heróis. */
  luck?: number;
  /** Sorteio dos críticos. Sem ele, todo golpe vale a média. */
  roll?: () => number;
  /** Vida e recargas, na ordem dos heróis da força. Vazio: começo do andar. */
  vitals?: readonly Vital[];
  /** Interrompe a luta neste segundo: os heróis saem dela como estão ali, sem a caminhada. */
  until?: number;
  on?: (event: CombatEvent) => void;
}

export interface FightResult {
  win: boolean;
  /** Duração, com a caminhada. */
  seconds: number;
  /** A caminhada até a próxima luta: a do herói da frente. */
  rest: number;
  /** Como os heróis saem da luta. */
  vitals: Vital[];
  /** Vida que cada herói tirou dos monstros, na ordem da força. O que passa da morte não conta. */
  damage: number[];
}

/** Efeito com força e fim. Um novo do mesmo tipo troca o anterior. */
interface Effect { part: number; until: number }
const none = (): Effect => ({ part: 0, until: 0 });

interface Actor {
  id: number;
  is: Striker;
  hp: number;
  nextHit: number;
  ready: number[];
  /** Habilidade que está lançando, ou -1, e o fim do lançamento. */
  casting: number;
  castEnd: number;
  /** Quando chega na luta, e até quando está andando e não faz nada. */
  arriveAt: number;
  busyUntil: number;
  power: Effect;
  /** O monstro que ele marcou, e quanto a mais o fere. */
  mark: Effect & { mob: number };
  haste: Effect;
  guard: Effect;
  immuneUntil: number;
  /** Atordoado ou jogado longe, e sem poder usar habilidades. */
  heldUntil: number;
  silencedUntil: number;
}

/** Sem `vital` é o começo do andar: vida cheia e habilidades prontas. */
const newActor = (is: Striker, id: number, vital: Vital | undefined): Actor => ({
  id, is, hp: is.maxLife * (vital?.life ?? 1), nextHit: id * OPENING_GAP, ready: is.powers.map(({ id: ability, cooldown }) => (vital ? vital.ready[ability] ?? cooldown : 0)),
  casting: -1, castEnd: 0, arriveAt: 0, busyUntil: 0, power: none(), mark: { ...none(), mob: -1 }, haste: none(), guard: none(), immuneUntil: 0, heldUntil: 0, silencedUntil: 0,
});

/** Dano que segue depois do acerto, igual a cada segundo. */
interface Burn { hero: number; ability: AbilityId; next: number; left: number; amounts: number[] }

/** O grupo mira um monstro por vez. Os monstros batem na frente, os atiradores em quem está atrás, e conjuradores e chefes, de tempos em tempos, em todos. */
export function fight(force: Force, floor: number, stage = 0, { luck = 1, roll, vitals = [], until, on }: FightOptions = {}): FightResult {
  const foes = foesAt(floor, stage, force);
  const mobs = foes.map(({ hp }) => hp);
  const actors = force.strikers.map((striker, i) => newActor(striker, i, vitals[i]));
  const stunned = foes.map(() => 0);
  const slowed = foes.map(none);
  const teamGuard = none();
  const dealt = force.strikers.map(() => 0);
  let burns: Burn[] = [];
  let target = 0;
  let now = 0;
  let mobAt = MOB_FIRST;
  let shotAt = foes.some(({ role }) => role === "shooter") ? SHOT_FIRST : Infinity;
  const isBoss = foes[0].role === "boss";
  const every = isBoss ? BOSS_EVERY : MOB_EVERY;
  const kit = isBoss ? force.boss : undefined;
  let skillAt = kit?.skills.length ? SKILL_FIRST : Infinity;
  let used = 0;
  let calls = 0;
  let volleys = 0;
  let beats = 0;
  let healedAt = 0;
  /** O último alvo de longe até onde o Guerreiro já andou, e quantos foram. */
  let sought = -1;
  let walks = 0;

  const lead = (): Actor => actors.find(({ hp }) => hp > 0) ?? actors[0];
  /** De pé e já na luta. */
  const present = (): Actor[] => actors.filter(({ hp, arriveAt }) => hp > 0 && arriveAt <= now);

  /** Quem ataca de longe não vem: quando é o próximo alvo, o Guerreiro anda até ele. */
  function closeIn(): void {
    const tank = actors.find(({ is, hp }) => is.cls === "warrior" && hp > 0);
    if (!tank || target >= mobs.length || target === sought) return;
    const { role } = foes[target];
    if (role !== "shooter" && role !== "caster") return;
    sought = target;
    const seconds = (walks++ ? APPROACH.next : APPROACH.first) * tank.is.stride;
    tank.busyUntil = Math.max(now, tank.busyUntil) + seconds;
    tank.nextHit = Math.max(tank.nextHit, tank.busyUntil);
    on?.({ at: now, type: "approach", hero: tank.id, mob: target, seconds });
  }

  const active = ({ part, until }: Effect): number => (until > now ? part : 0);
  const start = (effect: Effect, part: number, seconds: number): void => {
    if (active(effect) > part) return; // o mais forte continua
    effect.part = part;
    effect.until = now + seconds;
  };

  const critOf = ({ crit, critPower }: Striker): number => (roll ? (roll() < crit ? critPower : 1) : 1 + crit * (critPower - 1)) * luck;
  const isCrit = ({ critPower }: Striker, power: number): boolean => roll !== undefined && power >= critPower * luck;
  /** O que a aura, a marca e a passiva do herói somam ao dano dele. */
  const boostOf = ({ power, mark, is: { passive } }: Actor, mob: number): number =>
    1 + active(power) + (mark.mob === mob ? active(mark) : 0) + (isChief(foes[mob].role) ? passive.bossDamage ?? 0 : 0);

  function wound(hero: number, mob: number, amount: number): number {
    const before = mobs[mob];
    const left = before - amount;
    mobs[mob] = left <= foes[mob].hp * 1e-9 ? 0 : left;
    dealt[hero] += before - mobs[mob];
    return mobs[mob];
  }

  /** Avisa quem acabou de cair e passa ao próximo vivo. */
  function buryDead(wounded: readonly { mob: number; hp: number }[]): void {
    for (const { mob, hp } of wounded) if (hp === 0) on?.({ at: now, type: "kill", mob });
    if (isBoss) aimAtBoss();
    else while (target < mobs.length && mobs[target] === 0) target++;
    closeIn();
  }

  /** Quem o boss chamou vem antes dele. Caindo o boss, eles caem junto e a luta acaba. */
  function aimAtBoss(): void {
    const next = mobs.findIndex((hp, mob) => mob > 0 && hp > 0);
    if (mobs[0] > 0) {
      target = Math.max(0, next);
      return;
    }
    for (const mob of aliveMobs()) {
      mobs[mob] = 0;
      on?.({ at: now, type: "kill", mob });
    }
    target = mobs.length;
  }

  function strike(actor: Actor): void {
    const { is } = actor;
    const power = critOf(is);
    const mob = target;
    const amount = is.hit * power * boostOf(actor, mob);
    actor.nextHit = now + is.every / (1 + active(actor.haste));
    const hp = wound(actor.id, mob, amount);
    on?.({ at: now, type: "hit", hero: actor.id, mob, amount, crit: isCrit(is, power), hp });
    if (hp === 0) buryDead([{ mob, hp }]);
  }

  // ---------- habilidades ----------
  function isWanted({ hp, is }: Actor, { useless, def: { trigger } }: Power): boolean {
    if (useless) return false;
    if (trigger === undefined) return true;
    if (trigger === "hurt") return hp < is.maxLife * TRIGGER_LIFE.hurt;
    if (trigger === "healthy") return hp > is.maxLife * TRIGGER_LIFE.healthy;
    if (trigger === "fallen") return actors.some((one) => one.hp <= 0);
    if (trigger === "scratched") return present().some((one) => one.hp < one.is.maxLife * (1 - SCRATCH));
    return actors.some((one) => one.hp > 0 && one.hp < one.is.maxLife * TRIGGER_LIFE.wounded);
  }

  /** Quando o herói age de novo: termina a magia, começa outra ou bate. */
  function nextAct(actor: Actor): number {
    if (actor.casting >= 0) return actor.castEnd;
    const free = Math.max(now, actor.busyUntil);
    let at = Math.max(free, actor.nextHit);
    for (let slot = 0; slot < actor.ready.length; slot++) {
      const ready = Math.max(free, actor.ready[slot], actor.silencedUntil);
      if (ready <= at && !actor.is.powers[slot].def.instant && isWanted(actor, actor.is.powers[slot])) at = ready;
    }
    return at;
  }

  function act(actor: Actor): void {
    if (actor.casting >= 0) return release(actor);
    const slot = actor.silencedUntil > now ? -1 : actor.ready.findIndex((ready, i) => ready <= now && !actor.is.powers[i].def.instant && isWanted(actor, actor.is.powers[i]));
    if (slot < 0) return strike(actor);
    startCast(actor, slot, now);
    if (actor.castEnd <= now) release(actor);
  }

  /** A cura na hora: vai no herói da frente e, com ele cheio, no mais ferido. Não mexe no que ela está fazendo. */
  function touch(actor: Actor, slot: number): void {
    const { id: ability, cooldown, healOne } = actor.is.powers[slot];
    actor.ready[slot] = now + cooldown;
    on?.({ at: now, type: "recharge", hero: actor.id, ability, seconds: cooldown });
    const front = present()[0];
    restore(actor, front.hp < front.is.maxLife * (1 - SCRATCH) ? front : mostWounded(), healOne, HEAL_CAPS.one, ability);
  }

  function startCast(actor: Actor, slot: number, from: number): void {
    const { id: ability, cast } = actor.is.powers[slot];
    actor.casting = slot;
    actor.castEnd = from + cast;
    if (cast) on?.({ at: from, type: "cast", hero: actor.id, ability, lasts: cast });
  }

  function release(actor: Actor): void {
    const power = actor.is.powers[actor.casting];
    actor.ready[actor.casting] = now + power.cooldown;
    on?.({ at: now, type: "recharge", hero: actor.id, ability: power.id, seconds: power.cooldown });
    actor.nextHit = Math.max(actor.nextHit + power.cast, now); // parado lançando, o golpe seguinte espera o mesmo tempo
    actor.casting = -1;
    help(actor, power);
    if (power.hit) harm(actor, power);
  }

  /** Dano da habilidade e o que ela deixa nos monstros. */
  function harm(actor: Actor, power: Power): void {
    const { id: ability, def, hit, splash, burn, burnSplash, strength } = power;
    const { is } = actor;
    const crit = critOf(is);
    const main = target;
    const hits: Wound[] = [], amounts: number[] = [];
    for (const mob of [main, ...reachOf(def, main).filter((other) => other !== main)]) {
      const boost = crit * boostOf(actor, mob);
      const finishing = def.execute && mobs[mob] < foes[mob].hp * def.execute.below ? def.execute.times : 1;
      const amount = (mob === main ? hit : splash) * boost * finishing;
      amounts[mob] = (mob === main ? burn : burnSplash) * boost;
      if (amount > 0) hits.push({ mob, amount, hp: wound(actor.id, mob, amount) });
    }
    on?.({ at: now, type: "spell", hero: actor.id, ability, mob: main, crit: isCrit(is, crit), hits });
    if (def.burn) burns.push({ hero: actor.id, ability, next: now + BURN_EVERY, left: def.burn.seconds, amounts });
    curse(actor, power, main);
    buryDead(hits);
    if (def.drain) {
      const to = mostWounded();
      restore(actor, to, def.drain * strength * to.is.maxLife, 1, ability);
    }
  }

  function curse(actor: Actor, { id: ability, def, strength, stun: stunSeconds }: Power, main: number): void {
    const { stun, slow, mark } = def;
    if (!stun && !slow && !mark) return;
    const alive = reachOf(def, main);
    const tell = (effect: MobEffect, mobs: { mob: number; lasts: number }[]): void => {
      if (mobs.length) on?.({ at: now, type: "curse", hero: actor.id, ability, effect, mobs });
    };
    if (stun) {
      const struck = alive.filter((mob) => stun.all || mob === main).map((mob) => ({ mob, lasts: stunSeconds * (isChief(foes[mob].role) ? BOSS_STUN : 1) }));
      for (const { mob, lasts } of struck) stunned[mob] = Math.max(stunned[mob], now + lasts);
      tell("stun", struck);
    }
    if (slow) {
      for (const mob of alive) start(slowed[mob], slow.part * strength, slow.seconds);
      tell("slow", alive.map((mob) => ({ mob, lasts: slow.seconds })));
    }
    if (mark && mobs[main] > 0) {
      actor.mark = { mob: main, part: mark.part * strength, until: now + mark.seconds };
      tell("mark", [{ mob: main, lasts: mark.seconds }]);
    }
  }

  /** O que a habilidade faz pelos heróis. */
  function help(actor: Actor, { id: ability, def, strength, healAll, revive, immune }: Power): void {
    const { cost, teamGuard: shield, ownGuard, ownDamage, ownHaste } = def;
    const standing = present();
    const tell = (effect: HeroEffect, heroes: readonly Actor[], lasts: number): void =>
      on?.({ at: now, type: "aura", hero: actor.id, ability, effect, heroes: heroes.map(({ id }) => id), lasts });
    if (cost) {
      const amount = actor.is.maxLife * cost;
      actor.hp -= amount;
      on?.({ at: now, type: "pay", hero: actor.id, amount, life: actor.hp / actor.is.maxLife });
    }
    if (shield) {
      start(teamGuard, shield.part * strength, shield.seconds);
      tell("guard", standing, shield.seconds);
    }
    if (ownGuard) {
      start(actor.guard, ownGuard.part * strength, ownGuard.seconds);
      tell("guard", [actor], ownGuard.seconds);
    }
    if (ownDamage) {
      start(actor.power, ownDamage.part * strength, ownDamage.seconds);
      tell("power", [actor], ownDamage.seconds);
    }
    if (ownHaste) {
      start(actor.haste, ownHaste.part * strength, ownHaste.seconds);
      actor.nextHit = now;
      tell("haste", [actor], ownHaste.seconds);
    }
    if (immune) {
      actor.immuneUntil = now + immune;
      tell("immune", [actor], immune);
    }
    if (healAll) for (const one of standing) restore(actor, one, healAll, HEAL_CAPS.all, ability);
    if (revive) raise(actor, revive);
  }

  /** Quem caiu se levanta e volta ao lugar dele na fila. */
  function raise(actor: Actor, life: number): void {
    const fallen = actors.find(({ hp }) => hp <= 0);
    if (!fallen) return;
    fallen.hp = Math.min(HEAL_CAPS.revive * fallen.is.maxLife, life * actor.is.care);
    fallen.nextHit = now + fallen.is.every;
    fallen.casting = -1;
    on?.({ at: now, type: "revive", hero: actor.id, target: fallen.id, life: fallen.hp / fallen.is.maxLife });
  }

  /** `cap`: o máximo desta cura, em parte da vida de quem a recebe. */
  function restore(from: Actor, to: Actor, life: number, cap: number, ability: AbilityId): void {
    const amount = Math.min(to.is.maxLife - to.hp, life * from.is.care, cap * to.is.maxLife);
    if (amount <= 0) return;
    to.hp += amount;
    on?.({ at: now, type: "heal", hero: from.id, target: to.id, amount, life: to.hp / to.is.maxLife, ability });
  }

  /** Um segundo de queimadura ou de praga. */
  function burnOn(burn: Burn): void {
    burn.next = now + BURN_EVERY;
    if (--burn.left <= 0) burns = burns.filter((other) => other !== burn);
    const hits: Wound[] = [];
    burn.amounts.forEach((amount, mob) => {
      if (amount > 0 && mobs[mob] > 0) hits.push({ mob, amount, hp: wound(burn.hero, mob, amount) });
    });
    if (!hits.length) return;
    on?.({ at: now, type: "burn", hero: burn.hero, ability: burn.ability, hits });
    buryDead(hits);
  }

  // ---------- monstros ----------
  const aliveMobs = (): number[] => foes.flatMap((_, mob) => (mobs[mob] > 0 ? [mob] : []));
  /** Os vivos que a habilidade alcança: o grupo do alvo, de perto ou de longe, ou a onda inteira nas que pegam tudo. */
  const reachOf = ({ wide }: AbilityDef, main: number): number[] =>
    aliveMobs().filter((mob) => wide || isRanged(foes[mob].role) === isRanged(foes[main].role));
  const awake = (mob: number): boolean => stunned[mob] < now;
  const attackOf = (group: readonly number[]): number => group.reduce((sum, mob) => sum + foes[mob].atk * (1 - active(slowed[mob])), 0) * every * (isBoss ? furyAt(now) : 1);

  function hurt(actor: Actor, blow: number): { hero: number; amount: number; life: number } {
    const { lastStand, manaShield } = actor.is.passive;
    const life = actor.hp / actor.is.maxLife;
    const own = (lastStand && life < lastStand.below ? lastStand.guard : 0) + (manaShield && life > manaShield.above ? manaShield.guard : 0);
    const guard = Math.min(GUARD_LIMIT, active(teamGuard) + active(actor.guard) + own);
    const amount = actor.immuneUntil > now ? 0 : blow * actor.is.taken * (1 - guard);
    actor.hp = Math.max(0, actor.hp - amount);
    return { hero: actor.id, amount, life: actor.hp / actor.is.maxLife };
  }

  /** Avisa quem caiu entre os que estavam de pé. */
  function countFallen(standing: readonly Actor[]): void {
    for (const { id, hp } of standing) if (hp === 0) on?.({ at: now, type: "fall", hero: id });
  }

  function mobsAttack(): void {
    mobAt = now + every;
    const alive = aliveMobs().filter(awake);
    const boss = isChief(foes[0].role);
    const area = ++beats % AREA_EVERY === 0 && force.foeArea > 0 && (boss ? alive.includes(0) : alive.some((mob) => foes[mob].role === "caster"));
    const close = alive.filter((mob) => foes[mob].role !== "shooter");
    if (!close.length) return;
    const blow = attackOf(close);
    const swept = area ? attackOf(alive) * AREA_EVERY * force.foeArea * (boss ? 1 : CASTER_AREA) : 0;
    const standing = present();
    if (!standing.length) return;
    const hits = standing.slice(0, area ? undefined : 1).map((actor, i) => hurt(actor, i === 0 ? blow + swept * EMPTY_WEIGHT * force.empty : swept));
    on?.({ at: now, type: "mobs", mobs: close, area, hits });
    countFallen(standing);
  }

  /** Cada atirador mira um herói de trás, revezando. */
  function shoot(): void {
    shotAt = now + MOB_EVERY;
    const alive = aliveMobs().filter((mob) => foes[mob].role === "shooter");
    if (!alive.length) {
      shotAt = Infinity;
      return;
    }
    const shooters = alive.filter(awake);
    if (!shooters.length) return;
    const standing = present();
    if (!standing.length) return;
    const back = standing.slice(1);
    const shots = shooters.map((mob, i) => ({ mob, ...hurt(back[(volleys + i) % back.length] ?? standing[0], attackOf([mob]) * (back.length ? SHOT.back : SHOT.alone)) }));
    volleys++;
    on?.({ at: now, type: "shots", shots });
    countFallen(standing);
  }

  /** A próxima habilidade do boss. Atordoado, ele espera acordar. */
  function useSkill({ skills, might }: BossKit): void {
    if (!awake(0)) {
      skillAt = stunned[0] + SCRATCH;
      return;
    }
    skillAt = now + SKILL_EVERY;
    const skill = skills[used++ % skills.length];
    if (skill === "summon") return call();
    const seconds = secondsOf(skill, might);
    const caught = present().filter(({ immuneUntil }) => immuneUntil <= now);
    // Ninguém volta antes de quem está na frente.
    const front = seconds * (caught[0]?.is.stride ?? 1);
    const heroes = caught.map((actor) => {
      const lasts = skill === "push" ? Math.max(front, seconds * actor.is.stride) : seconds;
      actor.casting = -1; // a magia no meio se perde, e ele a começa de novo
      if (skill === "silence") actor.silencedUntil = now + lasts;
      else hold(actor, lasts);
      if (skill === "push") actor.arriveAt = now + lasts;
      return { hero: actor.id, lasts };
    });
    on?.({ at: now, type: "boss", skill, heroes, called: [] });
  }

  function hold(actor: Actor, seconds: number): void {
    actor.heldUntil = now + seconds;
    actor.busyUntil = Math.max(actor.busyUntil, actor.heldUntil);
    actor.nextHit = Math.max(actor.nextHit, actor.busyUntil);
  }

  /** Só chama mais quando os anteriores já caíram. */
  function call(): void {
    if (calls >= MAX_SUMMONS || aliveMobs().length > 1) return;
    calls++;
    const called = summonedAt(floor, force).map((unit) => {
      foes.push(unit);
      stunned.push(0);
      slowed.push(none());
      return { mob: mobs.push(unit.hp) - 1, hp: unit.hp };
    });
    aimAtBoss();
    on?.({ at: now, type: "boss", skill: "summon", heroes: [], called });
  }

  function mostWounded(): Actor {
    let worst: Actor | null = null;
    for (const actor of present()) if ((!worst || actor.hp / actor.is.maxLife < worst.hp / worst.is.maxLife)) worst = actor;
    return worst!;
  }

  function mend(from: Actor, to: Actor, life: number): void {
    const amount = Math.min(to.is.maxLife - to.hp, life);
    if (amount <= 0) return;
    to.hp += amount;
    on?.({ at: now, type: "heal", hero: from.id, target: to.id, amount, life: to.hp / to.is.maxLife });
  }

  /** A cura acumulada desde a última vez: a de cada um em si mesmo, e a que vai para o mais ferido. */
  function healWounded(): void {
    const span = now - healedAt;
    healedAt = now;
    for (const actor of present()) {
      if (actor.heldUntil > now) continue;
      const { healing, passive: { regen } } = actor.is;
      if (regen) mend(actor, actor, regen * actor.is.maxLife * span);
      if (healing) {
        const to = mostWounded();
        mend(actor, to, healing * to.is.maxLife * span);
      }
    }
  }

  /** Sem ninguém de pé que fira o monstro, a luta está perdida: sozinha, a cura a deixaria sem fim. */
  const hopeless = (): boolean => !actors.some(({ hp, is }) => hp > 0 && is.hit > 0);

  /** A caminhada que as recargas aproveitam antes da próxima luta. Interrompida, a luta recomeça no lugar. */
  const nextWalk = (): number => (until === undefined ? lead().is.walk : 0);
  /** Segundos que faltam na próxima luta. Quem lança de longe aproveita o fim da caminhada. */
  const readyNext = ({ is, ready, casting }: Actor): Vital["ready"] => Object.fromEntries(ready.map((at, slot) => {
    const { id, def, cast } = is.powers[slot];
    const walk = nextWalk();
    const head = def.far ? Math.min(cast, walk * FAR_WALK) : 0;
    return [id, casting === slot ? -head : Math.max(-head, at - now - walk)];
  }));
  /** As que ele deixou de levar seguem recarregando: se voltarem, falta só o resto. */
  const benched = (hero: number): Vital["ready"] => Object.fromEntries(Object.entries(vitals[hero]?.ready ?? {}).map(([id, left]) => [id, Math.max(0, left - now - nextWalk())]));
  const finish = (win: boolean): FightResult => ({
    win,
    seconds: now + lead().is.walk,
    rest: lead().is.walk,
    damage: dealt,
    vitals: actors.map((actor) => ({ life: actor.hp / actor.is.maxLife, ready: { ...benched(actor.id), ...readyNext(actor) } })),
  });

  for (const { id: hero, is, ready } of actors) ready.forEach((at, slot) => on?.({ at: 0, type: "recharge", hero, ability: is.powers[slot].id, seconds: Math.max(0, at) }));
  // Quem é mais lento que o da frente chega depois.
  const ahead = lead().is.walk;
  for (const actor of actors) {
    const late = Math.max(0, actor.is.walk - ahead);
    if (!late) continue;
    actor.arriveAt = actor.busyUntil = late;
    actor.nextHit += late;
    if (actor.hp > 0) on?.({ at: 0, type: "late", hero: actor.id, seconds: late });
  }
  closeIn();
  // Quem lança de longe já chega com a magia começada.
  for (const actor of actors) {
    const slot = actor.ready.findIndex((ready, i) => ready < 0 && isWanted(actor, actor.is.powers[i]));
    if (slot >= 0 && actor.hp > 0) startCast(actor, slot, actor.arriveAt + actor.ready[slot]);
  }

  while (true) {
    let at = Math.min(mobAt, shotAt, skillAt, healedAt + HEAL_EVERY);
    let actor: Actor | null = null;
    let burn: Burn | null = null;
    let instant = -1;
    for (const one of actors) {
      if (one.hp <= 0) continue;
      const next = nextAct(one);
      if (next < at) [at, actor, instant] = [next, one, -1];
      for (let slot = 0; slot < one.ready.length; slot++) {
        const power = one.is.powers[slot];
        if (!power.def.instant || !isWanted(one, power)) continue;
        const ready = Math.max(now, one.ready[slot], one.arriveAt, one.heldUntil, one.silencedUntil);
        if (ready <= at) [at, actor, instant] = [ready, one, slot]; // passa na frente de quem agiria no mesmo instante
      }
    }
    for (const one of burns) if (one.next < at) [at, burn] = [one.next, one];
    if (until !== undefined && at > until) {
      now = Math.max(now, until);
      return finish(false);
    }
    now = at;
    if (burn || actor) {
      if (burn) burnOn(burn);
      else if (instant >= 0) touch(actor!, instant);
      else act(actor!);
      if (target < mobs.length) continue;
      healWounded();
      return finish(true);
    }
    if (now === skillAt) useSkill(kit!);
    else if (now === mobAt) mobsAttack();
    else if (now === shotAt) shoot();
    else healWounded();
    if (hopeless()) return finish(false);
  }
}

/** O andar inteiro, das ondas ao chefe, começando com a vida cheia e sem sorte. */
export function clearFloor(force: Force, floor: number): { win: boolean; seconds: number } {
  let vitals: Vital[] = [];
  let seconds = 0;
  const last = wavesOf(floor, force.pattern, force.foeArea > 0, calmAt(force.curve, floor)).length;
  for (let stage = 0; stage <= last; stage++) {
    const result = fight(force, floor, stage, { vitals });
    seconds += result.seconds;
    vitals = result.vitals;
    if (!result.win) return { win: false, seconds };
  }
  return { win: true, seconds };
}

/** Maior andar que o grupo vence sem sorte nem azar. Zero se não vence nem o primeiro. */
export const maxFloor = (team: readonly Fighter[], foe: Foe = NEUTRAL): number => maxFloorOf(team, [foe]);

/** Último andar que o grupo vence em sequência, com as alas se revezando. */
export function maxFloorOf(team: readonly Fighter[], wings: readonly Foe[]): number {
  const firstLosses = wings.map((foe, wing) => {
    const force = forceOf(team, foe);
    const floorAt = (index: number): number => (Math.floor(index / CYCLE_FLOORS) * wings.length + wing) * CYCLE_FLOORS + (index % CYCLE_FLOORS) + 1;
    const wins = (index: number): boolean => floorAt(index) <= FLOOR_LIMIT && clearFloor(force, floorAt(index)).win;
    // Dentro da ala os monstros só ficam mais fortes: basta buscar onde o grupo para.
    let step = 1;
    while (wins(step - 1)) step *= 2;
    let low = Math.floor(step / 2) - 1;
    let high = step - 1;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (wins(middle)) low = middle;
      else high = middle;
    }
    // As ondas mudam de andar para andar: um pouco antes pode haver um mais difícil.
    let first = high;
    for (let index = high - 2; index >= Math.max(0, high - NEAR_FLOORS); index--) if (!wins(index)) first = index; // o anterior já foi vencido na busca
    return floorAt(first);
  });
  return Math.min(...firstLosses) - 1;
}
