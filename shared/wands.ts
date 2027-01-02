// Armas de treino: a loja vende por ouro, e o herói na vila as gasta para subir uma maestria mais rápido.
import { CLASSES, WAND_IDS, type ClassId, type SkillId, type WandId } from "./catalog.js";
import { skillCost } from "./balance.js";
import { heroOf, RuleError, trainingRate, type GameState, type Hero, type Training } from "./state.js";

export interface WandSize {
  name: string;
  charges: number;
}

/** O preço por carga é igual em todos os tamanhos: quem tem mais ouro não paga menos. Nomes que servem a espada e a arco. */
export const WAND_SIZES: readonly WandSize[] = [
  { name: "Simples", charges: 500 },
  { name: "Durável", charges: 1800 },
  { name: "Grande", charges: 14_400 },
];
/** Ouro por carga. A Defesa Elemental é rara: só o Guerreiro tem, e treinar custa cinco vezes mais. */
const COMMON = 4;
const RARE = 20;
/** Cada vocação treina com a arma dela. */
const WANDS: Readonly<Record<WandId, { name: string; gold: number }>> = {
  attack: { name: "Espada de Treino", gold: COMMON },
  resistance: { name: "Escudo Elemental", gold: RARE },
  healing: { name: "Cetro de Luz", gold: COMMON },
  blessing: { name: "Cetro de Bênção", gold: COMMON },
  fire: { name: "Cajado de Fogo", gold: COMMON },
  lightning: { name: "Cajado de Raio", gold: COMMON },
  ice: { name: "Galho de Gelo", gold: COMMON },
  earth: { name: "Galho de Terra", gold: COMMON },
  dark: { name: "Cajado de Escuridão", gold: COMMON },
  lifesteal: { name: "Cajado de Roubo de Vida", gold: COMMON },
  bow: { name: "Arco de Treino", gold: COMMON },
  holy: { name: "Arco de Luz", gold: COMMON },
  crossbow: { name: "Besta de Treino", gold: COMMON },
  penetration: { name: "Besta de Penetração", gold: COMMON },
};
/** Maestrias que sobem com a arma: a dela e, na espada, também a Defesa. Cada uma recebe os pontos inteiros. */
export const trainedBy = (id: WandId): readonly SkillId[] => (id === "attack" ? ["attack", "defense"] : [id]);
/** Pontos por minuto que a maestria recebe com esta arma em uso. O treino normal vai junto para as maestrias dela, e as outras param. */
export const wandRate = (hero: Hero, id: WandId, skill: SkillId): number =>
  trainedBy(id).includes(skill) ? WAND_POINTS_PER_MINUTE + trainingRate(hero, skill, trainedBy(id)) : 0;
/** Arma que sobe a maestria. */
export const wandOf = (skill: SkillId): WandId => (skill === "defense" ? "attack" : skill);
export const isRare = (id: WandId): boolean => WANDS[id].gold === RARE;
/** Como no Tibia: a Grande dura 8 horas. */
export const SECONDS_PER_CHARGE = 2;
export const POINTS_PER_CHARGE = 20;
export const WAND_POINTS_PER_MINUTE = (POINTS_PER_CHARGE * 60) / SECONDS_PER_CHARGE;
export const MAX_WANDS = 99;
/** Sobra de conta com frações que não vale uma carga. */
const DUST = 1e-6;

export const wandPrice = (id: WandId, size: number): number => WAND_SIZES[size].charges * WANDS[id].gold;
export const trainerName = (id: WandId): string => WANDS[id].name;
export const wandName = (id: WandId, size: number): string => `${WANDS[id].name} ${WAND_SIZES[size].name}`;

/** Cargas que o herói ainda pode gastar com uma arma: a aberta e as guardadas. */
export const chargesOf = (state: Pick<GameState, "wands">, { charges }: Hero, id: WandId): number =>
  (charges[id] ?? 0) + state.wands[id].reduce((sum, count, size) => sum + count * WAND_SIZES[size].charges, 0);

