// Traz jogos gravados em versões antigas para o formato atual.
import { CLASS_IDS, CLASSES, ITEM_LEVELS, kindOf, ORB, PIECES, PLACE_IDS, placeOf, rankOf, slotAt, slotOf, SLOTS, TIERS, type ClassId, type Kind, type Place, type Rank, type SkillId, type Slot, type Tier, type WandId } from "./catalog.js";
import { isPassive, startingAbilities, type ChoiceId } from "./abilities.js";
import { mob, STARTING_SKILL } from "./balance.js";
import { BOSSES, DIFFICULTIES, LORD, type BossId, type Difficulty } from "./bosses.js";
import { newBuildings } from "./buildings.js";
import { FLOORS, huntById, HUNTS, powerOn } from "./dungeons.js";
import { familiesOf, materialOf, type Family, type MaterialId } from "./materials.js";
import { bestLevel, addHero, brewSeedOf, emptyItems, newHunt, openFloor, noMaterials, noWands, type GameState } from "./state.js";
import { HORN_FROM_GRADE, learn, PIECE_RECIPES } from "./work.js";

/** O trabalho do rei até a versão 21: uma fila por lugar. */
const oldWork = (clock: number) => ({
  place: "forge", queues: { forge: [], alchemy: [] }, elapsed: { forge: 0, alchemy: 0 }, skills: { forge: { level: 1, points: 0 }, alchemy: { level: 1, points: 0 } }, clock,
});

/** Até a versão 4 havia uma peça por espaço, sem nível, com estes multiplicadores por raridade. */
const OLD_POWER = [1, 1.4, 2, 3, 4.5, 7, 11];
/** E estes por nível, até o ataque e a vida das peças virarem valores fixos. */
const OLD_LEVEL_POWER = [1, 1.15, 1.35, 1.6, 1.9, 2.25, 2.7];
const emptyStacks = (): number[][] => SLOTS.map(() => TIERS.map(() => 0));

/** Versão 1: uma skill por herói, e o Arqueiro se chamava "paladin" por dentro. */
function fromVersion1(old: any): any {
  const rename = (cls: string) => (cls === "paladin" ? "archer" : cls) as ClassId;
  const chest = old.chest && { ...old.chest, levels: Object.fromEntries(Object.entries(old.chest.levels).map(([cls, gained]) => [rename(cls), gained])) };
  const heroes = old.heroes.map(({ skill, skillPoints, ...hero }: any) => {
    const cls = rename(hero.cls);
    const skills = Object.fromEntries(CLASSES[cls].skills.map((id) => [id, { level: skill, points: skillPoints }]));
    return { ...hero, cls, skills, focus: null };
  });
  return { ...old, version: 2, heroes, team: old.team.map(rename), chest };
}

/** Versão 2: sem rei, sem treino do grupo, e cada andar era uma sequência de ondas soltas. */
function fromVersion2(old: any): any {
  const { id, floor, home, locked } = old.hunt;
  const chest = old.chest && { bosses: 0, trainingSeconds: 0, skills: {}, ...old.chest };
  return { ...old, version: 3, ruler: null, activity: "dungeon", hunt: { ...newHunt(id, floor, locked), home }, chest };
}

/** Versão 3: a peça servia a várias vocações, e não havia material nem trabalho do rei. */
function fromVersion3(old: any): any {
  const owned: ClassId[] = old.heroes.map((hero: any) => hero.cls);
  const pieceOf = (cls: ClassId, part: number): Slot => SLOTS.findIndex((piece) => piece.cls === cls && piece.part === part);
  const heroes = old.heroes.map((hero: any) => ({
    ...hero, gear: Object.fromEntries(Object.entries(hero.gear).map(([part, tier]) => [pieceOf(hero.cls, Number(part)), tier])),
  }));
  const { id, floor, home, locked } = old.hunt;
  const chest = old.chest && { materials: {}, made: emptyStacks(), elixirs: 0, work: {}, ...old.chest, items: splitPieces(old.chest.items, owned) };
  return {
    ...old, version: 4, heroes, bag: splitPieces(old.bag, owned), chest,
    materials: noMaterials(), elixirs: {}, work: oldWork(old.seenAt), hunt: { ...newHunt(id, floor, locked), home },
  };
}

