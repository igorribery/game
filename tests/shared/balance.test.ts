import assert from "node:assert/strict";
import { test } from "node:test";
import { CAPTAIN_STAGE, wavesOf, worthOf } from "../../shared/waves.js";
import { bestSkill, damage, earlyXp, elementalDefense, foesAt, forceOf, GUARD, life, matchup, mob, NEUTRAL, powerAt, powerIn, skillCost, teamPay, xpShare, xpToNext, type Fighter , groupPassives, effectAt, passiveAt, penetrationAt, rhythmOf, steadyEffectAt } from "../../shared/balance.js";
import { ABILITIES, choicesOf, isPassive, type ChoiceId } from "../../shared/abilities.js";
import { PASSIVES } from "../../shared/passives.js";
import { CLASS_IDS, CLASSES, damageElement, ELEMENT_RULES, ELEMENTS, attackOf, GUARD_SKILLS, healthOf, ITEM_LEVELS, kindOf, masteryOf, SKILLS, slotsOf, TIERS, type ClassId, type Element, type Foe, type SkillId } from "../../shared/catalog.js";
import { clearFloor, fight, maxFloor, type Vital } from "../../shared/combat.js";
import { defensesOf, weaknessOf } from "../../shared/defenses.js";
import { FLOORS, foeOf, HUNTS, stagesOn } from "../../shared/dungeons.js";
import { effectsOf, statsOf } from "../../shared/stats.js";

const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-6 * Math.max(1, expected), `${actual} != ${expected}`);
/** Um conjunto do nível do herói: `gear` é o multiplicador da raridade. */
const gearOf = (level: number, gear: number) => ({ attack: 6 * Math.sqrt(level) * gear, health: (40 + 6 * level) * gear });
const fighter = (cls: ClassId, level = 50, skill = 60, gear = 1.45): Fighter => ({
  cls, level, ...gearOf(level, gear), skills: Object.fromEntries(CLASSES[cls].skills.map((id) => [id, skill])),
});
const using = (cls: ClassId, ...abilities: ChoiceId[]): Fighter => ({ ...fighter(cls), abilities });
const foe = (weak: Element | null, resist: Element | null = null, attack: Element | null = null): Foe => ({ attack, takes: { ...(weak && { [weak]: 1.2 }), ...(resist && { [resist]: resist === "fisico" ? 0.85 : 0 }) }, defense: 0, area: 0 });

/** Um monstro de verdade do elemento, de porte médio. */
const foeOfElement = (element: Element): Foe => ({ ...NEUTRAL, attack: element, takes: defensesOf("minotaur", element) });

const TRIOS = CLASS_IDS.flatMap((a, i) => CLASS_IDS.slice(i + 1).flatMap((b, j) => CLASS_IDS.slice(i + j + 2).map((c) => [a, b, c])));

test("hero and monster formulas match the design", () => {
  near(powerAt(49, 60), 27 + 15 * 7 + 60 ** 2 / 16);
  near(life({ ...fighter("mage"), health: 400 }), (150 + 50 * 15 + 400) * 0.686);
  near(mob(1).hp, 565 * 0.4);
  near(mob(1).atk, 1.4 * 0.42);
  near(mob(1).xp, 2.7 * 0.4);
  near(mob(41).hp / mob(40).hp, 1.034);
  near(mob(2).gold, 1.04);
});

test("only the warrior is a tank: with the same level and pieces everyone else has at most 70% of his life", () => {
  for (const level of [1, 15, 50, 250]) for (const cls of CLASS_IDS) {
    if (cls !== "warrior") assert.ok(life(fighter(cls, level)) <= 0.7 * life(fighter("warrior", level)), `${cls} ${level}`);
  }
});

test("experience and skill curves match the design", () => {
  assert.equal(xpToNext(1), 100);
  assert.equal(xpToNext(10), 3700);
  near(skillCost(10), 50);
  near(skillCost(12), 60.5);
  // Até o 40 cada nível custa 10% a mais; até o 100, 15%; daí em diante, 6%.
  near(skillCost(40), 50 * 1.1 ** 30);
  near(skillCost(40) / skillCost(39), 1.1);
  near(skillCost(41) / skillCost(40), 1.15);
  near(skillCost(60) / skillCost(59), 1.15);
  near(skillCost(100) / skillCost(99), 1.15);
  near(skillCost(101) / skillCost(100), 1.06);
  near(skillCost(150) / skillCost(149), 1.06);
  assert.equal(earlyXp(1), 4.5);
  assert.ok(earlyXp(10) > 1);
  assert.equal(earlyXp(20), 1);
  assert.equal(earlyXp(80), 1);
});

