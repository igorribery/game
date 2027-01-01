// Fórmulas de combate e evolução. Funções puras, usadas pelo servidor e pela tela.
import { SUMMONED, type BossKit } from "./boss-skills.js";
import { CLASSES, ELEMENT_RULES, FRONT_ORDER, MAX_TEAM, SKILLS, type ClassId, type Curve, type Element, type Foe, type SkillId } from "./catalog.js";
import { ABILITIES, isPassive, startingAbilities, type AbilityDef, type AbilityId, type Loadout } from "./abilities.js";
import { PASSIVES, type PassiveDef, type PassiveId } from "./passives.js";
import { CALM_FLOORS, ROLES, waveAt, type Role } from "./waves.js";
import { ARMOR_LIMIT, DAMAGE_BONUS_LIMIT, ELEMENTAL_LIMIT, guardAgainst, STAT_LIMITS, type ResistId, type Stats } from "./stats.js";

/** Caminhada até a próxima luta de quem tem passo 1 e nenhuma Velocidade. */
export const REST_SECONDS = 3;
/** Parte da caminhada que vem antes do primeiro golpe. O resto é a pausa depois da luta. */
export const MARCH_PART = 1.9 / REST_SECONDS;
export const STARTING_SKILL = 10;
/** Um valor do monstro: quanto vale na força 1, quanto cresce por força até KNEE e, dali em diante, a potência da força que ele segue. */
interface Growth { first: number; rate: number; beyond: number }
/** Força do fim do conteúdo de hoje. Até ela o herói cresce depressa; depois, devagar, e o monstro acompanha em vez de disparar. */
export const KNEE = 100;
const MOB: Readonly<Record<"hp" | "atk" | "xp" | "gold", Growth>> = {
  hp: { first: 565, rate: 1.034, beyond: 0.35 },
  atk: { first: 1.4, rate: 1.0445, beyond: 1 },
  xp: { first: 2.7, rate: 1.053, beyond: 1.25 },
  gold: { first: 1, rate: 1.04, beyond: 1.5 },
};
const grown = ({ first, rate, beyond }: Growth, strength: number): number =>
  first * rate ** (Math.min(strength, KNEE) - 1) * Math.max(1, strength / KNEE) ** beyond;
/** O começo é mais leve: o monstro da força 1 tem só `part` do valor, e chega ao inteiro na força `until`. */
interface Ease { part: number; until: number }
const NOVICE: Readonly<Record<"hp" | "atk" | "xp", Ease>> = { hp: { part: 0.4, until: 20 }, atk: { part: 0.65, until: 20 }, xp: { part: 0.4, until: 20 } };
const eased = ({ part, until }: Ease, strength: number): number => Math.min(1, part + ((1 - part) * (strength - 1)) / (until - 1));
const XP_BONUS_PER_EXTRA_HERO = 0.2;

export interface Fighter {
  cls: ClassId;
  level: number;
  /** Já com a maestria que as peças dão. */
  skills: Partial<Record<SkillId, number>>;
  /** Ataque fixo que as peças somam: arma, orbe e anel. */
  attack: number;
  /** Vida fixa que as outras peças somam. */
  health: number;
  /** Soma dos atributos das peças. */
  stats?: Stats;
  /** Habilidades e passiva escolhidas. Sem elas, valem as duas com que o herói chega. */
  abilities?: Loadout;
  /** Poções que ele bebeu: o dano a mais em um elemento e o golpe a menos de outro. */
  potions?: { attack?: Dose; guard?: Dose };
}
interface Dose { element: Element; part: number }