/** Divide cada pilha antiga entre os heróis da conta que usam a peça. Sem nenhum, vai para a primeira vocação que usa. */
function splitPieces(stacks: number[][], owned: ClassId[]): number[][] {
  const bag = emptyStacks();
  stacks.forEach((tiers, part) => {
    const fitting = SLOTS.flatMap((slot, i) => (slot.part === part ? [i] : []));
    const mine = fitting.filter((kind) => owned.includes(SLOTS[kind].cls));
    const heirs = mine.length ? mine : fitting.slice(0, 1);
    tiers.forEach((count, tier) => heirs.forEach((kind, i) => {
      bag[kind][tier] += Math.floor(count / heirs.length) + (i < count % heirs.length ? 1 : 0);
    }));
  });
  return bag;
}

/** A força das raridades quando as peças ganharam nível. Fixa: mudar as de hoje não muda a conversão. */
const OLD_TIER_POWER = [1, 1.2, 1.45, 1.75, 2.1, 2.55, 3.1];
/** O nível mais baixo em que a peça antiga não fica mais fraca. As duas melhores raridades vão para o último. */
function rankFor(tier: Tier): Rank {
  const rank = OLD_LEVEL_POWER.findIndex((power) => power * OLD_TIER_POWER[tier] >= OLD_POWER[tier]);
  return rank < 0 ? OLD_LEVEL_POWER.length - 1 : rank;
}
const kindFor = (slot: Slot, tier: Tier): Kind => kindOf(slot, rankFor(tier));

function withLevels(stacks: number[][]): number[][] {
  const bag = emptyItems();
  stacks.forEach((tiers, slot) => tiers.forEach((count, tier) => { bag[kindFor(slot, tier as Tier)][tier] += count; }));
  return bag;
}

/** Versão 4: as peças não tinham nível, e só o herói da frente tinha vida. O andar recomeça. */
function fromVersion4(old: any): any {
  const heroes = old.heroes.map((hero: any) => ({
    ...hero, gear: Object.fromEntries(Object.entries(hero.gear).map(([slot, tier]) => [slot, { kind: kindFor(Number(slot), tier as Tier), tier }])),
  }));
  const forge = old.work.queues.forge.map((order: any) => ({ ...order, kind: kindOf(order.kind, 0) }));
  const { life: _life, ...hunt } = old.hunt;
  const chest = old.chest && { ...old.chest, items: withLevels(old.chest.items), made: withLevels(old.chest.made) };
  return {
    ...old, version: 5, heroes, bag: withLevels(old.bag), chest,
    hunt: { ...hunt, wave: 0, vitals: [] }, work: { ...old.work, queues: { ...old.work.queues, forge } },
  };
}

/** Versão 5: sem varinhas, e a Defesa do Guerreiro valia também contra elementos. O andar recomeça, porque a força dos dois lados mudou. */
function fromVersion5(old: any): any {
  const heroes = old.heroes.map((hero: any) => ({
    ...hero, wand: { skill: null, charges: 0 }, skills: hero.cls === "warrior" ? { ...hero.skills, resistance: { level: STARTING_SKILL, points: 0 } } : hero.skills,
  }));
  const chest = old.chest && { wands: {}, ...old.chest };
  return { ...old, version: 6, heroes, chest, wands: Object.fromEntries(CLASS_IDS.map((cls) => [cls, [0, 0, 0]])), hunt: { ...old.hunt, wave: 0, vitals: [] } };
}