/** Nível a que uma maestria chega com estes pontos. */
export function levelWith({ level, points }: Training, extra: number): number {
  let left = points + extra;
  while (left >= skillCost(level)) left -= skillCost(level++);
  return level;
}

/** As armas que algum herói da conta usa. */
export const trainable = ({ heroes }: Pick<GameState, "heroes">): readonly WandId[] =>
  WAND_IDS.filter((id) => heroes.some(({ cls }) => CLASSES[cls].skills.includes(id)));

export function buyWand(state: GameState, id: WandId, size: number, count: number): number {
  if (!WAND_IDS.includes(id)) throw new RuleError("skill", "Arma de treino desconhecida.");
  if (!trainable(state).includes(id)) throw new RuleError("skill", "Nenhum herói seu treina essa maestria.");
  if (!Number.isInteger(size) || !WAND_SIZES[size]) throw new RuleError("wand", "Tamanho desconhecido.");
  if (!Number.isInteger(count) || count < 1 || count > MAX_WANDS) throw new RuleError("count", `Escolha de 1 a ${MAX_WANDS}.`);
  const gold = wandPrice(id, size) * count;
  if (state.gold < gold) throw new RuleError("gold", "Falta ouro para esta arma de treino.");
  state.gold -= gold;
  state.wands[id][size] += count;
  return gold;
}

/** Escolhe a arma de treino em uso, uma por vez. Ela toma o lugar do foco. Nulo guarda a arma com as cargas que sobraram, e ele treina todas juntas. */
export function setWand(state: GameState, cls: ClassId, id: WandId | null): void {
  const hero = heroOf(state, cls);
  if (id !== null && !(WAND_IDS.includes(id) && CLASSES[hero.cls].skills.includes(id))) throw new RuleError("skill", `${CLASSES[hero.cls].name} não treina com essa arma.`);
  if (id !== null && chargesOf(state, hero, id) <= 0) throw new RuleError("wand", `Compre ${WANDS[id].name} na loja primeiro.`);
  hero.wand = id;
  hero.focus = null;
}

/** Ao acabar a arma em uso: pegar a próxima que o herói tiver, ou voltar a treinar todas juntas. */
export function setNextWand(state: GameState, cls: ClassId, on: boolean): void {
  const hero = heroOf(state, cls);
  if (on === true) hero.nextWand = true;
  else delete hero.nextWand;
}

/** A arma seguinte com cargas, na ordem das maestrias da vocação a partir da que acabou. */
function wandAfter(state: GameState, hero: Hero, id: WandId): WandId | null {
  const all = CLASSES[hero.cls].skills.filter((skill): skill is WandId => wandOf(skill) === skill);
  const from = all.indexOf(id) + 1;
  return [...all.slice(from), ...all.slice(0, from)].find((other) => chargesOf(state, hero, other) > 0) ?? null;
}

/** Tira a menor arma guardada e devolve as cargas dela. */
function openNext(state: GameState, id: WandId): number {
  const stock = state.wands[id];
  const size = stock.findIndex((count) => count > 0);
  if (size < 0) return 0;
  stock[size]--;
  return WAND_SIZES[size].charges;
}

/** Gasta o tempo de treino em cargas da arma em uso e devolve quantas usou. Sem mais nenhuma, entra a próxima ou ela para. */
export function spendCharges(state: GameState, hero: Hero, seconds: number): number {
  const id = hero.wand;
  if (!id) return 0;
  let open = hero.charges[id] ?? 0;
  let left = seconds / SECONDS_PER_CHARGE;
  let used = 0;
  while (left > DUST) {
    if (open <= 0) open = openNext(state, id);
    if (open <= 0) break;
    const now = Math.min(left, open);
    open = open - now < DUST ? 0 : open - now;
    left -= now;
    used += now;
  }
  if (open) hero.charges[id] = open;
  else delete hero.charges[id];
  if (chargesOf(state, hero, id) <= 0) {
    hero.wand = hero.nextWand ? wandAfter(state, hero, id) : null;
    hero.focus = null;
  }
  return used;
}
