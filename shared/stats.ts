// Atributos das peças: o que cada espaço dá, quanto cresce com a raridade, e os tetos.
import { ELEMENTS, placeOf, rankOf, slotOf, SLOTS, TIERS, type Element, type Kind, type Place, type Tier } from "./catalog.js";

export type ResistId = Exclude<Element, "fisico">;
export type StatId = "attackSpeed" | "cooldown" | "cast" | "crit" | "critDamage" | "pierce" | "heal" | "drain" | "armor" | "all" | ResistId | "speed";
/** Efeito de cada atributo, de 0 a 1. */
export type Stats = Partial<Record<StatId, number>>;
/** O que cada fonte dá. Vira efeito em `effectsOf`. */
export type Points = Partial<Record<StatId, number>>;

/** Nenhum nome repete o de uma maestria (SKILLS): os pontos da peça não são níveis de treino. */
export const STATS: Readonly<Record<StatId, { name: string; about: string }>> = {
  attackSpeed: { name: "Velocidade de ataque", about: "Mais golpes por segundo." },
  cooldown: { name: "Recarga", about: "Encurta a espera entre magias." },
  cast: { name: "Lançamento", about: "Encurta o tempo parado lançando." },
  crit: { name: "Crítico", about: "Chance de o golpe ou a habilidade causar mais dano." },
  critDamage: { name: "Dano crítico", about: "Aumenta o dano do crítico, em golpes e habilidades." },
  pierce: { name: "Defesa ignorada", about: "Ignora parte da defesa do monstro." },
  heal: { name: "Cura", about: "Mais vida devolvida." },
  drain: { name: "Dreno", about: "Mais vida roubada." },
  armor: { name: "Armadura", about: "Reduz golpes físicos." },
  all: { name: "Defesa contra os elementos", about: "Reduz golpes dos seis elementos. É rara." },
  fogo: { name: "Defesa contra fogo", about: "Reduz golpes de fogo." },
  gelo: { name: "Defesa contra gelo", about: "Reduz golpes de gelo." },
  raio: { name: "Defesa contra raio", about: "Reduz golpes de raio." },
  terra: { name: "Defesa contra terra", about: "Reduz golpes de terra." },
  luz: { name: "Defesa contra luz", about: "Reduz golpes de luz." },
  trevas: { name: "Defesa contra trevas", about: "Reduz golpes das trevas." },
  speed: { name: "Velocidade", about: "O herói anda mais rápido e chega antes na luta." },
};
export const STAT_IDS = Object.keys(STATS) as StatId[];

/** Máximo de cada atributo, com todas as fontes juntas: nada chega a 100%, fora a velocidade de ataque, que só acelera os golpes.
 * Peças, poções e prédios dão pontos, e `effectsOf` chega perto do máximo aos poucos: sempre há o que ganhar. */
export const ARMOR_LIMIT = 0.6;
/** Vale também para a maestria Defesa Elemental somada às peças. */
export const ELEMENTAL_LIMIT = 0.7;
export const STAT_LIMITS: Readonly<Record<StatId, number>> = {
  attackSpeed: 1.8, cooldown: 0.5, cast: 0.5, crit: 0.3, critDamage: 0.5, pierce: 0.6, heal: 0.5, drain: 0.5, speed: 0.5, armor: ARMOR_LIMIT,
  all: ELEMENTAL_LIMIT, fogo: ELEMENTAL_LIMIT, gelo: ELEMENTAL_LIMIT, raio: ELEMENTAL_LIMIT, terra: ELEMENTAL_LIMIT, luz: ELEMENTAL_LIMIT, trevas: ELEMENTAL_LIMIT,
};
export const isElemental = (id: StatId): boolean => id === "all" || id in ELEMENTS;
/** Bônus de dano somam entre si, nunca se multiplicam. */
export const DAMAGE_BONUS_LIMIT = 0.5;

/** Pontos de cada espaço com qualidade 1, de qualquer nível, na ordem de SLOTS. A raridade os multiplica: ver `QUALITY`.
 * Contra os seis elementos, só o acessório. A defesa contra um elemento vem de `ELEMENT_GUARDS`. */
const SLOT_STATS: readonly Points[] = [
  { attackSpeed: 12, pierce: 11 },
  { armor: 29 },
  { crit: 8, armor: 12 },
  { armor: 22 },
  { cast: 20, heal: 12 },
  { cooldown: 7, armor: 4 },
  { armor: 10 },
  { cast: 26, crit: 15 },
  { cooldown: 12, armor: 4 },
  { armor: 10 },
  { cooldown: 12, cast: 16 },
  { cooldown: 12, armor: 4 },
  { armor: 10 },
  { cooldown: 9, drain: 14 },
  { cooldown: 13, cast: 12, armor: 4 },
  { armor: 10 },
  { attackSpeed: 36, crit: 17 },
  { attackSpeed: 8, crit: 10, armor: 6, speed: 15 },
  { attackSpeed: 10, armor: 14 },
  { pierce: 21, critDamage: 24 },
  { crit: 15, armor: 6, speed: 15 },
  { pierce: 9, armor: 14 },
  { armor: 14 },
  { armor: 7, speed: 30 },
  { pierce: 9, crit: 14 },
  { all: 9 },
  { armor: 6 },
  { armor: 6, cast: 8, speed: 30 },
  { cast: 12, cooldown: 10 },
  { all: 8 },
  { heal: 14, cooldown: 9 },
  { armor: 7 },
  { armor: 5, cast: 17, speed: 30 },
  { cast: 17, cooldown: 14 },
  { all: 8 },
  { cooldown: 14, crit: 15 },
  { armor: 6 },
  { armor: 6, speed: 60 },
  { cooldown: 16, cast: 14 },
  { all: 8, speed: 30 },
  { cast: 10, crit: 15 },
  { armor: 7 },
  { armor: 5, cast: 12, speed: 30 },
  { cooldown: 12, cast: 16 },
  { all: 8 },
  { drain: 12, crit: 22 },
  { armor: 8 },
  { armor: 7, speed: 75 },
  { attackSpeed: 14, crit: 13 },
  { attackSpeed: 12, all: 8 },
  { armor: 8 },
  { armor: 7, speed: 75 },
  { pierce: 13, crit: 15 },
  { critDamage: 16, all: 8 },
];