test("experience is shared with a 20% bonus per extra hero", () => {
  near(xpShare(1), 1);
  near(xpShare(2), 0.6);
  near(xpShare(3), 1.4 / 3);
});

test("each empty place in the team costs gold and XP", () => {
  assert.deepEqual([1, 2, 3].map(teamPay), [0.5, 0.75, 1]);
});

test("catalog has the approved tiers", () => {
  assert.deepEqual(TIERS.map((t) => t.name), ["Comum", "Incomum", "Raro", "Lendário", "Mítico", "Divino", "Celestial"]);
});

test("every class wins floor 1 at level 1", () => {
  const open = HUNTS.flatMap(({ level }, pattern) => (level === 1 ? [pattern] : []));
  for (const cls of CLASS_IDS) for (const pattern of open) {
    assert.ok(maxFloor([fighter(cls, 1, 10, 1)], { ...NEUTRAL, pattern }) >= 1, `${cls} ${pattern}`);
  }
});

test("a weakness adds damage, a monster is immune to its own element and only resists physical", () => {
  const troll = foe("luz", "raio");
  assert.deepEqual([matchup("luz", troll), matchup("raio", troll), matchup("fogo", troll)], [1.2, 0, 1]);
  assert.equal(matchup("fisico", foe("raio", "fisico")), 0.85);
  assert.ok(powerIn(fighter("mage"), "chain", troll).useless);
  assert.ok(!powerIn(fighter("mage"), "meteor", troll).useless);
  assert.ok(!powerIn(fighter("warrior"), "ironAura", troll).useless);
});

test("a plain blow of a caster is weaker than one of any hero with a weapon, and the abilities carry the damage", () => {
  const casters: ClassId[] = ["priest", "mage", "druid", "warlock"], armed: ClassId[] = ["warrior", "archer", "arbalist"];
  for (const [level, skill] of [[1, 10], [14, 32], [50, 60], [120, 90]]) {
    const blow = (cls: ClassId) => rhythmOf(fighter(cls, level, skill), CLASSES[cls].skills[0]).hit;
    assert.ok(Math.max(...casters.map(blow)) < Math.min(...armed.map(blow)), `${level}`);
  }
  for (const cls of casters) {
    const one = fighter(cls), { hit, every } = rhythmOf(one, CLASSES[cls].skills[0]);
    assert.ok(hit / every < 0.25 * damage(one), cls);
  }
});

test("casters pick the element that hurts the monster most", () => {
  assert.equal(bestSkill(fighter("mage"), foe("raio", "fogo")), "lightning");
  assert.equal(bestSkill(fighter("mage"), foe("fogo", "raio")), "fire");
  assert.equal(bestSkill(fighter("druid"), foe("terra")), "earth");
  assert.equal(bestSkill(fighter("druid"), foe("gelo")), "ice");
  assert.equal(bestSkill(fighter("archer"), foe("raio", "fisico")), "holy");
  assert.equal(bestSkill(fighter("archer"), NEUTRAL), "bow");
  const trained = { ...fighter("mage"), skills: { fire: 90, lightning: 40 } };
  assert.equal(bestSkill(trained, NEUTRAL), "fire");
});

// A Penetração é parte da força dele: a conta vale contra a defesa das masmorras, de 20% em diante.
test("the crossbow hits a single armored target hardest", () => {
  for (const defense of [0.2, 0.45]) for (const cls of CLASS_IDS) if (cls !== "arbalist") assert.ok(damage(fighter("arbalist"), { ...NEUTRAL, defense }) > damage(fighter(cls), { ...NEUTRAL, defense }), `${cls} ${defense}`);
});

const strikerOf = (team: Fighter[], cls: ClassId, against = NEUTRAL) => forceOf(team, against).strikers.find((s) => s.cls === cls)!;

test("each vocation helps the group in its own way", () => {
  const alone = strikerOf([fighter("warrior")], "warrior");
  const blessed = strikerOf([fighter("warrior"), using("priest", "blessing", "judgment")], "warrior");
  assert.ok(blessed.taken < alone.taken && blessed.hit > alone.hit);
  const beside = strikerOf([fighter("warrior"), using("archer", "vitalLight", "lightArrow")], "warrior");
  assert.deepEqual([beside.taken, beside.hit], [alone.taken, alone.hit], "só o Sacerdote fortalece o time");
  const healing = forceOf([fighter("warrior"), fighter("priest"), using("warlock", "vampiricTouch", "siphon")]).strikers.map((s) => s.healing > 0);
  assert.deepEqual(healing, [false, false, true], "sem passiva de cura, ninguém cura sem lançar");
});