/** Monstro sem elemento, para comparar formações. */
export const NEUTRAL: Foe = { attack: null, takes: {}, defense: 0, area: 0 };
/** Golpe recebido, conforme o grupo tenha ou não quem protege do elemento. */
export const GUARD = { without: 1.5, with: 0.7 };
/** Dano de quem respira o ar pesado sem elixir. */
export const HEAVY_AIR = 0.8;
/** Cura contínua do Sacerdote por segundo, em relação à força de cura dele. */
const MENDING_PER_SECOND = 0.035;
/** Tetos de cada cura, em parte da vida de quem a recebe: maestria alta não deixa o time imortal. */
export const HEAL_CAPS = { second: 0.02, one: 0.075, all: 0.17, revive: 0.8 };
/** Teto do que a maestria Penetração ignora. */
const PENETRATION_LIMIT = 0.5;
/** A maestria pesa ao quadrado e é a maior parte do dano. O nível entra pela raiz: nunca para de somar, e nunca passa a maestria. */
const BASE_DAMAGE = 27;
const SKILL_WEIGHT = 1 / 16;
const LEVEL_WEIGHT = 15;
/** Quanto maior, menos a maestria segura. A Defesa Elemental vale contra os seis elementos de uma vez, então segura menos: quem escolhe o elemento é a peça. */
const GUARD_SCALE = 7000;
const ELEMENTAL_SCALE = 20_000;
export const CRIT = { chance: 0.05, bonus: 0.5 };
/** O dano base já conta com o crítico que todos têm. */
const BASE_CRIT = 1 + CRIT.chance * CRIT.bonus;

/** Quanto do golpe entra. `pierced`: parte da resistência física que ele ignora; a imunidade não se fura. */
export const matchup = (element: Element, { takes }: Foe, pierced = 0): number => {
  const part = takes[element] ?? 1;
  return element === "fisico" && part > 0 && part < 1 ? 1 - (1 - part) * (1 - pierced) : part;
};

const skillOf = (f: Fighter, id: SkillId): number => f.skills[id] ?? 0;

/** O teto vale aqui também: nenhuma fonte nova o fura por esquecer de passar por `effectsOf`. */
const statOf = (f: Fighter, id: keyof Stats): number => Math.min(STAT_LIMITS[id], f.stats?.[id] ?? 0);
/** Parte da defesa e da resistência física que a maestria Penetração ignora. */
export const penetrationAt = (level: number, skill: number): number => PENETRATION_LIMIT * effectAt(level, skill);
const penetrationOf = (f: Fighter): number => (CLASSES[f.cls].skills.includes("penetration") ? penetrationAt(f.level, skillOf(f, "penetration")) : 0);
/** Parte do dano que passa pela defesa do monstro. Maestria e peças somam, até o teto do atributo. */
const throughDefense = (f: Fighter, foe: Foe): number =>
  1 - foe.defense * (1 - Math.min(STAT_LIMITS.pierce, statOf(f, "pierce") + penetrationOf(f)));

/** Força do golpe antes das peças. */
export const powerAt = (level: number, skill: number): number => BASE_DAMAGE + LEVEL_WEIGHT * Math.sqrt(level) + skill ** 2 * SKILL_WEIGHT;
/** Força do golpe com o ataque das peças. Tudo soma, nada multiplica. */
const forceIn = (f: Fighter, id: SkillId): number => (powerAt(f.level, skillOf(f, id)) + f.attack) * CLASSES[f.cls].damage;
/** Parte do golpe que passa pela maestria de Defesa e pela de Defesa Elemental. Nunca chega a zero. */
export const throughGuard = (skill: number): number => 1 / (1 + skill ** 2 / GUARD_SCALE);
export const throughResistance = (skill: number): number => 1 / (1 + skill ** 2 / ELEMENTAL_SCALE);

/** Parte do golpe que a poção de defesa segura. Ela soma com as peças e obedece ao mesmo teto. */
const wardOf = ({ potions }: Fighter, attack: Element): number => (potions?.guard?.element === attack ? potions.guard.part : 0);
const dressed = (f: Fighter, attack: Element, limit: number): number => Math.min(limit, 1 - (1 - guardAgainst(f.stats ?? {}, attack)) * (1 - wardOf(f, attack)));
/** Parte do golpe físico que passa pela Defesa, pela armadura e pela poção. */
const throughArmor = (f: Fighter, attack: Element | null): number => throughGuard(skillOf(f, "defense")) * (1 - (attack ? dressed(f, attack, ARMOR_LIMIT) : guardAgainst(f.stats ?? {}, attack)));
/** Parte do golpe do elemento que a maestria, as peças e a poção seguram juntas. */
export const elementalDefense = (f: Fighter, attack: ResistId): number =>
  Math.min(ELEMENTAL_LIMIT, 1 - throughResistance(skillOf(f, "resistance")) * (1 - guardAgainst(f.stats ?? {}, attack)) * (1 - wardOf(f, attack)));

