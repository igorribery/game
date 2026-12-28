// Fórmulas de combate e evolução. Funções puras, usadas pelo servidor e pela tela.
import { CLASSES, ELEMENT_RULES, FRONT_ORDER, MAX_TEAM, SKILLS, type ClassId, type Curve, type Element, type Foe, type SkillId } from "./catalog.js";
import { ABILITIES, isPassive, startingAbilities, type AbilityDef, type AbilityId, type Loadout } from "./abilities.js";
import { PASSIVES, type PassiveDef } from "./passives.js";
import { CALM_FLOORS, ROLES, waveAt, type Role } from "./waves.js";
import { DAMAGE_BONUS_LIMIT, ELEMENTAL_LIMIT, guardAgainst, STAT_LIMITS, type ResistId, type Stats } from "./stats.js";

/** Caminhada até a próxima luta de quem tem passo 1 e nenhuma Velocidade. */
export const REST_SECONDS = 3;
export const STARTING_SKILL = 10;
export const MOB_GROWTH = 1.065;
const GOLD_GROWTH = 1.04;
const MOB_FLOOR_1 = { hp: 143, atk: 0.72, xp: 1.12, gold: 1 };
const XP_BONUS_PER_EXTRA_HERO = 0.2;

export interface Fighter {
  cls: ClassId;
  level: number;
  skills: Partial<Record<SkillId, number>>;
  /** Média dos multiplicadores das peças de dano: arma, orbe e anel. */
  weapon: number;
  /** Média dos multiplicadores das outras peças. */
  armor: number;
  /** Soma dos atributos das peças. */
  stats?: Stats;
  /** Habilidades e passiva escolhidas. Sem elas, valem as duas com que o herói chega. */
  abilities?: Loadout;
}

/** Monstro sem elemento, para comparar formações. */
export const NEUTRAL: Foe = { attack: null, takes: {}, defense: 0, area: 0 };
/** Golpe recebido, conforme o grupo tenha ou não quem protege do elemento. */
export const GUARD = { without: 1.5, with: 0.7 };
/** Dano de quem respira o ar pesado sem elixir. */
export const HEAVY_AIR = 0.5;
/** Teto da cura por segundo. A maestria chega perto dele aos poucos, sem passar. */
const HEALING_LIMIT = 0.02;
/** Teto do que a maestria Penetração ignora. Metade dele sai na 60. */
const PENETRATION_LIMIT = 0.5;
const HALF_EFFECT_SKILL = 60;
/** A skill pesa ao quadrado: ela, e não o nível, é a maior parte do dano. */
const BASE_DAMAGE = 27;
const SKILL_WEIGHT = 1 / 16;
/** Quanto maior, menos a Defesa e a Defesa Elemental seguram. */
const GUARD_SCALE = 7000;
export const CRIT = { chance: 0.05, bonus: 0.5 };
/** O dano base já conta com o crítico que todos têm. */
const BASE_CRIT = 1 + CRIT.chance * CRIT.bonus;

/** Parte do efeito máximo: metade na skill 60, dois terços na 120. */
export const reach = (skill: number): number => skill / (skill + HALF_EFFECT_SKILL);
/** Quanto do golpe entra. `pierced`: parte da resistência física que ele ignora. */
export const matchup = (element: Element, { takes }: Foe, pierced = 0): number => {
  const part = takes[element] ?? 1;
  return element === "fisico" && part < 1 ? 1 - (1 - part) * (1 - pierced) : part;
};

const skillOf = (f: Fighter, id: SkillId): number => f.skills[id] ?? 0;

/** O teto vale aqui também: nenhuma fonte nova o fura por esquecer de passar por `effectsOf`. */
const statOf = (f: Fighter, id: keyof Stats): number => Math.min(STAT_LIMITS[id], f.stats?.[id] ?? 0);
/** Parte da defesa e da resistência física que a maestria Penetração ignora. */
export const penetrationAt = (skill: number): number => PENETRATION_LIMIT * reach(skill);
/** Parte do dano que passa pela defesa do monstro. Maestria e peças somam, até o teto do atributo. */
const throughDefense = (f: Fighter, foe: Foe): number =>
  1 - foe.defense * (1 - Math.min(STAT_LIMITS.pierce, statOf(f, "pierce") + penetrationAt(skillOf(f, "penetration"))));