test("damage bonuses add up instead of multiplying", () => {
  const alone = strikerOf([fighter("warrior")], "warrior").hit;
  const potion: Fighter = { ...fighter("warrior"), potions: { attack: { element: "fisico", part: 0.1 } } };
  near(strikerOf([potion, using("priest", "blessing", "judgment")], "warrior").hit, alone * (1 + 0.2 * effectAt(50, 60) + 0.1));
});

test("only the warrior has guard skills: defense for blows, resistance for elements", () => {
  const skilled = (defense: number, resistance: number) => [{ ...fighter("warrior"), skills: { attack: 60, defense, resistance } }];
  near(strikerOf(skilled(60, 10), "warrior").taken, 1 / (1 + 60 ** 2 / 7000));
  near(strikerOf(skilled(10, 60), "warrior", foe(null, null, "fogo")).taken, GUARD.without / (1 + 60 ** 2 / 20_000));
  assert.equal(strikerOf([fighter("warrior"), fighter("mage")], "mage").taken, 1);
  for (const cls of CLASS_IDS) assert.equal(CLASSES[cls].skills.some((id) => GUARD_SKILLS.includes(id)), cls === "warrior");
});

/** Um conjunto de dano inteiro, do nível de item mais alto: o ataque e a maestria. */
const damageSet = (cls: ClassId, tier: 0 | 2 | 3 | 6) => {
  const kinds = slotsOf(cls).map((slot) => kindOf(slot, 6));
  const total = (part: typeof attackOf) => kinds.reduce((sum, kind) => sum + part(kind, tier), 0);
  return { attack: total(attackOf), mastery: total(masteryOf) };
};

test("a damage set adds flat attack, and from Legendary on some mastery, the same with or without an orb", () => {
  for (const cls of CLASS_IDS) {
    near(damageSet(cls, 0).attack, 60);
    near(damageSet(cls, 6).attack, 360);
    assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map((tier) => damageSet(cls, tier as 0).mastery), [0, 0, 0, 3, 8, 14, 24], cls);
  }
});

test("from Mythic on each rarity is a leap: bigger than the one before, and Celestial doubles an Uncommon set", () => {
  for (const cls of CLASS_IDS) for (const [level, skill] of [[50, 65], [100, 90], [250, 105]] as const) {
    const at = (tier: number) => damage(wearing(cls, level, skill, tier)) / damage(wearing(cls, level, skill, 1));
    const [rare, legendary, mythic, divine, celestial] = [2, 3, 4, 5, 6].map(at);
    assert.ok(mythic - legendary > 1.5 * (legendary - rare) && divine - mythic > mythic - legendary && celestial - divine > divine - mythic, `${cls} ${level}`);
    assert.ok(mythic >= 1.25 && celestial >= 1.85 && celestial <= 2.5, `${cls} ${level} ${mythic} ${celestial}`);
  }
});

test("the archer starts slow, and the pieces bring the speed", () => {
  const blows = (tier: number) => 1 / rhythmOf(wearing("archer", 100, 90, tier), "bow").every;
  assert.ok(blows(0) < 1.45 && blows(6) >= 1.45 * blows(0));
});

test("a whole Celestial set beats a Rare one by more than half, at any level", () => {
  const force = (level: number, skill: number, rarity: number, extra: number) => powerAt(level, skill + extra) + 6 * Math.sqrt(level) * rarity;
  for (const [level, skill] of [[25, 65], [100, 90], [1000, 115], [2000, 120]]) {
    const gain = force(level, skill, 6, 24) / force(level, skill, 1.45, 0) - 1;
    assert.ok(gain > 0.5 && gain < 0.95, `${level} ${gain}`);
  }
});

test("mastery leads, then the level, then a Legendary set, up to level 2000", () => {
  for (const [level, skill] of [[25, 65], [100, 90], [1000, 115], [2000, 120]]) {
    const mastery = powerAt(level, skill) - powerAt(level, 0), byLevel = powerAt(level, 0) - 27, pieces = 6 * Math.sqrt(level) * 1.75;
    assert.ok(mastery > byLevel && byLevel > pieces, `${level}`);
  }
});