/** Dano por segundo que a maestria vale, a base de golpes e habilidades. */
const baseDamage = (f: Fighter, id: SkillId, foe: Foe): number => {
  const { element } = SKILLS[id];
  return element ? (forceIn(f, id) * matchup(element, foe, penetrationOf(f)) * throughDefense(f, foe)) / BASE_CRIT : 0;
};

/** Força de cura que cada nível acima do 100 soma: a vida cresce em linha reta, e a cura só pelo golpe ficaria para trás. */
const HEAL_PER_HIGH_LEVEL = 2;
const HIGH_LEVEL = 100;
const highHealing = (level: number): number => HEAL_PER_HIGH_LEVEL * Math.max(0, level - HIGH_LEVEL);
/** Força de cura: cresce com o nível, a maestria e o ataque das peças, como o dano. Só quem tem a maestria de Luz. */
const healPower = (f: Fighter): number => (CLASSES[f.cls].skills.includes("healing") ? forceIn(f, "healing") + highHealing(f.level) : 0);
/** Cura contínua por segundo do Sacerdote, antes da arma e das peças. */
export const mendingAt = (level: number, skill: number): number => MENDING_PER_SECOND * (powerAt(level, skill) * CLASSES.priest.damage + highHealing(level));

/** Força de golpe com que um efeito chega à metade do máximo: perto de nível 20 e maestria 60. */
const HALF_EFFECT = 320;
/** Parte do máximo de um efeito que começa em quase nada: cresce com o nível e a maestria, como o dano, e nunca chega a 100%. */
export const effectAt = (level: number, skill: number): number => powerAt(level, skill) / (powerAt(level, skill) + HALF_EFFECT);
/** O mesmo para os efeitos que já nascem com metade da força: 57% no começo, 75% no nível 20 com maestria 60, 84% no 100 com 90. */
export const steadyEffectAt = (level: number, skill: number): number => 0.5 + effectAt(level, skill) / 2;

/** O que a passiva vale neste nível e nesta maestria. */
export function passiveAt(id: PassiveId, level: number, skill: number): Partial<PassiveDef> {
  const { lastStand, blessing, manaShield, regen, drain, slow, armorBreak, bossDamage } = PASSIVES[id];
  const slight = effectAt(level, skill), strong = steadyEffectAt(level, skill);
  return {
    ...(lastStand && { lastStand: { ...lastStand, guard: lastStand.guard * strong } }),
    ...(manaShield && { manaShield: { ...manaShield, guard: manaShield.guard * strong } }),
    ...(blessing && { blessing: { damage: blessing.damage * slight, guard: blessing.guard * slight } }),
    ...(drain && { drain: drain * slight }),
    ...(regen && { regen: regen * strong }),
    ...(slow && { slow: slow * strong }),
    ...(armorBreak && { armorBreak: armorBreak * strong }),
    ...(bossDamage && { bossDamage: bossDamage * strong }),
  };
}

/** Uma habilidade pronta para a luta, com a maestria, os atributos e o monstro na conta. */
export interface Power {
  id: AbilityId;
  def: AbilityDef;
  /** O monstro é imune ao elemento dela: o herói guarda para depois. */
  useless: boolean;
  cooldown: number;
  cast: number;
  hit: number;
  splash: number;
  /** Dano de cada segundo depois do acerto. */
  burn: number;
  burnSplash: number;
  /** Quanto os efeitos valem da força cheia. */
  strength: number;
  /** Segundos que ela atordoa e que deixa o herói imune, já com a força. */
  stun: number;
  immune: number;
  /** Vida que a habilidade devolve, a um e a cada um, e a vida com que o caído volta. */
  healOne: number;
  healAll: number;
  revive: number;
}