/** Versão 6: o Druida usava luz no lugar do gelo, e o Arqueiro só tinha o arco. */
function fromVersion6(old: any): any {
  const renamed = (id: string | null) => (id === "light" ? "ice" : id);
  const heroes = old.heroes.map((hero: any) => {
    if (hero.cls === "archer") return withHoly(hero);
    if (hero.cls !== "druid") return hero;
    return { ...hero, skills: iceForLight(hero.skills), focus: renamed(hero.focus), wand: { ...hero.wand, skill: renamed(hero.wand.skill) } };
  });
  const gained = old.chest?.skills.druid;
  const chest = gained ? { ...old.chest, skills: { ...old.chest.skills, druid: iceForLight(gained) } } : old.chest;
  return { ...old, version: 7, heroes, chest };
}
const iceForLight = ({ light, ...skills }: any): any => (light === undefined ? skills : { ice: light, ...skills });
/** A Luz começa do zero, e o foco segue no arco para ele não treinar mais devagar. */
const withHoly = (hero: any): any => (hero.skills.holy ? hero : { ...hero, skills: { ...hero.skills, holy: { level: STARTING_SKILL, points: 0 } }, focus: "bow" });

/** Peças que nascem junto de cada peça antiga, quando 3 ou 4 espaços viram 7 ou 8. */
const COMPANIONS: Readonly<Partial<Record<Place, readonly Place[]>>> = { weapon: ["ring"], helmet: ["boots"], armor: ["legs", "charm"] };
/** Os espaços da versão 7: a arma, a cabeça, o corpo e o escudo de cada vocação. */
const OLD_SLOTS = 22;

function companionsOf(slot: Slot): Slot[] {
  const { cls } = SLOTS[slot];
  const place = (["weapon", "off", "helmet", "armor"] as const).find((at) => slotAt(cls, at) === slot)!;
  const off = slotAt(cls, "off");
  const born = place === "off" ? [slotAt(cls, "charm")!] : COMPANIONS[place]!.filter((at) => at !== "charm" || cls !== "warrior").map((at) => slotAt(cls, at)!);
  return place === "weapon" && off !== null && SLOTS[off].part === ORB ? [...born, off] : born;
}
/** A mesma peça, no mesmo nível, em outro espaço. */
const movedTo = (slot: Slot, kind: Kind): Kind => kindOf(slot, rankOf(kind));
const padded = (stacks: number[][]): number[][] => PIECES.map((_, kind) => [...(stacks[kind] ?? TIERS.map(() => 0))]);

/** Versão 7: cada herói tinha 3 ou 4 peças. A força de cada uma foi dividida, então a peça antiga traz as companheiras. */
function fromVersion7(old: any): any {
  const bag = padded(old.bag);
  const heroes = old.heroes.map((hero: any) => {
    const gear = { ...hero.gear };
    for (const [slot, worn] of Object.entries(hero.gear) as [string, any][]) {
      if (Number(slot) < OLD_SLOTS) for (const born of companionsOf(Number(slot))) gear[born] = { kind: movedTo(born, worn.kind), tier: worn.tier };
    }
    return { ...hero, gear };
  });
  old.bag.slice(0, kindOf(OLD_SLOTS, 0)).forEach((tiers: number[], kind: Kind) => tiers.forEach((count, tier) => {
    if (count) for (const born of companionsOf(slotOf(kind))) bag[movedTo(born, kind)][tier] += count;
  }));
  const forge = old.work.queues.forge.flatMap((order: any) => [order, ...companionsOf(PIECES[order.kind].slot).map((born) => ({ ...order, kind: movedTo(born, order.kind) }))]);
  const chest = old.chest && { ...old.chest, items: padded(old.chest.items), made: padded(old.chest.made) };
  const work = { ...old.work, queues: { ...old.work.queues, forge }, elapsed: { ...old.work.elapsed, forge: 0 } };
  return { ...old, version: 8, heroes, bag, chest, work };
}