test("past the content of today monsters grow with the heroes, not away from them", () => {
  const { hp, atk } = mob(1000), end = mob(100);
  assert.ok(hp / end.hp > 2 && hp / end.hp < 3 && atk / end.atk > 8 && atk / end.atk < 12);
  for (let at = 1; at < 2000; at++) for (const id of ["hp", "atk", "xp", "gold"] as const) assert.ok(mob(at + 1)[id] > mob(at)[id], `${id} ${at}`);
});

test("the skill is most of the base damage from level 20 on", () => {
  for (const [level, skill] of [[20, 39], [50, 62], [100, 75]]) assert.ok(1 - powerAt(level, 0) / powerAt(level, skill) >= 0.5, `${level}`);
});

/** Conjunto inteiro da faixa do herói em uma raridade, com a maestria e os atributos das peças. */
function wearing(cls: ClassId, level: number, skill: number, tier: number): Fighter {
  const kinds = slotsOf(cls).map((slot) => kindOf(slot, ITEM_LEVELS.findLastIndex((needed) => needed <= level)));
  const total = (part: (kind: number, tier: 0) => number) => kinds.reduce((sum, kind) => sum + part(kind, tier as 0), 0);
  return {
    cls, level, attack: total(attackOf), health: total(healthOf), stats: effectsOf(kinds.map((kind) => statsOf(kind, tier as 0))),
    skills: Object.fromEntries(CLASSES[cls].skills.map((id) => [id, skill + (damageElement(id) ? total(masteryOf) : 0)])),
  };
}

/** Peças Raras do nível do herói, como na simulação do desenho. */
const geared = (cls: ClassId, level: number, skill: number): Fighter => {
  const rank = ITEM_LEVELS.findLastIndex((needed) => needed <= level);
  const slots = slotsOf(cls);
  const total = (part: (kind: number, tier: 2) => number) => slots.reduce((sum, slot) => sum + part(kindOf(slot, rank), 2), 0);
  return {
    cls, level, attack: total(attackOf), health: total(healthOf), skills: Object.fromEntries(CLASSES[cls].skills.map((id) => [id, skill - 7])), // treinando todas juntas
    stats: effectsOf(slots.map((slot) => statsOf(kindOf(slot, rank), 2))),
  };
};

test("from level 50 on no group without the tank goes further than the best one with it", () => {
  for (const [level, skill] of [[50, 68], [100, 82]]) {
    for (const element of Object.keys(ELEMENTS) as Element[]) {
      const against = { ...foeOfElement(element), defense: 0.2, area: 0.35 };
      const best = (tank: boolean) => Math.max(...TRIOS.filter((trio) => trio.includes("warrior") === tank).map((trio) => maxFloor(trio.map((cls) => geared(cls, level, skill)), against)));
      assert.ok(best(true) >= best(false), `${element} no nível ${level}: ${best(true)} e ${best(false)}`);
    }
  }
});

test("armor holds physical blows and resistance holds elements", () => {
  const armored = { ...fighter("mage"), stats: { armor: 0.2, all: 0.1, gelo: 0.25 } };
  near(strikerOf([armored], "mage").taken, 0.8);
  near(strikerOf([armored], "mage", foe(null, null, "gelo")).taken, GUARD.without * 0.75);
  near(strikerOf([armored], "mage", foe(null, null, "raio")).taken, GUARD.without * 0.9);
});

test("mastery and pieces together hold at most 70% of an elemental blow", () => {
  const warrior = (resistance: number, all: number): Fighter => ({ ...fighter("warrior"), skills: { attack: 60, defense: 60, resistance }, stats: { all, fogo: all } });
  const taken = (f: Fighter) => strikerOf([f], "warrior", foe(null, null, "fogo")).taken / GUARD.without;
  near(taken(warrior(60, 0.1)), (1 - 0.1) / (1 + 60 ** 2 / 20_000));
  for (const [skill, all] of [[1e9, 0], [120, 0.5], [0, 0.95], [1e9, 0.95]]) near(taken(warrior(skill, all)), 0.3);
  near(elementalDefense(warrior(1e9, 0.95), "fogo"), 0.7);
});

/** Guerreiro com as peças deste nível e raridade e tudo treinado igual. */
const dressed = (level: number, skill: number, rank: 2 | 6, tier: 2 | 6): Fighter => ({
  ...fighter("warrior"), level, skills: { attack: skill, defense: skill, resistance: skill }, stats: effectsOf(slotsOf("warrior").map((slot) => statsOf(kindOf(slot, rank), tier))),
});
const SIX = ["fogo", "gelo", "raio", "terra", "luz", "trevas"] as const;