/** Força do golpe antes da arma. */
export const powerAt = (level: number, skill: number): number => BASE_DAMAGE + level + skill ** 2 * SKILL_WEIGHT;
/** Parte do golpe que passa pela Defesa ou pela Defesa Elemental. Nunca chega a zero. */
export const throughGuard = (skill: number): number => 1 / (1 + skill ** 2 / GUARD_SCALE);

/** Parte do golpe físico que passa pela Defesa e pela armadura. */
const throughArmor = (f: Fighter, attack: Element | null): number => throughGuard(skillOf(f, "defense")) * (1 - guardAgainst(f.stats ?? {}, attack));
/** Parte do golpe do elemento que a maestria e as peças seguram juntas. */
export const elementalDefense = (f: Fighter, attack: ResistId): number =>
  Math.min(ELEMENTAL_LIMIT, 1 - throughGuard(skillOf(f, "resistance")) * (1 - guardAgainst(f.stats ?? {}, attack)));

/** Dano por segundo que a maestria vale, a base de golpes e habilidades. */
const baseDamage = (f: Fighter, id: SkillId, foe: Foe): number => {
  const { element } = SKILLS[id];
  return element ? (powerAt(f.level, skillOf(f, id)) * f.weapon * CLASSES[f.cls].damage * matchup(element, foe, penetrationAt(skillOf(f, "penetration"))) * throughDefense(f, foe)) / BASE_CRIT : 0;
};

/** Parte da força cheia de um efeito que não é dano: 57% na maestria 10, 75% na 60, 83% na 120. */
export const strengthOf = (skill: number): number => 0.5 + reach(skill) / 2;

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
  /** Quanto os efeitos e a cura valem da força cheia. */
  strength: number;
}

export function powerIn(f: Fighter, id: AbilityId, foe: Foe = NEUTRAL): Power {
  const def = ABILITIES[id];
  const { hit = 0, splash = 0, burn } = def;
  const base = baseDamage(f, def.skill, foe);
  return {
    id, def, useless: hit > 0 && base === 0,
    cooldown: def.cooldown * (1 - statOf(f, "cooldown")),
    cast: def.cast * (1 - statOf(f, "cast")),
    hit: base * hit, splash: base * splash, burn: base * (burn?.hit ?? 0), burnSplash: base * (burn?.splash ?? 0),
    strength: strengthOf(skillOf(f, def.drain ? "lifesteal" : def.skill)),
  };
}
const loadoutOf = (f: Fighter): Loadout => f.abilities ?? startingAbilities(f.cls);
/** Só as que ele lança. A passiva ocupa o lugar, mas não tem recarga. */
export const powersOf = (f: Fighter, foe: Foe = NEUTRAL): Power[] => loadoutOf(f).flatMap((id) => (isPassive(id) ? [] : [powerIn(f, id, foe)]));
const NO_PASSIVE: Partial<PassiveDef> = {};
/** O que a passiva dele faz, se ele a leva. */
const passiveOf = (f: Fighter): Partial<PassiveDef> => {
  const id = loadoutOf(f).find(isPassive);
  return id ? PASSIVES[id] : NO_PASSIVE;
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
export const life = (f: Fighter): number => (150 + f.level * 15) * f.armor * CLASSES[f.cls].life;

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
  /** Parte da vida do ferido que ele devolve por segundo. */
  healing: number;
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
}

const guardOf = (attack: Element | null, has: (cls: ClassId) => boolean): number =>
  attack === null ? 1 : has(ELEMENT_RULES[attack].guardian) ? GUARD.with : GUARD.without;

