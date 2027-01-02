// Habilidades dos heróis: quatro por vocação, mais a passiva dela (passives.ts). Cada herói leva duas das cinco para a luta.
// Só as do Sacerdote fortalecem o time: as dos outros valem para quem as usa.
// O dano é medido em segundos: 5 vale cinco segundos de tudo o que a maestria do herói causa.
import { CLASS_IDS, type ClassId, type SkillId } from "./catalog.js";
import { PASSIVES, type PassiveId } from "./passives.js";

export type AbilityId =
  | "whirl" | "ironAura" | "warAura" | "bulwark"
  | "judgment" | "mending" | "lightTouch" | "aegis" | "resurrection"
  | "meteor" | "thunderbolt" | "combustion" | "chain"
  | "iceLances" | "spikes" | "blizzard" | "quake"
  | "siphon" | "plague" | "weakness" | "bloodPact"
  | "arrowRain" | "lightArrow" | "elvenFlash" | "rapidFire"
  | "piercing" | "explosive" | "finisher" | "stunBolt";

/** Quando o herói usa a habilidade pronta. Sem gatilho, assim que ela recarrega. */
export type Trigger =
  /** A vida dele está abaixo da metade. */
  | "hurt"
  /** Alguém do time está abaixo de 70% da vida. */
  | "wounded"
  /** Alguém do time perdeu vida, qualquer quanto. */
  | "scratched"
  /** Alguém do time caiu. */
  | "fallen"
  /** A vida dele está acima da metade. */
  | "healthy";
export const TRIGGER_LIFE = { hurt: 0.5, wounded: 0.7, healthy: 0.5 };

/** Força (de 0 a 1) e duração de um efeito. A força cheia só vem com nível e maestria altos: ver `steadyEffectAt`. */
interface Lasting { part: number; seconds: number }

export interface AbilityDef {
  name: string;
  about: string;
  cls: ClassId;
  /** Maestria que a fortalece e dá o elemento dela. Toda maestria tem pelo menos duas escolhas do herói, e uma causa dano. */
  skill: SkillId;
  /** Segundos entre um uso e outro, e parado lançando. */
  cooldown: number;
  cast: number;
  /** Começa a ser lançada de longe, ainda na caminhada até a onda. */
  far?: boolean;
  trigger?: Trigger;
  /** Pega a onda inteira, por bem menos dano. Sem isto, a área é só o grupo do alvo: os de perto ou os de longe. */
  wide?: boolean;
  /** Dano no alvo e em cada um dos outros que ela alcança. */
  hit?: number;
  splash?: number;
  /** Quantas vezes o dano vale mais em quem está com pouca vida. */
  execute?: { below: number; times: number };
  /** Dano por segundo no alvo e nos outros, depois do acerto. */
  burn?: { hit: number; splash: number; seconds: number };
  /** Segundos sem atacar, com a força cheia. No chefe, a metade. `all`: todos os que ela alcança. */
  stun?: { seconds: number; all: boolean };
  /** Os monstros atacam menos. Duas ao mesmo tempo não somam: vale a mais forte. */
  slow?: Lasting;
  /** O time inteiro recebe menos dano. */
  teamGuard?: Lasting;
  /** Só para ele: menos dano recebido, mais dano, golpes mais rápidos, e segundos sem sofrer nada, com a força cheia. */
  ownGuard?: Lasting;
  ownDamage?: Lasting;
  ownHaste?: Lasting;
  immune?: number;
  /** Parte da vida devolvida: a todos, ao mais ferido, ou a quem caiu e se levanta. */
  healAll?: number;
  healOne?: number;
  /** Age no instante do gatilho, mesmo lançando outra magia, sem interrompê-la. */
  instant?: boolean;
  /** Parte da vida de cada um do time que ela devolve. */
  drain?: number;
  revive?: number;
  /** Parte da própria vida que ele paga. */
  cost?: number;
}