/** Versão 8: cada herói tinha uma magia só, ligada à maestria. O andar recomeça, porque agora são duas recargas. */
function fromVersion8(old: any): any {
  const heroes = old.heroes.map((hero: any) => ({ ...hero, abilities: [...startingAbilities(hero.cls)] }));
  return { ...old, version: 9, heroes, hunt: { ...old.hunt, wave: 0, vitals: [] } };
}

/** Versão 9: o Besteiro e o Mago das Trevas tinham uma maestria só, a varinha era da vocação, e o foco do Guerreiro valia só para um lado do treino. */
function fromVersion9(old: any): any {
  const wands = noWands();
  const heroes = old.heroes.map(({ wand, ...hero }: any) => {
    const known: SkillId[] = CLASSES[hero.cls as ClassId].skills.slice();
    // A maestria nova chega no nível da antiga: ninguém fica mais fraco.
    const skills = Object.fromEntries(known.map((id) => [id, hero.skills[id] ?? { level: hero.skills[known[0]].level, points: 0 }]));
    // A do Guerreiro vira espada: o escudo elemental custa bem mais, e as cargas antigas não pagaram por ele.
    const used: WandId = hero.cls === "warrior" ? "attack" : wand.skill ?? hero.focus ?? known[0];
    wands[used] = old.wands[hero.cls];
    return { ...hero, skills, focus: hero.cls === "warrior" ? null : hero.focus, wand: wand.skill && used, charges: wand.charges ? { [used]: wand.charges } : {} };
  });
  return { ...old, version: 10, heroes, wands };
}

/** Os materiais que serviam a peças de qualquer nível, e a família que ficou no lugar de cada um. */
const OLD_MATERIALS: Readonly<Record<string, Family>> = { hide: "leather", chitin: "gem", iron: "metal", fang: "bone" };

/** Versão 10: a receita não olhava a peça nem o nível. O estoque vira material da maior faixa que os heróis já usam. */
function fromVersion10(old: any): GameState {
  const level = Math.max(...old.heroes.map((hero: any) => hero.level));
  const rank = ITEM_LEVELS.findLastIndex((needed) => needed <= level);
  const converted = (stock: Record<string, number>): Partial<Record<MaterialId, number>> =>
    Object.fromEntries(Object.entries(stock).map(([id, count]) => [OLD_MATERIALS[id] ? materialOf(OLD_MATERIALS[id], rank) : id, count]));
  const chest = old.chest && { ...old.chest, materials: converted(old.chest.materials) };
  return { ...old, version: 11, materials: { ...noMaterials(), ...converted(old.materials) }, chest };
}

/** Versão 11: andares sem fim, com um recorde só. Cada masmorra aberta começa já no andar equivalente. */
function fromVersion11(old: any): GameState {
  const open = HUNTS.filter((hunt) => hunt.level <= bestLevel(old) || hunt.id === old.hunt.id);
  const cleared = Object.fromEntries(open.map((hunt) => {
    const beaten = Array.from({ length: FLOORS }, (_, i) => powerOn(hunt, i + 1)).filter((power) => power <= old.record).length;
    return [hunt.id, beaten === FLOORS ? FLOORS : Math.max(0, beaten - 1)];
  }));
  const here = huntById(old.hunt.id);
  const top = openFloor({ cleared }, here.id);
  /** O andar, até o aberto, com a força mais parecida com a do antigo. */
  const nearest = (was: number): number => Array.from({ length: top }, (_, i) => i + 1)
    .reduce((best, floor) => (Math.abs(powerOn(here, floor) - was) < Math.abs(powerOn(here, best) - was) ? floor : best));
  const floor = nearest(old.hunt.floor);
  const hunt = { ...old.hunt, floor, home: nearest(old.hunt.home), wave: 0, vitals: [], challenge: false };
  const chest = old.chest && { ...old.chest, keys: {}, slain: 0, essence: 0, floorFrom: floor, floorTo: floor };
  return { ...old, version: 12, hunt, cleared, keys: {}, slain: {}, chest };
}

