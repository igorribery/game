// Encena a caça. Usa as mesmas fórmulas do servidor para o ritmo, mas não decide nada:
// ouro, itens, níveis e andar vêm sempre da GameView.
import { ABILITIES, type AbilityId } from "../../../shared/abilities.js";
import { foesAt, forceOf, matchup, REST_SECONDS, type FoeUnit, type Striker } from "../../../shared/balance.js";
import { fight, type CombatEvent, type FightResult, type HeroEffect, type MobEffect } from "../../../shared/combat.js";
import { BOSS_SKILLS, type BossSkillId } from "../../../shared/boss-skills.js";
import { damageElement, type ClassId, type Element, type Kind, type SkillId, type Tier } from "../../../shared/catalog.js";
import { areaName, floorWaves, HUNT_TYPES, huntById, monsterIn, powerOn, stagesOn, type HuntId, type WingFoe } from "../../../shared/dungeons.js";
import { elixirFor, fighters, nextHunt, withChosen, type Hunt, type Report } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { DIFFICULTIES, foeNow } from "../../../shared/bosses.js";
import { step as roll } from "../../../shared/rng.js";
import { BOSS_STAGE, isChief, ROLES, type Role } from "../../../shared/waves.js";
import { spriteOf } from "./icons.js";

const MAX_TICK = 0.05;
/** A luta anda sempre neste passo; a tela mostra o ponto entre dois passos. */
const STEP = 1 / 60;
/** Micro-pausa do golpe forte, descanso entre duas e quanto a luta acelera depois para não se atrasar do servidor. */
const HITSTOP = { crit: 0.035, strong: 0.045, rest: 0.35, repay: 0.12 };
const MARCH_SECONDS = 1.9;
/** Aviso antes de um ataque que pega todos. */
const WARNING_SECONDS = 0.9;
const LUCK_SPREAD = 0.05;
/** Tempo entre o gesto e o acerto: o guerreiro corre até o alvo, os outros atiram, a magia forte ainda cai do céu, e o meteoro vem de longe. */
const REACH = { melee: 0.34, ranged: 0.44, spell: 0.6, far: 1.1 };
/** O gesto que vem logo depois de uma magia é curto, para não cortar a pose dela. */
const QUICK = 0.14;
/** O mesmo, para o golpe e para o tiro dos monstros. */
const MOB_REACH = 0.36;
const MOB_SHOT = 0.75;
/** O primeiro gesto da onda pode começar ainda no fim da marcha. */
const LEAD = 0.4;
/** Depois de uma ausência longa, só os itens mais raros aparecem na luta. O baú mostra todos. */
const MAX_DROPS_SHOWN = 6;
const MAX_GOLDEN_SHOWN = 3;
/** Na volta a uma luta em andamento: o máximo que a cena avança de uma vez, e o quanto do fim ainda é encenado. */
const SKIP = { most: 600, ending: 2 };
/** O que passa sem ninguém ver anda em passos largos; só os últimos segundos, no passo normal, para todos chegarem ao lugar certo. */
const COARSE = { step: 0.25, fine: 2 };

/** Sorteios que se repetem com a mesma semente. */
function diceOf(seed: number): () => number {
  let at = Math.floor(seed) | 0;
  return () => {
    const { value, seed: next } = roll(at);
    at = next;
    return value;
  };
}

export interface SceneMob {
  sprite: string;
  role: Role;
  element: Element;
  golden: boolean;
  boss: boolean;
  hp: number;
  max: number;
}

export interface Drop {
  kind: Kind;
  tier: Tier;
}

export type Lives = Partial<Record<ClassId, number>>;

export interface Hud {
  team: readonly ClassId[];
  /** Vida de cada herói, de 0 a 1. */
  lives: Lives;
  place: string;
  floor: number;
  /** A caçada encenada, que pode estar uma luta à frente ou atrás da do servidor. */
  hunt: Hunt;
  /** Luta do andar, a partir de 0. Depois das `waves` ondas vem o capitão; `BOSS_STAGE` é o boss. */
  stage: number;
  waves: number;
  boss: { name: string; mob: SceneMob } | null;
  /** Andar em que o mapa marca o time e o andar mais alto cujo capitão já caiu na cena. */
  pin: number;
  beaten: number;
  /** Ar pesado sem a dose do elixir: o time causa menos dano. */
  weakened: boolean;
}