/** Parte da vida por segundo que o Toque Vampírico devolve ao mais ferido, sem peças. */
export const drainAt = (skill: number): number => (PASSIVES.vampiricTouch.drain ?? 0) * reach(skill);
const healingOf = (f: Fighter): number => (passiveOf(f).drain ? drainAt(skillOf(f, "lifesteal")) : 0) * (1 + statOf(f, "drain")) + HEALING_LIMIT * reach(skillOf(f, "healing")) * (1 + statOf(f, "heal"));

/** O que as passivas do Sacerdote e do Arqueiro mudam para o grupo: dano a mais e parte do ataque que passa. */
export function groupPassives(team: readonly Fighter[]): { bonus: number; taken: number } {
  let bonus = 0, taken = 1;
  for (const f of team) {
    const { blessing, slow = 0, armorBreak = 0 } = passiveOf(f);
    const blessed = reach(skillOf(f, "blessing"));
    bonus += (blessing?.damage ?? 0) * blessed + armorBreak;
    taken *= (1 - (blessing?.guard ?? 0) * blessed) * (1 - slow);
  }
  return { bonus: Math.min(DAMAGE_BONUS_LIMIT, bonus), taken };
}

export function forceOf(team: readonly Fighter[], foe: Foe = NEUTRAL, weakened = false): Force {
  const has = (cls: ClassId) => team.some((f) => f.cls === cls);
  const { bonus, taken } = groupPassives(team);
  const boost = (1 + bonus) * (weakened ? HEAVY_AIR : 1);
  const shared = guardOf(foe.attack, has) * taken;
  const { attack } = foe;
  const strikers = byFrontOrder(team).map((f): Striker => {
    const skill = bestSkill(f, foe);
    const rhythm = rhythmOf(f, skill, foe);
    const stride = (1 - statOf(f, "speed")) / CLASSES[f.cls].pace;
    return {
      ...rhythm, hit: rhythm.hit * boost,
      stride, walk: REST_SECONDS * stride,
      cls: f.cls, skill, passive: passiveOf(f), maxLife: life(f), healing: healingOf(f), care: 1 + statOf(f, f.cls === "warlock" ? "drain" : "heal"),
      powers: powersOf(f, foe).map((power) => ({ ...power, hit: power.hit * boost, splash: power.splash * boost, burn: power.burn * boost, burnSplash: power.burnSplash * boost })),
      taken: shared * (attack === null || attack === "fisico" ? throughArmor(f, attack) : 1 - elementalDefense(f, attack)),
    };
  });
  return { strikers, foeArea: foe.area, empty: MAX_TEAM - team.length, foeDefense: foe.defense, pattern: foe.pattern ?? 0, curve: foe.curve ?? PLAIN };
}

/** Quem tem defesa tem menos vida, na mesma medida: a força do monstro depende só do andar. */
export function mob(floor: number, defense = 0): { hp: number; atk: number; xp: number; gold: number } {
  const growth = MOB_GROWTH ** (floor - 1);
  return {
    hp: MOB_FLOOR_1.hp * growth * (1 - defense),
    atk: MOB_FLOOR_1.atk * growth,
    xp: MOB_FLOOR_1.xp * growth,
    gold: MOB_FLOOR_1.gold * GOLD_GROWTH ** (floor - 1),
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
const EARLY_LEVELS = 20;
/** XP ×5,5 no nível 1, caindo até ×1 no nível 20. */
export const earlyXp = (level: number): number => Math.max(1, 5.5 - ((level - 1) * 4.5) / (EARLY_LEVELS - 1));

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
export function foesAt(floor: number, stage: number, { foeDefense, foeArea, pattern, curve }: Pick<Force, "foeDefense" | "foeArea" | "pattern" | "curve">): FoeUnit[] {
  const { hp, atk } = mob(strengthAt(curve, floor), foeDefense);
  return waveAt(floor, stage, pattern, foeArea > 0, calmAt(curve, floor)).map((role) => ({ role, hp: hp * ROLES[role].hp, atk: atk * ROLES[role].atk }));
}