export const ABILITIES: Readonly<Record<AbilityId, AbilityDef>> = {
  whirl: { name: "Corte Giratório", about: "Gira a espada e corta o alvo e quem está junto dele.", cls: "warrior", skill: "attack", cooldown: 8, cast: 0, hit: 1.75, splash: 1.05 },
  ironAura: { name: "Aura de Ferro", about: "Ele recebe muito menos dano.", cls: "warrior", skill: "defense", cooldown: 22, cast: 0, ownGuard: { part: 0.45, seconds: 8 } },
  warAura: { name: "Aura de Guerra", about: "Ele causa muito mais dano.", cls: "warrior", skill: "attack", cooldown: 21, cast: 0, ownDamage: { part: 0.9, seconds: 8 } },
  bulwark: { name: "Muralha Viva", about: "Com menos de metade da vida, fica imune a tudo.", cls: "warrior", skill: "resistance", cooldown: 52, cast: 0, trigger: "hurt", immune: 5.6 },

  judgment: { name: "Julgamento", about: "Uma coluna de luz cai sobre o alvo.", cls: "priest", skill: "healing", cooldown: 6, cast: 1, hit: 7.8 },
  mending: { name: "Luz Curativa", about: "Cura o time inteiro quando alguém está ferido.", cls: "priest", skill: "healing", cooldown: 15, cast: 0, trigger: "wounded", healAll: 0.55 },
  aegis: { name: "Égide Sagrada", about: "Um escudo de luz protege o time inteiro.", cls: "priest", skill: "blessing", cooldown: 27, cast: 0.5, teamGuard: { part: 0.6, seconds: 6 } },
  resurrection: { name: "Ressurreição", about: "Levanta um herói que caiu.", cls: "priest", skill: "healing", cooldown: 115, cast: 2, trigger: "fallen", revive: 1.5 },

  meteor: { name: "Meteoro", about: "Demora a lançar, mas começa de longe. Esmaga o alvo e quem está junto dele.", cls: "mage", skill: "fire", cooldown: 18, cast: 3, far: true, hit: 8.8, splash: 5.94 },
  thunderbolt: { name: "Relâmpago", about: "Um raio forte em um alvo só.", cls: "mage", skill: "lightning", cooldown: 8, cast: 1.2, hit: 6.2, splash: 1.32 },
  combustion: { name: "Combustão", about: "Bate pouco, mas deixa o grupo do alvo queimando.", cls: "mage", skill: "fire", cooldown: 12, cast: 1, hit: 1.2, splash: 0.77, burn: { hit: 1.3, splash: 0.94, seconds: 6 } },
  chain: { name: "Corrente de Raios", about: "O raio salta por todos os monstros, de perto e de longe.", cls: "mage", skill: "lightning", cooldown: 10, cast: 0.8, wide: true, hit: 2.2, splash: 1.5 },

  iceLances: { name: "Lanças de Gelo", about: "Estacas de gelo atravessam o alvo.", cls: "druid", skill: "ice", cooldown: 8, cast: 1.2, hit: 5.6, splash: 1.1 },
  spikes: { name: "Espinhos de Pedra", about: "O chão se abre sob o alvo e quem está junto dele.", cls: "druid", skill: "earth", cooldown: 13, cast: 2, hit: 6.6, splash: 4.29 },
  blizzard: { name: "Nevasca", about: "Fere a onda inteira, de perto e de longe, e a deixa lenta.", cls: "druid", skill: "ice", cooldown: 16, cast: 1.5, wide: true, hit: 2, splash: 1.2, slow: { part: 0.4, seconds: 6 } },
  quake: { name: "Terremoto", about: "Atordoa o alvo e quem está junto dele. Atordoado não ataca.", cls: "druid", skill: "earth", cooldown: 20, cast: 1.5, hit: 3.8, splash: 2.42, stun: { seconds: 4.6, all: true } },

  siphon: { name: "Dreno Sombrio", about: "Fere o grupo do alvo e devolve vida ao time inteiro.", cls: "warlock", skill: "lifesteal", cooldown: 12, cast: 1, hit: 3.9, splash: 2.2, drain: 0.05 },
  plague: { name: "Praga", about: "Uma doença consome aos poucos o alvo e quem está junto dele.", cls: "warlock", skill: "dark", cooldown: 14, cast: 1, hit: 2.6, splash: 1.98, burn: { hit: 1.75, splash: 1.21, seconds: 4 } },
  weakness: { name: "Maldição da Fraqueza", about: "A onda inteira, de perto e de longe, bate mais fraco.", cls: "warlock", skill: "dark", cooldown: 17, cast: 1, wide: true, hit: 1.9, splash: 1, slow: { part: 0.4, seconds: 7 } },
  bloodPact: { name: "Pacto de Sangue", about: "Paga com a própria vida para causar muito mais dano.", cls: "warlock", skill: "dark", cooldown: 21, cast: 0, trigger: "healthy", cost: 0.04, ownDamage: { part: 2.4, seconds: 8 } },

  arrowRain: { name: "Chuva de Flechas", about: "Flechas caem sobre o alvo e quem está junto dele.", cls: "archer", skill: "bow", cooldown: 13, cast: 0.8, hit: 3.3, splash: 2.81 },
  lightArrow: { name: "Flecha de Luz", about: "Magia dos elfos: um tiro de luz em um alvo.", cls: "archer", skill: "holy", cooldown: 9, cast: 0.8, hit: 3.8, splash: 0.55 },
  elvenFlash: { name: "Clarão Élfico", about: "A luz explode e fere a onda inteira, de perto e de longe.", cls: "archer", skill: "holy", cooldown: 13, cast: 0.8, wide: true, hit: 2.6, splash: 1.7 },
  rapidFire: { name: "Rajada Élfica", about: "Atira mais rápido por um tempo.", cls: "archer", skill: "bow", cooldown: 17, cast: 0, ownHaste: { part: 0.8, seconds: 10 } },

  piercing: { name: "Tiro Perfurante", about: "O virote atravessa o alvo e a onda inteira.", cls: "arbalist", skill: "penetration", cooldown: 10, cast: 1.2, wide: true, hit: 3.7, splash: 1.1 },
  explosive: { name: "Virote Explosivo", about: "Estoura no alvo e fere quem está junto dele.", cls: "arbalist", skill: "crossbow", cooldown: 13, cast: 1, hit: 3.05, splash: 2.05 },
  finisher: { name: "Tiro de Misericórdia", about: "Fere muito mais quem está com pouca vida.", cls: "arbalist", skill: "penetration", cooldown: 9, cast: 0.8, hit: 2.5, execute: { below: 0.4, times: 2.5 } },
  stunBolt: { name: "Virote Atordoante", about: "Fere e atordoa o alvo. Atordoado não ataca.", cls: "arbalist", skill: "crossbow", cooldown: 14, cast: 0.8, hit: 2.45, stun: { seconds: 4.4, all: false } },

  // No fim, para as duas iniciais da Sacerdote não mudarem.
  lightTouch: { name: "Toque de Luz", about: "Cura na hora quem apanhou, primeiro o da frente.", cls: "priest", skill: "healing", cooldown: 5, cast: 0, trigger: "scratched", instant: true, healOne: 0.25 },
};