test("a low level warrior holds little of each element, and not the same of all of them", () => {
  const held = SIX.map((element) => elementalDefense(dressed(28, 60, 2, 2), element));
  assert.ok(Math.max(...held) <= 0.3 && Math.min(...held) >= 0.15, held.join());
  assert.ok(Math.max(...held) - Math.min(...held) >= 0.05, held.join());
});

test("even a perfect warrior of level 100 stays under the 70% limit", () => {
  for (const element of SIX) assert.ok(elementalDefense(dressed(100, 100, 6, 6), element) < 0.6, element);
});

test("support never passes its limit, whatever the skill", () => {
  const { taken, healing } = strikerOf([fighter("warrior", 50, 1e9), { ...fighter("priest", 50, 1e9), abilities: ["blessing", "judgment"] }, using("archer", "vitalLight", "lightArrow")], "priest");
  assert.ok(taken >= 0.8 - 1e-6 && healing === 0, "o Sacerdote cura em vida, com o teto na luta");
});

test("whoever guards against an element protects the whole group", () => {
  for (const element of Object.keys(ELEMENTS) as Element[]) {
    const { guardians } = ELEMENT_RULES[element];
    near(strikerOf([fighter("mage")], "mage", foe(null, null, element)).taken, guardians.includes("mage") ? GUARD.with : GUARD.without);
    for (const guardian of guardians) {
      const other: ClassId = guardian === "priest" ? "mage" : "priest";
      for (const { taken } of forceOf([fighter(guardian), fighter(other)], foe(null, null, element)).strikers) assert.ok(taken < 0.75, element);
    }
  }
});

test("every hero guards one element: light has the priest and the archer, and ice has nobody", () => {
  const rules = Object.values(ELEMENT_RULES);
  assert.deepEqual(rules.flatMap((rule) => rule.guardians).sort(), [...CLASS_IDS].sort());
  assert.deepEqual(ELEMENT_RULES.luz.guardians, ["priest", "archer"]);
  assert.deepEqual(ELEMENT_RULES.gelo.guardians, []);
  const used = new Set(Object.values(SKILLS).flatMap(({ element }) => element ?? []));
  for (const element of Object.keys(ELEMENTS) as Element[]) assert.ok(used.has(weaknessOf(defensesOf("minotaur", element))), element);
});

test("no group is the best against more than three elements", () => {
  const wins = new Map<string, number>();
  for (const element of Object.keys(ELEMENTS) as Element[]) {
    const reach = TRIOS.map((trio) => maxFloor(trio.map((cls) => fighter(cls, 60, 65, 3)), { ...foeOfElement(element), area: 0.35 }));
    const best = TRIOS.filter((_, i) => reach[i] === Math.max(...reach));
    for (const trio of best) wins.set(trio.join(), (wins.get(trio.join()) ?? 0) + 1 / best.length); // empate divide o ponto
  }
  assert.ok(Math.max(...wins.values()) <= 3, JSON.stringify([...wins]));
});

test("heavy air takes 20% of the damage and nothing else", () => {
  const team = [fighter("warrior"), fighter("mage")];
  forceOf(team, NEUTRAL, true).strikers.forEach((weak, i) => {
    const free = forceOf(team).strikers[i];
    near(weak.hit, free.hit * 0.8);
    near(weak.powers[0].hit, free.powers[0].hit * 0.8);
    assert.deepEqual([weak.taken, weak.maxLife], [free.taken, free.maxLife]);
  });
});

test("a monster's defense blocks damage without making the floor harder", () => {
  const hard = { ...NEUTRAL, defense: 0.25 };
  near(damage(fighter("mage"), hard), damage(fighter("mage")) * 0.75);
  near(mob(10, 0.25).hp, mob(10).hp * 0.75);
  const team = [fighter("warrior"), fighter("mage"), fighter("archer")];
  near(clearFloor(forceOf(team, hard), 20).seconds, clearFloor(forceOf(team), 20).seconds);
  assert.equal(maxFloor(team, hard), maxFloor(team));
});

test("piercing ignores part of the defense", () => {
  const hard = { ...NEUTRAL, defense: 0.4 };
  const plain = { ...fighter("arbalist"), skills: { crossbow: 60, penetration: 0 } };
  const own = penetrationAt(50, 0); // o nível sozinho já ignora um pouco
  near(damage({ ...plain, stats: { pierce: 0.25 } }, hard), damage(plain) * (1 - 0.4 * (0.75 - own)));
});