/** Elemento que a armadura guarda, do primeiro nível de item em diante. Depois do sexto, recomeça.
 * Na ordem das masmorras: a armadura de cada nível serve contra uma masmorra da mesma faixa. */
const GUARD_CYCLE: readonly ResistId[] = ["trevas", "gelo", "terra", "fogo", "raio", "luz"];
/** Pontos contra o elemento da peça, com qualidade 1, e quantos passos ela está à frente da armadura: no mesmo nível, cada peça guarda um. */
const ELEMENT_GUARDS: Readonly<Partial<Record<Place, { points: number; ahead: number }>>> = {
  armor: { points: 24, ahead: 0 }, off: { points: 20, ahead: 1 }, legs: { points: 16, ahead: 3 },
};
/** A mão de fora só guarda no Guerreiro: a dos outros é um orbe de dano. */
const elementGuard = (kind: Kind) => {
  const place = placeOf(slotOf(kind));
  return place === "off" && SLOTS[slotOf(kind)].cls !== "warrior" ? undefined : ELEMENT_GUARDS[place];
};
/** O elemento contra o qual a peça protege. Muda com o nível do item, para valer a pena trocar de peça conforme a masmorra. */
export function guardedBy(kind: Kind): ResistId | null {
  const guard = elementGuard(kind);
  return guard ? GUARD_CYCLE[(rankOf(kind) + guard.ahead) % GUARD_CYCLE.length] : null;
}

/** Quantas vezes os pontos do espaço a peça dá, por raridade. Do Mítico em diante o salto é maior. O nível do item não entra: ele já vale no ataque e na vida, que são fixos.
 * Assim a porcentagem não dispara quando houver itens de nível 200, 500 ou 1000. */
const QUALITY = [0.2, 0.3, 0.42, 0.56, 0.85, 1.1, 1.33];
export const quality = (tier: Tier): number => QUALITY[tier];

/** Os pontos da peça. */
export function statsOf(kind: Kind, tier: Tier): Readonly<Points> {
  return (KNOWN_STATS[kind * TIERS.length + tier] ??= countStats(kind, tier));
}
/** Uma conta por peça e raridade: a luta pergunta por elas milhares de vezes por hora simulada. */
const KNOWN_STATS: Readonly<Points>[] = [];
function countStats(kind: Kind, tier: Tier): Points {
  const part = quality(tier);
  const element = guardedBy(kind);
  const full: Points = { ...SLOT_STATS[slotOf(kind)], ...(element && { [element]: elementGuard(kind)!.points }) };
  return Object.fromEntries(Object.entries(full).map(([id, most]) => [id, most * part]));
}

/** Cada nível de refino soma 1% ao ataque, à vida e aos pontos da peça. A maestria não muda. */
const REFINE_BONUS = 0.01;
export const refined = (plus = 0): number => 1 + plus * REFINE_BONUS;
/** Os pontos da peça com o refino. */
export const wornStats = ({ kind, tier, plus }: { kind: Kind; tier: Tier; plus?: number }): Readonly<Points> =>
  plus ? Object.fromEntries(Object.entries(statsOf(kind, tier)).map(([id, points]) => [id, points * refined(plus)])) : statsOf(kind, tier);

/** Pontos que valem metade do máximo. A velocidade de ataque rende devagar: com poucos pontos ela é pequena, e as peças raras a fazem. */
const HALF_EFFECT_POINTS = 60;
const HALF_ATTACK_SPEED_POINTS = 150;
const halfPoints = (id: StatId): number => (id === "attackSpeed" ? HALF_ATTACK_SPEED_POINTS : HALF_EFFECT_POINTS);
const effectOf = (id: StatId, points: number): number => (STAT_LIMITS[id] * points) / (points + halfPoints(id));

/** Soma os pontos de todas as fontes e diz quanto eles valem. A defesa contra os elementos conta junto com a de cada um. */
export function effectsOf(sources: readonly Points[]): Stats {
  const sum: Points = {};
  for (const points of sources) for (const [id, value] of Object.entries(points) as [StatId, number][]) sum[id] = (sum[id] ?? 0) + value;
  return Object.fromEntries((Object.entries(sum) as [StatId, number][]).map(([id, points]) => [id, effectOf(id, points + (id in ELEMENTS ? sum.all ?? 0 : 0))]));
}

/** Parte do golpe que as peças seguram. */
export const guardAgainst = (stats: Stats, attack: Element | null): number =>
  attack === null || attack === "fisico" ? Math.min(ARMOR_LIMIT, stats.armor ?? 0) : Math.min(ELEMENTAL_LIMIT, stats[attack] ?? stats.all ?? 0);