export function powerIn(f: Fighter, id: AbilityId, foe: Foe = NEUTRAL): Power {
  const def = ABILITIES[id];
  const { hit = 0, splash = 0, burn } = def;
  const base = baseDamage(f, def.skill, foe);
  const healing = healPower(f);
  const strength = steadyEffectAt(f.level, skillOf(f, def.drain ? "lifesteal" : def.skill));
  return {
    id, def, useless: hit > 0 && base === 0,
    cooldown: def.cooldown * (1 - statOf(f, "cooldown")),
    cast: def.cast * (1 - statOf(f, "cast")),
    hit: base * hit, splash: base * splash, burn: base * (burn?.hit ?? 0), burnSplash: base * (burn?.splash ?? 0),
    strength, stun: (def.stun?.seconds ?? 0) * strength, immune: (def.immune ?? 0) * strength,
    healOne: healing * (def.healOne ?? 0), healAll: healing * (def.healAll ?? 0), revive: healing * (def.revive ?? 0),
  };
}
const loadoutOf = (f: Fighter): Loadout => f.abilities ?? startingAbilities(f.cls);
/** Só as que ele lança. A passiva ocupa o lugar, mas não tem recarga. */
export const powersOf = (f: Fighter, foe: Foe = NEUTRAL): Power[] => loadoutOf(f).flatMap((id) => (isPassive(id) ? [] : [powerIn(f, id, foe)]));
const NO_PASSIVE: Partial<PassiveDef> = {};
/** O que a passiva dele faz, se ele a leva, com o nível e a maestria na conta. */
const passiveOf = (f: Fighter): Partial<PassiveDef> => {
  const id = loadoutOf(f).find(isPassive);
  return id ? passiveAt(id, f.level, Math.max(...PASSIVES[id].skills.map((skill) => skillOf(f, skill)))) : NO_PASSIVE;
};

/** Os golpes comuns do herói. */
export interface Rhythm {
  /** Dano de um golpe e segundos entre eles. */
  hit: number;
  every: number;
  crit: number;
  /** Quantas vezes o crítico vale o golpe comum. */
  critPower: number;
}

/** A maestria que ele usa nos golpes: a que mais fere este monstro. */
export const bestSkill = (f: Fighter, foe: Foe = NEUTRAL): SkillId =>
  CLASSES[f.cls].skills.reduce((best, id) => (baseDamage(f, id, foe) > baseDamage(f, best, foe) ? id : best));

export function rhythmOf(f: Fighter, id: SkillId, foe: Foe = NEUTRAL): Rhythm {
  const { speed, hits } = CLASSES[f.cls];
  return {
    hit: (baseDamage(f, id, foe) * hits) / speed,
    every: 1 / (speed * (1 + statOf(f, "attackSpeed"))),
    crit: CRIT.chance + statOf(f, "crit"),
    critPower: 1 + CRIT.bonus + statOf(f, "critDamage"),
  };
}

/** Dano médio por segundo em um alvo, com golpes e habilidades, sem ajuda do grupo nem efeitos. */
export function damage(f: Fighter, foe: Foe = NEUTRAL): number {
  const { hit, every, crit, critPower } = rhythmOf(f, bestSkill(f, foe), foe);
  let busy = 0, spells = 0;
  for (const { useless, cooldown, cast, hit: blow, burn, def } of powersOf(f, foe)) {
    if (useless || def.trigger) continue;
    busy += cast / (cooldown + cast);
    spells += (blow + burn * (def.burn?.seconds ?? 0)) / (cooldown + cast);
  }
  return ((hit / every) * (1 - busy) + spells) * (1 + crit * (critPower - 1));
}
export const life = (f: Fighter): number => (150 + f.level * 15 + f.health) * CLASSES[f.cls].life;

export const byFrontOrder = <T extends { cls: ClassId }>(team: readonly T[]): T[] =>
  [...team].sort((a, b) => FRONT_ORDER.indexOf(a.cls) - FRONT_ORDER.indexOf(b.cls));