test("penetration adds to the pieces against defense, up to the limit, and also softens physical resistance", () => {
  // Com as habilidades da Besta: as de Penetração também ganhariam dano.
  const trained = (penetration: number, pierce = 0): Fighter => ({ ...using("arbalist", "explosive", "stunBolt"), skills: { crossbow: 60, penetration }, stats: { pierce } });
  const bare = damage(trained(0));
  const hard = { ...NEUTRAL, defense: 0.4 }, own = penetrationAt(50, 60);
  near(damage(trained(60), hard), bare * (1 - 0.4 * (1 - own)));
  near(damage(trained(60, 0.25), hard), bare * (1 - 0.4 * (0.75 - own)));
  near(damage(trained(1e9, 0.6), hard), bare * (1 - 0.4 * 0.4));
  near(damage(trained(60), foe(null, "fisico")), bare * (1 - 0.15 * (1 - own)));
  near(damage(trained(60)), bare);
  near(damage({ ...fighter("warrior"), stats: { pierce: 0.25 } }, foe(null, "fisico")), damage(fighter("warrior")) * 0.85);
});

test("life steal grows with its own skill, on the passive and on the dark siphon", () => {
  const trained = (lifesteal: number): Fighter => ({ ...using("warlock", "vampiricTouch", "siphon"), skills: { dark: 60, lifesteal } });
  const [weak, strong, endless] = [10, 60, 1e9].map((skill) => strikerOf([trained(skill)], "warlock").healing);
  assert.ok(weak < strong && endless <= 0.015 + 1e-9);
  near(strong, 0.015 * effectAt(50, 60));
  assert.ok(powerIn(trained(90), "siphon").strength > powerIn(trained(10), "siphon").strength);
  near(powerIn(trained(90), "siphon").hit / powerIn(trained(10), "siphon").hit, (powerAt(50, 90) + trained(90).attack) / (powerAt(50, 10) + trained(10).attack));
  near(powerIn(trained(90), "plague").hit, powerIn(trained(10), "plague").hit);
});

test("every mastery that deals damage serves at least two of the five choices, and one of them hurts", () => {
  for (const cls of CLASS_IDS) for (const id of CLASSES[cls].skills) {
    if (!damageElement(id)) continue;
    const served = choicesOf(cls).filter((choice) => (isPassive(choice) ? PASSIVES[choice].skills.includes(id) : ABILITIES[choice].skill === id));
    assert.ok(served.length >= 2 && served.some((choice) => !isPassive(choice) && ABILITIES[choice].hit), `${cls} ${id}: ${served}`);
  }
});

test("a spell takes the damage of its own mastery and the element of it, even when plain blows do not use it", () => {
  const split = (crossbow: number, penetration: number): Fighter => ({ ...fighter("arbalist"), skills: { crossbow, penetration } });
  assert.ok(powerIn(split(60, 90), "piercing").hit > 1.5 * powerIn(split(60, 40), "piercing").hit);
  near(powerIn(split(90, 60), "piercing").hit, powerIn(split(40, 60), "piercing").hit);
  assert.equal(bestSkill(split(10, 120)), "crossbow");
  assert.ok(powerIn(using("warlock", "siphon"), "siphon", foe(null, "trevas")).useless);
  assert.equal(powerIn(fighter("arbalist"), "piercing", foe(null, "trevas")).useless, false);
});

test("more skill always means more damage", () => {
  for (const cls of CLASS_IDS) for (let skill = 10; skill < 130; skill += 5) assert.ok(damage(fighter(cls, 50, skill + 5)) > 1.02 * damage(fighter(cls, 50, skill)), `${cls} ${skill}`);
});

test("no vocation is better off ignoring its second skill at the end of the game", () => {
  const points = (level: number) => Array.from({ length: level - 10 }, (_, i) => skillCost(10 + i)).reduce((a, b) => a + b, 0);
  const level = (budget: number) => { let at = 10; for (let left = budget; left >= skillCost(at); at++) left -= skillCost(at); return at; };
  const hits = (part: number) => damage({ ...fighter("arbalist", 100), skills: { crossbow: level(points(82) * part), penetration: level(points(82) * (1 - part)) } }, { ...NEUTRAL, defense: 0.4 });
  assert.ok(hits(0.8) > hits(1) && hits(0.8) > hits(0.2));
});

test("the captain comes alone with the life of six monsters and the blows of four", () => {
  const { hp, atk } = mob(10, 0.1);
  assert.deepEqual(foesAt(10, CAPTAIN_STAGE, { foeDefense: 0.1, foeArea: 0, pattern: 0, curve: { start: 1, step: 1 } }), [{ role: "captain", hp: hp * 6, atk: atk * 4 }]);
});