/** O que ocupa um lugar do herói: habilidade ou passiva. */
export type ChoiceId = AbilityId | PassiveId;
export const isPassive = (id: ChoiceId): id is PassiveId => Object.hasOwn(PASSIVES, id);
export const choiceInfo = (id: ChoiceId): { name: string; about: string } => (isPassive(id) ? PASSIVES[id] : ABILITIES[id]);
/** Quantas o herói leva para a luta, contando a passiva. */
export const ABILITY_SLOTS = 2;
export type Loadout = readonly ChoiceId[];
const ALL = Object.keys(ABILITIES) as AbilityId[];
const OF_CLASS = Object.fromEntries(CLASS_IDS.map((cls) => [cls, ALL.filter((id) => ABILITIES[id].cls === cls)])) as unknown as Record<ClassId, readonly AbilityId[]>;
export const abilitiesOf = (cls: ClassId): readonly AbilityId[] => OF_CLASS[cls];
const CHOICES = Object.fromEntries(CLASS_IDS.map((cls) => [cls, [...OF_CLASS[cls], ...(Object.keys(PASSIVES) as PassiveId[]).filter((id) => PASSIVES[id].cls === cls)]])) as unknown as Record<ClassId, readonly ChoiceId[]>;
/** As habilidades (quatro; a Sacerdote tem cinco) e a passiva. */
export const choicesOf = (cls: ClassId): readonly ChoiceId[] => CHOICES[cls];
const STARTING = Object.fromEntries(CLASS_IDS.map((cls) => [cls, OF_CLASS[cls].slice(0, ABILITY_SLOTS)])) as unknown as Record<ClassId, readonly AbilityId[]>;
/** As duas com que o herói chega. A passiva ele escolhe depois. */
export const startingAbilities = (cls: ClassId): readonly AbilityId[] => STARTING[cls];