export const front = <T extends { cls: ClassId }>(team: readonly T[]): T => byFrontOrder(team)[0];

/** Um herói dentro da luta. */
export interface Striker extends Rhythm {
  cls: ClassId;
  skill: SkillId;
  maxLife: number;
  /** Parte do ataque dos monstros que passa pelas defesas dele. */
  taken: number;
  /** Parte da vida do ferido que ele devolve por segundo, pelo Toque Vampírico. */
  healing: number;
  /** Vida que ele devolve por segundo ao mais ferido, pela maestria de Luz. */
  mending: number;
  /** Bônus de cura e de dreno dos itens, para as habilidades que devolvem vida. */
  care: number;
  /** Quanto o tempo de andar dele vale: `(1 − Velocidade) ÷ passo`. */
  stride: number;
  /** Segundos de caminhada até a próxima luta. Quem leva mais que o da frente chega atrasado. */
  walk: number;
  powers: Power[];
  passive: Partial<PassiveDef>;
}

/** O que o grupo faz contra um tipo de monstro. */
export interface Force {
  /** Na ordem de quem fica na frente. */
  strikers: Striker[];
  /** Parte do ataque em área que chega a quem está atrás. */
  foeArea: number;
  /** Vagas vazias do grupo. O ataque em área que iria para elas pesa na frente. */
  empty: number;
  /** Defesa do monstro. Ele tem menos vida na mesma medida. */
  foeDefense: number;
  /** Sequência de ondas da masmorra. */
  pattern: number;
  curve: Curve;
  boss?: BossKit;
}

const guardOf = (attack: Element | null, has: (cls: ClassId) => boolean): number =>
  attack === null ? 1 : ELEMENT_RULES[attack].guardians.some(has) ? GUARD.with : GUARD.without;

/** Parte da vida por segundo que o Toque Vampírico devolve ao mais ferido, com as peças. */
const healingOf = (f: Fighter): number => (passiveOf(f).drain ?? 0) * (1 + statOf(f, "drain"));

/** O que as passivas do Sacerdote e do Arqueiro mudam para o grupo: dano a mais e parte do ataque que passa. */
export function groupPassives(team: readonly Fighter[]): { bonus: number; taken: number } {
  let bonus = 0, taken = 1;
  for (const f of team) {
    const { blessing, slow = 0, armorBreak = 0 } = passiveOf(f);
    bonus += (blessing?.damage ?? 0) + armorBreak;
    taken *= (1 - (blessing?.guard ?? 0)) * (1 - slow);
  }
  return { bonus: Math.min(DAMAGE_BONUS_LIMIT, bonus), taken };
}

export function forceOf(team: readonly Fighter[], foe: Foe = NEUTRAL, weakened = false): Force {
  const has = (cls: ClassId) => team.some((f) => f.cls === cls);
  const { bonus, taken } = groupPassives(team);
  /** A poção é de um herói e de um elemento, e soma com o que o time dá. */
  const boostOf = ({ potions }: Fighter, id: SkillId): number => {
    const own = potions?.attack && potions.attack.element === SKILLS[id].element ? potions.attack.part : 0;
    return (1 + Math.min(DAMAGE_BONUS_LIMIT, bonus + own)) * (weakened ? HEAVY_AIR : 1);
  };
  const shared = guardOf(foe.attack, has) * taken;
  const { attack } = foe;
  const strikers = team.map((f): Striker => {
    const skill = bestSkill(f, foe);
    const rhythm = rhythmOf(f, skill, foe);
    const stride = (1 - statOf(f, "speed")) / CLASSES[f.cls].pace;
    return {
      ...rhythm, hit: rhythm.hit * boostOf(f, skill),
      stride, walk: REST_SECONDS * stride,
      cls: f.cls, skill, passive: passiveOf(f), maxLife: life(f), healing: healingOf(f), mending: MENDING_PER_SECOND * healPower(f) * (1 + statOf(f, "heal")), care: 1 + statOf(f, f.cls === "warlock" ? "drain" : "heal"),
      powers: powersOf(f, foe).map((power) => {
        const boost = boostOf(f, power.def.skill);
        return { ...power, hit: power.hit * boost, splash: power.splash * boost, burn: power.burn * boost, burnSplash: power.burnSplash * boost };
      }),
      taken: shared * (attack === null || attack === "fisico" ? throughArmor(f, attack) : 1 - elementalDefense(f, attack)),
    };
  });
  return { strikers, foeArea: foe.area, empty: MAX_TEAM - team.length, foeDefense: foe.defense, pattern: foe.pattern ?? 0, curve: foe.curve ?? PLAIN, boss: foe.boss };
}