// Regras aprovadas: o jogo é para 3 heróis, sozinho rende menos, e nenhuma formação domina.
const COMMON: Foe = { ...NEUTRAL, area: 0.2 };
/** Maestria de quem treina todas juntas: metade dos pontos do foco em cada. */
const halved = (skill: number) => Math.floor(10 + Math.log(1 + (1.1 ** (skill - 10) - 1) / 2) / Math.log(1.1));
const trained = (cls: ClassId, level: number, skill: number, gear: number): Fighter => ({
  ...fighter(cls, level, skill, gear), skills: Object.fromEntries(CLASSES[cls].skills.map((id) => [id, halved(skill)])),
});
const phases = { early: [10, 18, 1], middle: [50, 60, 1.45], strong: [120, 90, 1.75] };
const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

/** O melhor que o time tira por segundo, por herói na XP e no total no ouro, já com o corte das vagas vazias. */
function bestPay(team: Fighter[]): { xp: number; gold: number } {
  const best = { xp: 0, gold: 0 };
  const pay = teamPay(team.length);
  const force = forceOf(team, COMMON);
  const last = maxFloor(team, COMMON);
  // XP e ouro crescem por andar: o melhor fica perto do último vencido.
  for (let floor = Math.max(1, last - 15); floor <= last; floor++) {
    const { xp, gold } = mob(floor);
    const rate = (pay * (wavesOf(floor).reduce((sum, wave) => sum + worthOf(wave), 0) + 6)) / clearFloor(force, floor).seconds;
    best.xp = Math.max(best.xp, xp * rate * xpShare(team.length));
    best.gold = Math.max(best.gold, gold * rate);
  }
  return best;
}

for (const [phase, [level, skill, gear]] of Object.entries(phases)) {
  test(`solo and duo earn far less than a trio, and no trio dominates (${phase})`, () => {
    const squads = [...Array(2 ** CLASS_IDS.length).keys()].map((mask) => CLASS_IDS.filter((_, i) => (mask >> i) & 1)).filter((s) => s.length >= 1 && s.length <= 3);
    const rows = squads.map((s) => s.map((cls) => trained(cls, level, skill, gear))).map((team) => ({ size: team.length, tank: team.some(({ cls }) => cls === "warrior"), ...bestPay(team), max: maxFloor(team, COMMON) }));
    const xp = (size: number) => rows.filter((r) => r.size === size).map((r) => r.xp);
    const floors = (size: number) => rows.filter((r) => r.size === size).map((r) => r.max);
    const trio = average(xp(3));
    const gold = (size: number) => average(rows.filter((r) => r.size === size).map((r) => r.gold));
    // Sem piso: não importa se um herói sozinho vai mal. Só não pode render perto do trio.
    const solo = { xp: Math.max(...xp(1)) / trio, gold: gold(1) / gold(3) }, duo = { xp: average(xp(2)) / trio, gold: gold(2) / gold(3) };
    assert.ok(solo.xp <= 0.4 && solo.gold <= 0.27, JSON.stringify(solo));
    assert.ok(duo.xp <= 0.67 && duo.gold <= 0.62, JSON.stringify(duo));
    assert.ok(Math.max(...xp(2)) < Math.min(...xp(3)), "the worst trio beats the best duo");
    assert.ok(Math.max(...floors(1)) + 8 <= Math.min(...floors(3)), "every trio climbs above every solo");
    // O Guerreiro vale mais que os outros na frente, e o Igor quis assim: o limite apertado é entre times do mesmo tipo.
    const spread = (values: number[]) => Math.max(...values) / Math.min(...values);
    const withTank = (tank: boolean) => rows.filter((r) => r.size === 3 && r.tank === tank).map((r) => r.xp);
    assert.ok(spread(withTank(true)) < 1.35 && spread(withTank(false)) < 1.35, "no trio dominates");
    assert.ok(spread(xp(3)) < 1.55, "a trio without the warrior is weaker, not useless");
  });
}