export type Recharges = Partial<Record<AbilityId, number>>;

/** O que os painéis mostram além da cena: segundos que faltam para cada habilidade, também as que ele acabou de deixar. */
export type Mutes = Partial<Record<ClassId, number>>;

/** O que um herói fez na luta em curso. */
export interface Deeds { damage: number; taken: number; healed: number }
/** A luta com um boss ou chefe até este instante. */
export interface Duel {
  /** Desde o primeiro golpe, sem a caminhada. */
  seconds: number;
  /** Vida do boss agora e no começo. */
  hp: number;
  max: number;
  heroes: Partial<Record<ClassId, Deeds>>;
}

export interface Shown extends Hud {
  /** Nulo nas ondas e no capitão: ali a conta é a da caçada. */
  duel: Duel | null;
  waits: Partial<Record<ClassId, Recharges>>;
  /** Segundos de silêncio que faltam a cada herói atingido. */
  mutes: Mutes;
  /** A cena já começou a próxima luta do boss em sequência, e o servidor ainda não contou a anterior. */
  foreseen: boolean;
  /** A luta com o chefe acabou e o time não caçava antes dela: a cena espera o servidor, sem inventar outra luta. */
  over: boolean;
}

export interface Impact {
  crit: boolean;
  /** Nulo: golpe comum. */
  ability: AbilityId | null;
  /** Maior que 1: pegou na fraqueza. Menor que 1: o monstro resistiu. */
  edge: number;
}

export interface BattleScene {
  /** Desenhos que o andar vai usar. */
  prepare(mobs: readonly { sprite: string; boss: boolean }[]): void;
  wave(hunt: HuntId, mobs: SceneMob[], fresh: boolean, march: number, late: Partial<Record<ClassId, number>>): void;
  /** Começa a lançar a habilidade. */
  cast(cls: ClassId, ability: AbilityId, lasts: number): void;
  /** O golpe comum parte agora e acerta depois de `delay` segundos. */
  attack(cls: ClassId, skill: SkillId, mob: SceneMob, delay: number): void;
  /** O mesmo, para uma habilidade de dano. */
  unleash(cls: ClassId, ability: AbilityId, mob: SceneMob, delay: number): void;
  hit(mob: SceneMob, skill: SkillId, amount: number, how: Impact): void;
  /** A habilidade em um monstro que esperava a vez. */
  splash(mob: SceneMob, ability: AbilityId, amount: number): void;
  /** Um segundo de queimadura ou de praga. */
  burn(mob: SceneMob, ability: AbilityId, amount: number): void;
  /** Efeito que fica no monstro por `lasts` segundos. */
  curse(mob: SceneMob, ability: AbilityId, effect: MobEffect, lasts: number): void;
  /** Efeito que fica nos heróis por `lasts` segundos. */
  aura(from: ClassId, ability: AbilityId, effect: HeroEffect, heroes: readonly ClassId[], lasts: number): void;
  /** O herói paga com a própria vida. */
  pay(cls: ClassId, amount: number): void;
  revive(from: ClassId, target: ClassId): void;
  /** Estes monstros preparam um ataque em área. */
  warn(name: string, element: Element, mobs: SceneMob[]): void;
  /** Os monstros começam o golpe, que acerta depois de `delay` segundos. */
  mobGesture(mobs: SceneMob[], target: ClassId, delay: number): void;
  /** O monstro atira em um herói; o tiro acerta depois de `delay` segundos. */
  mobShoot(mob: SceneMob, target: ClassId, delay: number): void;
  /** `sweep`: elemento do ataque em área, ou nulo no golpe comum. */
  mobAttack(mobs: SceneMob[], hits: { cls: ClassId; amount: number }[], sweep: Element | null): void;
  /** Sem `ability`, é a cura de uma passiva. */
  heal(from: ClassId, target: ClassId, amount: number, ability?: AbilityId): void;
  fall(cls: ClassId): void;
  /** O boss usa uma habilidade: por quanto tempo ela pega cada herói, e quem ele chamou. */
  bossSkill(skill: BossSkillId, boss: SceneMob, heroes: { cls: ClassId; lasts: number }[], called: SceneMob[]): void;
  kill(mob: SceneMob, drop: Drop | null): void;
  levelUp(cls: ClassId, level: number): void;
  banner(text: string, color: string): void;
  /** Um passo fixo do movimento. */
  step(now: number, dt: number, hud: Hud): void;
  /** `dt` é o tempo de tela; `part`, quanto falta mostrar entre o passo anterior (0) e o último (1). */
  draw(now: number, dt: number, hud: Hud, part: number): void;
}