/** Versão 12: os itens iam até o nível 100. As pilhas crescem no fim, e os materiais novos começam em zero. */
function fromVersion12(old: any): GameState {
  const chest = old.chest && { ...old.chest, items: padded(old.chest.items), made: padded(old.chest.made) };
  return { ...old, version: 13, bag: padded(old.bag), materials: { ...noMaterials(), ...old.materials }, chest };
}

/** O que cada raridade pedia até a versão 13, do material principal ao último. */
const OLD_AMOUNTS = [[4], [6, 4], [13, 10, 9], [42, 32, 26, 20], [330, 260, 220, 180, 150], [3300, 2600, 2200, 1900, 1600, 1400]];

/** A receita antiga: o principal era da faixa da peça, e os outros se espalhavam por todas as faixas de baixo. */
function oldRecipe(kind: Kind, tier: Tier): Partial<Record<MaterialId, number>> {
  const { cls, slot } = PIECES[kind];
  const place = placeOf(slot);
  const amounts = OLD_AMOUNTS[tier], others = amounts.length - 1;
  const spread = (((PLACE_IDS.indexOf(place) * 3 + CLASS_IDS.indexOf(cls)) % PLACE_IDS.length) + 0.5) / PLACE_IDS.length;
  const families = familiesOf(cls, place);
  return Object.fromEntries(amounts.map((need, i) => [materialOf(families[i], (i ? Math.floor((rankOf(kind) * (others - i + spread)) / others) : rankOf(kind)) as Rank), need]));
}

/** Versão 13: a receita mudou. Os pedidos na fila guardam o que pagaram, ou cancelar daria material que nunca saiu do estoque. */
function fromVersion13(old: any): GameState {
  const forge = old.work.queues.forge.map((order: any) => ({ ...order, paid: oldRecipe(order.kind, order.tier) }));
  return { ...old, version: 14, work: { ...old.work, queues: { ...old.work.queues, forge } } };
}

/** Uma dose de elixir valia o ouro de 35 monstros, até a versão 14. */
const oldElixirGold = (grade: number): number => Math.round(350 * mob(grade * 10).gold);

/** Versão 14: sem poções nem extratos, e o elixir custava o triplo. Os lotes na fila guardam o que pagaram. */
function fromVersion14(old: any): GameState {
  const alchemy = old.work.queues.alchemy.map((order: any) => ({ ...order, paidGold: oldElixirGold(order.grade) }));
  return {
    ...old, version: 15, autoElixir: true, potions: {}, materials: { ...noMaterials(), ...old.materials },
    heroes: old.heroes.map((hero: any) => ({ ...hero, buffs: {}, autoPotions: false })),
    chest: old.chest && { ...old.chest, potions: 0 }, work: { ...old.work, queues: { ...old.work.queues, alchemy } },
  };
}

/** Versão 15: não havia refino. */
const fromVersion15 = (old: any): any => ({ ...old, version: 16, refined: [] });

/** Versão 16: conversões antigas deixaram heróis com peças acima do nível. Elas voltam para o inventário, com o refino. */
function fromVersion16(old: any): GameState {
  const bag = old.bag.map((tiers: number[]) => [...tiers]);
  const refined = [...old.refined];
  const heroes = old.heroes.map((hero: any) => {
    const gear = { ...hero.gear };
    for (const [slot, worn] of Object.entries<any>(gear)) {
      if (PIECES[worn.kind].level <= hero.level) continue;
      if (worn.plus) refined.push({ kind: worn.kind, tier: worn.tier, plus: worn.plus });
      else bag[worn.kind][worn.tier]++;
      delete gear[Number(slot)];
    }
    return { ...hero, gear };
  });
  return { ...old, version: 17, heroes, bag, refined };
}

/** Versão 17: a proteção da fusão era uma só para todos os níveis. O que havia passa a valer só no nível mais baixo. */
const fromVersion17 = (old: any): any => ({
  ...old, version: 18, pity: ITEM_LEVELS.map((_, rank) => old.pity.map((points: number) => (rank ? 0 : points))),
});