test("no pair is a trap, with or without the passive: the best and the worst of a hero stay close", () => {
  const partners: ClassId[] = ["warrior", "priest", "mage"];
  for (const cls of CLASS_IDS) {
    const others = partners.filter((one) => one !== cls).slice(0, 2);
    const all = choicesOf(cls);
    const pairs = all.flatMap((a, i) => all.slice(i + 1).map((b) => [a, b]));
    const floors = pairs.map((abilities) => maxFloor([{ ...fighter(cls), abilities }, ...others.map((one) => fighter(one))], { ...NEUTRAL, area: 0.2 }));
    const gap = (heals: boolean) => { const own = floors.filter((_, i) => !heals || pairs[i].some((id) => id === "mending" || id === "lightTouch")); return Math.max(...own) - Math.min(...own); };
    // A Sacerdote só cura com as habilidades: sem nenhuma das duas, o time dura menos, e isso é escolha.
    // As duas curas juntas rendem até 7 andares a mais: com menos vida, os outros pares dela seguram menos.
    assert.ok(gap(cls === "priest") <= (cls === "priest" ? 7 : 5) && gap(false) <= (cls === "priest" ? 8 : 5), `${cls} ${floors}`);
  }
});

const priestWith = (healing: number, attack = 0): Fighter => ({ ...fighter("priest"), attack, skills: { healing, blessing: 60 }, abilities: ["mending", "lightTouch"] });

test("above level 100 each level adds 2 to the healing force, with no jump, and nothing changes below", () => {
  const touch = (level: number) => powerIn({ ...priestWith(80), level }, "lightTouch").healOne;
  const perForce = touch(100) / (powerAt(100, 80) * CLASSES.priest.damage);
  near(touch(50) / perForce, powerAt(50, 80) * CLASSES.priest.damage);
  near(touch(300) / perForce, powerAt(300, 80) * CLASSES.priest.damage + 2 * 200);
  for (let level = 1; level < 2000; level++) assert.ok(touch(level + 1) > touch(level) && touch(level + 1) < touch(level) * 1.2, `${level}`);
});

test("life and the monsters grow without jumps up to level 2000", () => {
  for (let step = 1; step < 2000; step++) {
    const now = mob(step), next = mob(step + 1);
    for (const key of ["hp", "atk", "xp", "gold"] as const) assert.ok(next[key] >= now[key] && next[key] < now[key] * 1.25, `${key} ${step}`);
    assert.ok(life(fighter("mage", step + 1)) > life(fighter("mage", step)));
  }
});

test("the priest heals as much as the healing mastery is worth, like damage", () => {
  const [low, high] = [priestWith(60), priestWith(90)];
  const grown = powerAt(50, 90) / powerAt(50, 60);
  near(powerIn(high, "mending").healAll / powerIn(low, "mending").healAll, grown);
  near(powerIn(high, "lightTouch").healOne / powerIn(low, "lightTouch").healOne, grown);
  near(powerIn(priestWith(60, powerAt(50, 60)), "lightTouch").healOne, powerIn(low, "lightTouch").healOne * 2);
});

test("the Priest's blessing grows with level and mastery, on the passive and on the Holy Aegis, and never passes its maximum", () => {
  const priest = (level: number, blessing: number): Fighter => ({ ...fighter("priest", level), skills: { healing: 60, blessing }, abilities: ["blessing", "aegis"] });
  const passive = (level: number, blessing: number) => groupPassives([priest(level, blessing)]).bonus;
  const aegis = (level: number, blessing: number) => powerIn(priest(level, blessing), "aegis").strength;
  for (const worth of [passive, aegis]) {
    assert.ok(worth(50, 60) > worth(20, 60), "sobe com o nível");
    assert.ok(worth(20, 90) > worth(20, 60), "sobe com a maestria");
  }
  assert.ok(passive(1e6, 1e6) <= 0.2 && aegis(1e6, 1e6) <= 1);
});

test("the warlock keeps up in real waves, where monsters fall in seconds", () => {
  const hunt = HUNTS.find(({ id }) => id === "bugs")!;
  const at = (cls: ClassId, skill: number, ...abilities: ChoiceId[]): Fighter => ({ ...fighter(cls, 15, skill, 1), abilities });
  const force = forceOf([at("archer", 46, "arrowRain", "rapidFire"), at("druid", 46, "iceLances", "blizzard"), at("warlock", 46, "siphon", "plague")], { ...foeOf(hunt, FLOORS), takes: {} });
  const dealt = [0, 0, 0];
  let vitals: Vital[] = [];
  for (let stage = 0; stage <= stagesOn(hunt, FLOORS); stage++) {
    const result = fight(force, FLOORS, stage, { vitals });
    result.damage.forEach((damage, i) => { dealt[i] += damage; });
    vitals = result.vitals;
  }
  const share = dealt[2] / dealt.reduce((a, b) => a + b, 0);
  assert.ok(share > 0.25 && share < 0.42, `${share}`);
});