interface Cue {
  at: number;
  play(): void;
}

export interface Battle {
  /** `elapsed`: segundos desde que a luta do servidor começou. Uma cena que estava parada começa desse ponto. */
  setView(view: GameView, report: Report | null, elapsed?: number): void;
  /** O jogador escolheu o andar: a cena larga a luta em curso e vai para lá. */
  jump(view: GameView): void;
  tick(dtSeconds: number): void;
  /** Vida, onda e recargas que a cena mostra agora. Nulo enquanto não há luta. */
  shown(): Shown | null;
  /** Saiu da conta: esquece a luta, mas o relógio segue, porque a cena guarda horários dele. */
  reset(): void;
}

/** `hitstop` liga a micro-pausa dos golpes fortes. */
export function createBattle(scene: BattleScene, random: () => number, { hitstop = false } = {}): Battle {
  let view: GameView | null = null;
  /** Caçada encenada. Segue sozinha entre as respostas do servidor. */
  let hunt: Hunt;
  /** Caçada do servidor, quando a encenação se afastou dela. Entra na próxima luta. */
  let ahead: Hunt | null = null;
  let result: FightResult;
  let now = 0;
  let startedAt = 0;
  let endsAt = 0;
  let cues: Cue[] = [];
  let march = MARCH_SECONDS;
  let lives: Lives = {};
  /** Momento em que cada habilidade fica pronta. */
  let readyAt: Partial<Record<ClassId, Recharges>> = {};
  /** Até quando cada herói está silenciado. */
  let mutedUntil: Mutes = {};
  let place = "";
  let waves = 0;
  let boss: Hud["boss"] = null;
  let deeds: Duel["heroes"] = {};
  let drops: Drop[] = [];
  let golden = 0;
  let pin = 1;
  let beaten = 0;
  /** O último relatório já contado: a tela é redesenhada várias vezes com o mesmo. */
  let collected: Report | null = null;
  /** Tempo de tela que ainda não virou passo, pausa em curso e atraso que ela causou. */
  let owed = 0;
  let pause = 0;
  let late = 0;
  let pausedAt = -9;
  /** A cena já começou a próxima luta do boss em sequência, antes de o servidor contar. */
  let foreseen = false;
  let over = false;

  /** A etapa em curso: a onda do andar ou o boss. */
  const stageNow = (): number => (hunt.challenge ? BOSS_STAGE : hunt.wave);

  /** `swapped`: as trocas de habilidade pedidas na luta anterior já valem nesta. */
  function startFight(fresh: boolean, swapped = false): void {
    const { floor, wave, vitals } = hunt;
    over = false;
    pin = floor;
    const def = huntById(hunt.id);
    const foe = foeNow(hunt);
    // A luta em curso no servidor segue como começou, mesmo que uma peça ou poção tenha mudado no meio dela.
    const held = swapped ? undefined : view!.held;
    const team = swapped ? fighters({ team: view!.team, heroes: view!.heroes.map(withChosen) }) : held?.fighters ?? fighters(view!);
    const force = forceOf(team, foe, HUNT_TYPES[def.type].heavyAir && !(held?.shielded ?? hunt.shielded));
    const events: CombatEvent[] = [];
    // A luta com o boss é longa: quem sai da tela e volta encontra a mesma, golpe por golpe.
    const dice = hunt.challenge ? diceOf(view!.clock + (foreseen ? result.seconds * 1000 : 0)) : random;
    result = fight(force, floor, stageNow(), { luck: 1 + (dice() * 2 - 1) * LUCK_SPREAD, roll: dice, vitals, on: (event) => events.push(event) });
    const { win, seconds } = result;
    const lasts = seconds - result.rest;
    const mobs = foesAt(floor, stageNow(), force).map((unit) => newMob(foe, unit));
    waves = stagesOn(def, floor);
    if (fresh) scene.prepare(view!.team.map((cls) => ({ sprite: cls, boss: false }))); // só quem luta: cada folha ocupa até 28 MB aberta
    if (fresh || wave === 0) scene.prepare(spritesOn(foe, floorWaves(def, floor).flat()));
    if (hunt.challenge) scene.prepare([{ sprite: spriteIn(foe, "small"), boss: false }]); // quem ele chama

    startedAt = now;
    endsAt = now + seconds;
    march = (MARCH_SECONDS * result.rest) / REST_SECONDS;
    place = hunt.summon ? `${foe.name} · ${DIFFICULTIES[hunt.summon.difficulty].name}` : `${def.name} · ${hunt.challenge ? "Boss" : `Andar ${floor}`}`;
    boss = mobs[0].boss ? { name: foe.name, mob: mobs[0] } : null;
    lives = Object.fromEntries(force.strikers.map(({ cls }, i) => [cls, vitals[i]?.life ?? 1]));
    // Andar novo: as recargas da cena anterior não valem mais, nem durante a caminhada.
    if (!vitals.length) readyAt = {};
    mutedUntil = {};
    deeds = {};
    for (const [i, { cls, powers }] of force.strikers.entries()) {
      for (const [id, left] of Object.entries(vitals[i]?.ready ?? {}) as [AbilityId, number][]) {
        // A luta não fala das que ficaram de fora. Na cena nova, também as levadas já chegam recarregando.
        if (fresh || !powers.some((power) => power.id === id)) (readyAt[cls] ??= {})[id] = now + march + left;
      }
    }
    const present = [...mobs]; // quem o boss chama entra na lista, mas só aparece na hora do chamado
    const released = force.strikers.map(() => -Infinity);
    cues = [
      ...events.flatMap((event) => stage(event, force.strikers, mobs, foe, released)),
      { at: lasts, play: () => announceEnd(win) },
    ].sort((a, b) => a.at - b.at);
    const delays = Object.fromEntries(events.flatMap((event) => (event.type === "late" ? [[force.strikers[event.hero].cls, event.seconds]] : [])));
    scene.wave(hunt.id, present, fresh, march, delays);
    if (boss) scene.banner(boss.name, "#ff8a7a");
    else scene.banner(wave ? `Onda ${wave + 1} de ${waves}` : place, "#fff");
  }

  /** Segura a cena por um instante no golpe forte. */
  function holdHit(crit: boolean, strong: boolean): void {
    if (!hitstop || !(crit || strong) || now - pausedAt < HITSTOP.rest) return;
    pausedAt = now;
    pause = strong ? HITSTOP.strong : HITSTOP.crit;
  }

  /** Desconta a pausa e devolve quanto tempo a luta anda neste quadro. */
  function played(dt: number): number {
    const held = Math.min(pause, dt);
    pause -= held;
    late += held;
    const back = Math.min(late, (dt - held) * HITSTOP.repay);
    late -= back;
    return dt - held + back;
  }

  const hud = (): Hud => ({ team: view!.team, lives, place, hunt, floor: hunt.floor, stage: stageNow(), waves, boss, pin, beaten, weakened: HUNT_TYPES[huntById(hunt.id).type].heavyAir && !hunt.shielded });

  const waits = (): Shown["waits"] =>
    Object.fromEntries(Object.entries(readyAt).map(([cls, times]) => [cls, Object.fromEntries(Object.entries(times).map(([id, at]) => [id, Math.max(0, at - now)]))]));

  const note = (cls: ClassId, deed: keyof Deeds, amount: number): void => {
    (deeds[cls] ??= { damage: 0, taken: 0, healed: 0 })[deed] += amount;
  };
  /** O que o golpe tira de verdade: o que passa da morte não conta, como no servidor. */
  function wound(cls: ClassId, mob: SceneMob, hp: number): void {
    note(cls, "damage", mob.hp - hp);
    mob.hp = hp;
  }

  const duel = (): Duel | null => {
    if (!hunt.challenge || !boss) return null;
    const seconds = Math.min(result.seconds - result.rest, Math.max(0, now - startedAt - march));
    return { seconds, hp: boss.mob.hp, max: boss.mob.max, heroes: deeds };
  };

  const mutes = (): Mutes => Object.fromEntries(Object.entries(mutedUntil).filter(([, until]) => until > now).map(([cls, until]) => [cls, until - now]));

  function advance(dt = STEP): void {
    now += dt;
    scene.step(now, dt, hud());
    const time = now - startedAt - march;
    while (cues.length && cues[0].at <= time) cues.shift()!.play();
    if (now >= endsAt) nextFight();
  }

  /** Passa a luta sem mostrar, até onde ela estaria agora. */
  function skip(seconds: number): void {
    const left = hunt.challenge ? endsAt - now - SKIP.ending : SKIP.most;
    let rest = Math.min(seconds, left, SKIP.most);
    while (rest >= STEP) {
      const dt = rest > COARSE.fine ? Math.max(STEP, Math.min(COARSE.step, endsAt - now)) : STEP;
      advance(dt);
      rest -= dt;
    }
    pause = late = owed = 0;
  }

  function announceEnd(win: boolean): void {
    // O mapa anda junto com a cena: a resposta do servidor pode demorar.
    if (win && stageNow() === waves) beaten = Math.max(beaten, hunt.floor);
    if (!again()) pin = (ahead ?? nextHunt(hunt, win, result.vitals)).floor;
    if (!win) scene.banner("O grupo caiu", "#ff8a7a");
    else if (boss) scene.banner(`${ROLES[boss.mob.role].name} derrotado`, "#ffe27a");
  }

  /** Outra luta com o mesmo boss, com a próxima chave. */
  const again = (): boolean => !ahead && !!hunt.challenge && !!hunt.repeat && !hunt.summon && (view!.keys[hunt.id] ?? 0) > 0;

  function nextFight(): void {
    if (again()) {
      foreseen = true;
      hunt = { ...hunt, vitals: [] };
      return startFight(true, true);
    }
    // Ele treinava antes do chefe e volta ao treino: não há próxima luta.
    if (!ahead && hunt.summon?.training) {
      over = true;
      endsAt = Infinity;
      return;
    }
    const { win, vitals } = result;
    const sequel = !!ahead?.challenge; // o servidor já começou a próxima luta do boss
    const swapped = !ahead; // a caçada do servidor já vem com os heróis dela
    hunt = ahead ?? nextHunt(hunt, win, vitals);
    ahead = null;
    if (hunt.wave === 0) hunt = { ...hunt, shielded: drinks(hunt) };
    startFight(!win || sequel, swapped);
  }

  /** Encena a dose bebida no começo do andar. Quem gasta o estoque é o servidor. */
  const drinks = ({ id, floor, shielded, summon }: Hunt): boolean =>
    !summon && (shielded || (view!.autoElixir && HUNT_TYPES[huntById(id).type].heavyAir && elixirFor(view!.elixirs, powerOn(huntById(id), floor)) !== null));

  /** Mantém a encenação perto do servidor: uma luta de diferença é normal, mais que isso realinha. */
  function follow(server: Hunt): void {
    if (hunt.challenge && server.challenge) {
      hunt = { ...hunt, repeat: server.repeat }; // ligar ou desligar a sequência não mexe na luta
      return;
    }
    // A luta com o boss toca até o fim antes de a cena voltar ao andar.
    if (hunt.challenge !== server.challenge) {
      ahead = hunt.challenge ? server : null;
      return;
    }
    ahead = fightsBetween(server, hunt) > 1 ? server : null;
    const { home, locked, wins, need, falls, shielded } = server;
    hunt = server.floor === hunt.floor ? { ...hunt, home, locked, wins, need, falls, shielded } : { ...hunt, home, locked };
  }

  /** Quantas lutas separam duas caçadas na mesma masmorra. */
  function fightsBetween(a: Hunt, b: Hunt): number {
    if (a.floor === b.floor) return Math.abs(a.wave - b.wave);
    const [low, high] = a.floor < b.floor ? [a, b] : [b, a];
    if (high.floor - low.floor > 1) return Infinity;
    return stagesOn(huntById(low.id), low.floor) + 1 - low.wave + high.wave;
  }

  const spriteIn = (foe: WingFoe, role: Role): string => spriteOf({ monster: monsterIn(foe, role), element: foe.element });
  const spritesOn = (foe: WingFoe, roles: readonly Role[]): { sprite: string; boss: boolean }[] =>
    [...new Set<Role>([...roles, "captain"])].map((role) => ({ sprite: spriteIn(foe, role), boss: isChief(role) }));

  /** `called`: veio pelo chamado do boss, e nunca é dourado. */
  function newMob(foe: WingFoe, { role, hp }: Pick<FoeUnit, "role" | "hp">, called = false): SceneMob {
    const boss = isChief(role);
    const isGolden = golden > 0 && !boss && !called;
    if (isGolden) golden--;
    return { sprite: isGolden ? `${monsterIn(foe, role)}-dourado` : spriteIn(foe, role), role, element: foe.element, golden: isGolden, boss, hp, max: hp };
  }

  /** Gesto do herói um pouco antes do golpe. `since`: segundos desde a última habilidade dele. */
  function gesture(at: number, { cls, skill, every }: Striker, mob: SceneMob, since: number): Cue {
    const delay = Math.min(at + LEAD, every * 0.9, cls === "warrior" ? REACH.melee : REACH.ranged, Math.max(QUICK, since));
    return { at: at - delay, play: () => scene.attack(cls, skill, mob, delay) };
  }

  /** O mesmo, para a habilidade: nunca antes de ele começar a lançar. */
  function unleash(at: number, { cls }: Striker, ability: AbilityId, mob: SceneMob): Cue {
    const { cast, far } = ABILITIES[ability];
    const reach = far ? REACH.far : cls === "warrior" ? REACH.melee : REACH.spell;
    const delay = Math.min(at + (far ? REACH.far : LEAD), reach, cast ? Math.max(QUICK, cast * 0.8) : Infinity);
    return { at: at - delay, play: () => scene.unleash(cls, ability, mob, delay) };
  }

  /** O que a cena mostra para cada acontecimento da luta. `released`: quando cada herói soltou a última habilidade. */
  function stage(event: CombatEvent, heroes: readonly Striker[], mobs: SceneMob[], foe: WingFoe, released: number[]): Cue[] {
    const { at } = event;
    if (event.type === "mobs") return mobsBlow(event, heroes, mobs, foe);
    if (event.type === "shots") return mobShots(event, heroes, mobs);
    if (event.type === "kill") return [{ at, play: () => scene.kill(mobs[event.mob], (boss && !mobs[event.mob].boss ? null : drops.shift()) ?? null) }];
    if (event.type === "boss") return bossSkill(event, heroes, mobs, foe, released);
    const hero = heroes[event.hero];
    const { cls, skill } = hero;
    const edgeOf = (id: SkillId): number => matchup(damageElement(id)!, foe);
    switch (event.type) {
      case "cast":
        released[event.hero] = at + event.lasts;
        return [{ at, play: () => scene.cast(cls, event.ability, event.lasts) }];
      case "hit": {
        const mob = mobs[event.mob];
        return [gesture(at, hero, mob, at - released[event.hero]), { at, play: () => {
          wound(cls, mob, event.hp);
          scene.hit(mob, skill, event.amount, { crit: event.crit, ability: null, edge: edgeOf(skill) });
          holdHit(event.crit, false);
        } }];
      }
      case "spell": {
        const { ability } = event;
        const { skill: used } = ABILITIES[ability];
        released[event.hero] = at;
        return [unleash(at, hero, ability, mobs[event.mob]), { at, play: () => {
          for (const { mob, amount, hp } of event.hits) {
            wound(cls, mobs[mob], hp);
            if (mob === event.mob) scene.hit(mobs[mob], used, amount, { crit: event.crit, ability, edge: edgeOf(used) });
            else scene.splash(mobs[mob], ability, amount);
          }
          holdHit(event.crit, true);
        } }];
      }
      case "burn":
        return [{ at, play: () => {
          for (const { mob, amount, hp } of event.hits) {
            wound(cls, mobs[mob], hp);
            scene.burn(mobs[mob], event.ability, amount);
          }
        } }];
      case "curse":
        return [{ at, play: () => {
          for (const { mob, lasts } of event.mobs) scene.curse(mobs[mob], event.ability, event.effect, lasts);
        } }];
      case "aura":
        return [{ at, play: () => scene.aura(cls, event.ability, event.effect, event.heroes.map((one) => heroes[one].cls), event.lasts) }];
      case "pay":
        return [{ at, play: () => {
          lives[cls] = event.life;
          scene.pay(cls, event.amount);
        } }];
      case "revive":
        return [{ at, play: () => {
          const target = heroes[event.target].cls;
          lives[target] = event.life;
          scene.revive(cls, target);
        } }];
      case "heal":
        return [{ at, play: () => {
          const target = heroes[event.target].cls;
          lives[target] = event.life;
          note(cls, "healed", event.amount);
          scene.heal(cls, target, event.amount, event.ability);
        } }];
      case "recharge":
        return [{ at, play: () => { (readyAt[cls] ??= {})[event.ability] = now + event.seconds; } }];
      case "fall":
        return [{ at, play: () => scene.fall(cls) }];
      case "late":
      case "approach":
        return [];
    }
  }

  function suffer(cls: ClassId, amount: number, life: number): void {
    lives[cls] = life;
    note(cls, "taken", amount);
  }

  /** Os monstros atacam juntos. O ataque em área avisa antes. */
  function mobsBlow({ at, mobs: attackers, area, hits }: Extract<CombatEvent, { type: "mobs" }>, heroes: readonly Striker[], mobs: SceneMob[], foe: WingFoe): Cue[] {
    const blow: Cue = { at, play: () => {
      for (const { hero, amount, life } of hits) suffer(heroes[hero].cls, amount, life);
      scene.mobAttack(attackers.map((mob) => mobs[mob]), hits.map(({ hero, amount }) => ({ cls: heroes[hero].cls, amount })), area ? foe.element : null);
    } };
    const delay = Math.min(at + LEAD, MOB_REACH);
    const gesture: Cue = { at: at - delay, play: () => scene.mobGesture(attackers.map((mob) => mobs[mob]), heroes[hits[0]?.hero ?? 0].cls, delay) };
    if (!area) return [gesture, blow];
    const chanting = attackers.map((mob) => mobs[mob]).filter(({ role }) => role === "caster" || isChief(role));
    const name = areaName(monsterIn(foe, chanting[0].role));
    return [{ at: at - WARNING_SECONDS, play: () => scene.warn(name, foe.element, chanting) }, gesture, blow];
  }

  /** O boss avisa antes, como no ataque em área. */
  function bossSkill({ at, skill, heroes: caught, called }: Extract<CombatEvent, { type: "boss" }>, heroes: readonly Striker[], mobs: SceneMob[], foe: WingFoe, released: number[]): Cue[] {
    for (const { hero, lasts } of caught) released[hero] = skill === "silence" ? at : at + lasts;
    const arrived = called.map(({ hp }) => newMob(foe, { role: "small", hp }, true));
    mobs.push(...arrived);
    return [
      { at: at - WARNING_SECONDS, play: () => scene.warn(BOSS_SKILLS[skill].name, foe.element, [mobs[0]]) },
      { at, play: () => {
        if (skill === "silence") for (const { hero, lasts } of caught) mutedUntil[heroes[hero].cls] = now + lasts;
        scene.bossSkill(skill, mobs[0], caught.map(({ hero, lasts }) => ({ cls: heroes[hero].cls, lasts })), arrived);
      } },
    ];
  }

  /** Cada atirador solta o tiro antes, para todos chegarem juntos. */
  function mobShots({ at, shots }: Extract<CombatEvent, { type: "shots" }>, heroes: readonly Striker[], mobs: SceneMob[]): Cue[] {
    const gestures = shots.map(({ mob, hero }): Cue => ({ at: at - MOB_SHOT, play: () => scene.mobShoot(mobs[mob], heroes[hero].cls, MOB_SHOT) }));
    return [...gestures, { at, play: () => {
      for (const { hero, amount, life } of shots) suffer(heroes[hero].cls, amount, life);
      scene.mobAttack(shots.map(({ mob }) => mobs[mob]), shots.map(({ hero, amount }) => ({ cls: heroes[hero].cls, amount })), null);
    } }];
  }

  function collect(report: Report): void {
    golden += report.golden;
    for (const [kind, tiers] of report.items.entries()) {
      for (const [tier, count] of tiers.entries()) {
        for (let i = 0; i < Math.min(count, MAX_DROPS_SHOWN); i++) drops.push({ kind: kind as Kind, tier: tier as Tier });
      }
    }
    drops = drops.sort((a, b) => b.tier - a.tier).slice(0, MAX_DROPS_SHOWN);
    golden = Math.min(golden, MAX_GOLDEN_SHOWN);
  }

  return {
    jump(next) {
      if (!view) return; // ainda sem cena: a primeira já começa no lugar certo
      view = next;
      hunt = next.hunt;
      ahead = null;
      foreseen = false;
      startFight(true);
    },
    setView(next, report, elapsed = 0) {
      const last = view;
      view = next;
      if (report && report !== collected) collect(report);
      collected = report ?? collected;
      // Uma ordem de boss interrompe a onda: a luta dele começa na hora. Chave a menos é outra ordem.
      const spent = last ? (last.keys[next.hunt.id] ?? 0) - (next.keys[next.hunt.id] ?? 0) : 0;
      // Em sequência, a chave a menos é a luta seguinte: a cena termina a de agora, ou já começou a próxima.
      const sequel = spent === 1 && !!last?.hunt.challenge && !!last.hunt.repeat && next.hunt.challenge && last.hunt.id === next.hunt.id && last.team.join() === next.team.join();
      const cancelled = foreseen && !next.hunt.challenge; // desligaram a sequência: aquela luta não existe no servidor
      const challenged = !!last && next.hunt.challenge && (!last.hunt.challenge || spent > 0);
      if (sequel) {
        ahead = foreseen ? null : next.hunt;
        foreseen = false;
        hunt = { ...hunt, repeat: next.hunt.repeat };
      } else if (!last || last.hunt.id !== next.hunt.id || last.team.join() !== next.team.join() || challenged || cancelled) {
        hunt = next.hunt;
        ahead = null;
        beaten = 0;
        foreseen = false;
        startFight(true);
        if (!last) skip(elapsed);
      } else follow(next.hunt);
      for (const hero of last ? next.heroes : []) {
        const before = last!.heroes.find((h) => h.cls === hero.cls);
        if (before && hero.level > before.level && next.team.includes(hero.cls)) scene.levelUp(hero.cls, hero.level);
      }
    },
    shown: () => view && { ...hud(), waits: waits(), mutes: mutes(), duel: duel(), foreseen, over },
    reset() {
      view = null;
      foreseen = false;
      cues = [];
      drops = [];
      golden = 0;
    },
    tick(dtSeconds) {
      if (!view) return;
      const dt = Math.min(MAX_TICK, dtSeconds);
      owed += played(dt);
      while (owed >= STEP && pause <= 0) {
        owed -= STEP;
        advance();
      }
      const ahead = Math.min(owed, STEP);
      scene.draw(now + ahead, dt, hud(), ahead / STEP);
    },
  };
}