/** Versão 18: não havia a aba Chefes. A contagem de abates começa agora. */
const fromVersion18 = (old: any): any => ({
  ...old, version: 19, souls: {}, beaten: {}, lordCalls: {}, materials: { ...noMaterials(), ...old.materials },
});

/** Versão 19: os chefes não davam varinha. A primeira vitória de cada um ainda está por vir. */
const fromVersion19 = (old: any): any => ({
  ...old, version: 20, firstWins: {}, chest: old.chest && { ...old.chest, wandsWon: {} },
});

/** Versão 20: a vila ainda não evoluía. Todos começam nos prédios pequenos. */
const fromVersion20 = (old: any): any => ({ ...old, version: 21, buildings: newBuildings(), brewSeed: brewSeedOf(old.seed) });

/** Versão 21: a Forja tinha fila. O que já estava pago sai pronto, com os pontos de skill. */
function fromVersion21(old: any): any {
  const { queues, elapsed, skills, clock } = old.work;
  const bag = old.bag.map((tiers: number[]) => [...tiers]);
  const forge = { ...skills.forge };
  for (const { kind, tier, count } of queues.forge) {
    bag[kind][tier] += count;
    learn(forge, PIECE_RECIPES[tier].points * count);
  }
  const { made: _made, ...chest } = old.chest ?? {};
  return { ...old, version: 22, bag, chest: old.chest && chest, work: { queue: queues.alchemy, elapsed: elapsed.alchemy, skills: { ...skills, forge }, clock } };
}

/** Versão 22: longe do jogo, o time parava em 12 horas, sem ir treinar. */
function fromVersion22(old: any): any {
  const { capped: _capped, ...chest } = old.chest ?? {};
  return { ...old, version: 23, chest: old.chest && { ...chest, rested: false } };
}

/** Versão 23: a peça do boss ia direto para o inventário, sem baú. */
const fromVersion23 = (old: any): any => ({ ...old, version: 24, bossChests: [], chest: old.chest && { ...old.chest, chests: [] } });

/** Os prédios passam a começar no nível 0: o primeiro, que era de graça, sai. O que foi pago continua valendo. */
const fromVersion25 = (old: any): any => ({
  ...old, version: 26, buildings: Object.fromEntries(Object.entries(old.buildings as Record<string, number>).map(([id, level]) => [id, Math.max(0, level - 1)])),
});

/** Versão 26: a recarga era guardada pelo lugar da habilidade, sem contar a passiva. */
function fromVersion26(old: any): any {
  const vitals = old.hunt.vitals.map(({ life, ready }: any, i: number) => {
    const cast = old.heroes.find((hero: any) => hero.cls === old.team[i]).abilities.filter((id: string) => id !== "barbedTips" && !isPassive(id as ChoiceId));
    return { life, ready: Object.fromEntries(cast.map((id: ChoiceId, slot: number) => [id, ready[slot] ?? 0])) };
  });
  return { ...old, version: 27, hunt: { ...old.hunt, vitals } };
}

/** Versão 27: invocar já gastava os abates. Quem está no meio da luta os recebe de volta, e paga se vencer. */
function fromVersion27(old: any): any {
  const next = { ...old, version: 28 }, call = old.hunt.summon;
  if (!call) return next;
  const { boss, difficulty } = call as { boss: BossId; difficulty: Difficulty };
  if (boss === LORD) return { ...next, lordCalls: { ...old.lordCalls, [difficulty]: (old.lordCalls[difficulty] ?? 0) + 1 } };
  const { element } = BOSSES[boss];
  return { ...next, souls: { ...old.souls, [element]: (old.souls[element] ?? 0) + DIFFICULTIES[difficulty].cost } };
}