/** Quem tem defesa tem menos vida, na mesma medida: a força do monstro depende só do andar. */
export function mob(strength: number, defense = 0): { hp: number; atk: number; xp: number; gold: number } {
  return {
    hp: grown(MOB.hp, strength) * eased(NOVICE.hp, strength) * (1 - defense),
    atk: grown(MOB.atk, strength) * eased(NOVICE.atk, strength),
    xp: grown(MOB.xp, strength) * eased(NOVICE.xp, strength),
    gold: grown(MOB.gold, strength),
  };
}

/** Parte do ouro e da XP que entra com 0, 1 e 2 vagas vazias: o jogo é para 3 heróis. */
const PAY_BY_EMPTY = [1, 0.75, 0.5];
export const teamPay = (size: number): number => PAY_BY_EMPTY[MAX_TEAM - size];

/** Fatia da XP do monstro que cada herói da caça recebe. */
export const xpShare = (heroes: number): number => (1 + XP_BONUS_PER_EXTRA_HERO * (heroes - 1)) / heroes;
export const xpToNext = (level: number): number => 50 * level ** 2 - 150 * level + 200;
/** Pontos para sair deste nível de maestria: 10% a mais por nível até o 40, e 15% daí em diante. */
export const skillCost = (skill: number): number =>
  50 * 1.1 ** (Math.min(skill, SKILL_KNEE) - STARTING_SKILL) * 1.15 ** Math.max(0, skill - SKILL_KNEE);
const SKILL_KNEE = 40;
const EARLY_LEVELS = 16;
/** XP ×4,5 no nível 1, caindo até ×1 no nível 16. */
export const earlyXp = (level: number): number => Math.max(1, 4.5 - ((level - 1) * 3.5) / (EARLY_LEVELS - 1));

/** Um monstro da luta. O ataque é por segundo. */
export interface FoeUnit {
  role: Role;
  hp: number;
  atk: number;
}

/** A força é a medida do monstro: o número do andar, ou a curva da masmorra. */
export const PLAIN: Curve = { start: 1, step: 1 };
export const strengthAt = ({ start, step }: Curve, floor: number): number => start + step * (floor - 1);
/** Só quem está começando pega as ondas calmas. */
export const calmAt = ({ start }: Curve, floor: number): boolean => start === PLAIN.start && floor <= CALM_FLOORS;

/** Quem está na etapa `stage` do andar. */
export function foesAt(floor: number, stage: number, { foeDefense, foeArea, pattern, curve, boss }: Pick<Force, "foeDefense" | "foeArea" | "pattern" | "curve" | "boss">): FoeUnit[] {
  const { hp, atk } = mob(strengthAt(curve, floor), foeDefense);
  return waveAt(floor, stage, pattern, foeArea > 0, calmAt(curve, floor)).map((role) => {
    const kit = role === "boss" ? boss : undefined;
    return { role, hp: hp * ROLES[role].hp * (kit?.hp ?? 1), atk: atk * ROLES[role].atk * (kit?.atk ?? 1) };
  });
}

/** Os monstros que o boss chama: filhotes da força do andar. */
export function summonedAt(floor: number, { foeDefense, curve }: Pick<Force, "foeDefense" | "curve">): FoeUnit[] {
  const { hp, atk } = mob(strengthAt(curve, floor), foeDefense);
  return Array.from({ length: SUMMONED }, () => ({ role: "small", hp: hp * ROLES.small.hp, atk: atk * ROLES.small.atk }));
}