/** Versão 28: os chefes davam três varinhas sorteadas, em vez do baú. */
function fromVersion28(old: any): any {
  const { wandsWon: _won, ...chest } = old.chest ?? {};
  return { ...old, version: 29, wandChests: [0, 0, 0], chest: old.chest && { ...chest, wandChests: {} } };
}

/** Versão 29: todo lote de elixir levava 5 de muco ou de pó. Os que estão na fila guardam o que pagaram. */
function fromVersion29(old: any): any {
  const queue = old.work.queue.map((order: any) => ("grade" in order ? { ...order, paidMaterials: { [order.grade < HORN_FROM_GRADE ? "slime" : "horn"]: 5 } } : order));
  return { ...old, version: 30, work: { ...old.work, queue } };
}

/** Versão 30: a carga de varinha dava 30 pontos, e passou a dar 20. Cada uma vira 1,5, para ninguém perder treino. */
function fromVersion30(old: any): any {
  const heroes = old.heroes.map((hero: any) => ({ ...hero, charges: Object.fromEntries(Object.entries(hero.charges as Record<string, number>).map(([id, left]) => [id, left * 1.5])) }));
  const wands = Object.fromEntries(Object.entries(old.wands as Record<string, number[]>).map(([id, stock]) => [id, halfMore(stock)]));
  return { ...old, version: 31, heroes, wands };
}

/** Metade a mais de varinhas. A metade que sobra de um número ímpar vira varinhas menores: 4 Duráveis, 2 Simples ou 1 Simples, sempre para cima. */
function halfMore([simple, durable, large]: number[]): number[] {
  const more = (count: number) => count + Math.floor(count / 2);
  return [more(simple) + (simple % 2) + (durable % 2) * 2, more(durable) + (large % 2) * 4, more(large)];
}

/** Versão 31: duas escolhas do Arqueiro saíram. A que entrou ocupa o mesmo lugar, com a recarga que faltava. */
function fromVersion31(old: any): any {
  const now: Record<string, string> = { hunterMark: "elvenFlash", barbedTips: "vitalLight" };
  const renamed = (ids?: string[]) => ids?.map((id) => now[id] ?? id);
  const heroes = old.heroes.map((hero: any) => ({ ...hero, abilities: renamed(hero.abilities), ...(hero.nextAbilities && { nextAbilities: renamed(hero.nextAbilities) }) }));
  const vitals = old.hunt.vitals.map(({ life, ready }: any) => ({ life, ready: Object.fromEntries(Object.entries(ready).map(([id, left]) => [now[id] ?? id, left])) }));
  return { ...old, version: 32, heroes, hunt: { ...old.hunt, vitals } };
}

const STEPS: Readonly<Record<number, (old: any) => any>> = { 1: fromVersion1, 2: fromVersion2, 3: fromVersion3, 4: fromVersion4, 5: fromVersion5, 6: fromVersion6, 7: fromVersion7, 8: fromVersion8, 9: fromVersion9, 10: fromVersion10, 11: fromVersion11, 12: fromVersion12, 13: fromVersion13, 14: fromVersion14, 15: fromVersion15, 16: fromVersion16, 17: fromVersion17, 18: fromVersion18, 19: fromVersion19, 20: fromVersion20, 21: fromVersion21, 22: fromVersion22, 23: fromVersion23, 24: fromVersion24, 25: fromVersion25, 26: fromVersion26, 27: fromVersion27, 28: fromVersion28, 29: fromVersion29, 30: fromVersion30, 31: fromVersion31 };

/** As sete vocações passaram a chegar juntas: quem faltava entra na reserva. */
function fromVersion24(old: any): GameState {
  const state: GameState = { ...old, version: 25, heroes: [...old.heroes] };
  const owned = new Set(state.heroes.map((hero) => hero.cls));
  for (const cls of CLASS_IDS) if (!owned.has(cls)) addHero(state, cls);
  return state;
}

export function upgrade(saved: any): GameState {
  let state = saved;
  while (STEPS[state.version]) state = STEPS[state.version](state);
  return state;
}
