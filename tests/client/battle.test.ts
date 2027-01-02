import assert from "node:assert/strict";
import { test } from "node:test";
import { createBattle, type BattleScene } from "../../client/src/novo/battle.js";
import { huntControls, huntFrame, isPastBoss, leftChief, onScene } from "../../client/src/novo/hunting.js";
import { forceOf, powerIn } from "../../shared/balance.js";
import { isRanged } from "../../shared/waves.js";
import { fight, maxFloor, type CombatEvent } from "../../shared/combat.js";
import type { AbilityId } from "../../shared/abilities.js";
import type { ClassId } from "../../shared/catalog.js";
import { floorWaves, foeOf, huntById, lineupOf, stagesOn } from "../../shared/dungeons.js";
import { emptyItems, fighters, newGame, newHunt, type Hunt, type Report } from "../../shared/state.js";
import { toView, type GameView } from "../../shared/view.js";

const TICK = 0.05;

function deepFreeze<T extends object>(value: T): T {
  Object.values(value).forEach((v) => v && typeof v === "object" && deepFreeze(v));
  return Object.freeze(value);
}

function viewOf(team: ClassId[], level: number, floor: number, id = "rats" as const as GameView["hunt"]["id"], change: Partial<Hunt> = {}, abilities: Partial<Record<ClassId, [AbilityId, AbilityId]>> = {}): GameView {
  const state = newGame(team[0], 0, 1);
  state.heroes = team.map((cls) => newGame(cls, 0, 1).heroes[0]);
  for (const hero of state.heroes) {
    hero.level = level;
    for (const skill of Object.values(hero.skills)) skill.level = 40;
    hero.abilities = abilities[hero.cls] ?? hero.abilities;
  }
  state.team = team;
  state.hunt = { ...newHunt(id, floor), ...change };
  return deepFreeze(toView(state));
}

function reportWith(change: (r: Report) => void): Report {
  const report: Report = { seconds: 15, kills: 3, gold: 3, losses: 0, golden: 0, floorFrom: 1, floorTo: 1, bosses: 0, keys: {}, slain: 0, essence: 0, chests: [], trainingSeconds: 0, levels: {}, skills: {}, items: emptyItems(), materials: {}, elixirs: 0, potions: 0, wands: {}, work: {}, rested: false };
  change(report);
  return report;
}

/** Luta encenada sem sorte nem azar, como o servidor a calcula. */
const fightOf = (view: GameView, stage = view.hunt.wave, vitals = view.hunt.vitals, on?: (e: CombatEvent) => void) =>
  fight(forceOf(fighters(view), foeOf(huntById(view.hunt.id), view.hunt.floor)), view.hunt.floor, stage, { roll: () => 0.5, vitals, on });

function setup(options = {}, tick = TICK) {
  const calls: { name: string; args: any[]; at: number }[] = [];
  let time = 0;
  const scene = new Proxy({}, { get: (_t, name: string) => (...args: any[]) => { calls.push({ name, args, at: time }); } }) as BattleScene;
  const battle = createBattle(scene, () => 0.5, options);
  return {
    battle, calls,
    of: (name: string) => calls.filter((c) => c.name === name),
    run(seconds: number) {
      for (const end = time + seconds; time < end - 1e-9; ) { time += tick; battle.tick(tick); }
    },
  };
}

for (const [name, team, level, floor] of [
  ["a beginner", ["mage"], 1, 1],
  ["a trio", ["warrior", "druid", "mage"], 50, 10],
  ["a group far too strong", ["warrior", "archer", "mage"], 200, 1],
  ["healer, drain and crossbow", ["arbalist", "priest", "warlock"], 50, 10],
] as [string, ClassId[], number, number][]) {
  test(`a won wave lasts what the rules say (${name})`, () => {
    const t = setup();
    const view = viewOf(team, level, floor);
    const { win, seconds, vitals } = fightOf(view);
    const again = fightOf(view, 1, vitals).seconds;
    assert.ok(win);
    t.battle.setView(view, null);
    t.run(seconds + again + 1);
    const [first, second, third] = t.of("wave").map((c) => c.at);
    assert.ok(Math.abs(second - first - seconds) <= 0.11, `${second - first} != ${seconds}`);
    assert.ok(Math.abs(third - second - again) <= 0.11);
    assert.equal(t.of("kill").filter((c) => c.at <= second).length, lineupOf(huntById("rats"), floor, 0).length);
  });
}

test("area blows hurt who stands with the target, spare the other group, and a single target blow hurts nobody else", () => {
  for (const [cls, pair, splashes] of [["archer", ["arrowRain", "rapidFire"], true], ["arbalist", ["piercing", "finisher"], false]] as [ClassId, [AbilityId, AbilityId], boolean][]) {
    const t = setup();
    t.battle.setView(viewOf([cls], 40, 1, "orcs", {}, { [cls]: pair }), null);
    while (!t.of("kill").length && t.of("hit").every((c) => !c.args[3].ability)) t.run(TICK);
    assert.equal(t.of("splash").length > 0, splashes, cls);
    const [target] = t.of("hit").find((c) => c.args[3].ability)!.args;
    const others = t.of("wave")[0].args[1].filter((mob: any) => mob !== target);
    const [beside, apart] = [true, false].map((same) => others.filter((mob: any) => (isRanged(mob.role) === isRanged(target.role)) === same));
    assert.ok(beside.length && apart.length, "a onda tem os dois grupos");
    assert.ok(beside.every((mob: any) => mob.hp < mob.max === splashes), cls);
    assert.ok(apart.every((mob: any) => mob.hp === mob.max), cls);
  }
});

test("the scene shows the element that fits the monster and the auras of the group", () => {
  const t = setup();
  const hurt = { life: 0.5, ready: { ironAura: 0, warAura: 0 } };
  t.battle.setView(viewOf(["warrior", "priest", "mage"], 20, 3, "rats", { vitals: [hurt, hurt, hurt] }, { warrior: ["ironAura", "warAura"], priest: ["mending", "lightTouch"] }), null);
  t.run(25);
  assert.ok(t.of("attack").some((c) => c.args[0] === "mage" && c.args[1] === "lightning"));
  assert.ok(t.of("hit").some((c) => c.args[1] === "lightning" && c.args[3].edge > 1));
  assert.deepEqual(t.of("aura").slice(0, 2).map((c) => [c.args[0], c.args[1], c.args[3].length]), [["warrior", "ironAura", 1], ["warrior", "warAura", 1]]);
  assert.ok(t.of("heal").length > 0 && t.of("heal").every((c) => c.args[0] === "priest"));
});

test("only a boss fight has a meter, and it counts exactly what the scene shows", () => {
  const waves = setup();
  waves.battle.setView(viewOf(["warrior"], 20, 3), null);
  waves.run(4);
  assert.equal(waves.battle.shown()!.duel, null);

  const t = setup();
  t.battle.setView(viewOf(["warrior", "priest", "warlock"], 60, 10, "rats", { challenge: true }, { priest: ["judgment", "mending"] }), null);
  t.run(1);
  assert.equal(t.battle.shown()!.duel!.seconds, 0, "a caminhada não conta");
  t.run(12);
  const { seconds, hp, max, heroes } = t.battle.shown()!.duel!;
  const total = (deed: "damage" | "taken" | "healed") => Object.values(heroes).reduce((sum, h) => sum + h[deed], 0);
  const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, b), `${a} != ${b}`);
  assert.ok(seconds > 0 && hp < max);
  near(total("damage"), max - hp);
  assert.ok(total("taken") > 0);
  near(total("taken"), t.of("mobAttack").flatMap((c) => c.args[1]).reduce((sum: number, h: any) => sum + h.amount, 0));
  near(total("healed"), t.of("heal").reduce((sum, c) => sum + c.args[2], 0));
});

test("the scene plays every event of the fight, at its time, with the lives the rules give", () => {
  const t = setup();
  const view = viewOf(["warrior", "druid", "mage"], 50, 10, "ossuary");
  const events: CombatEvent[] = [];
  fightOf(view, 0, [], (e) => events.push(e));
  t.battle.setView(view, null);
  while (t.of("wave").length < 2) t.run(TICK);
  const until = t.of("wave")[1].at;
  const played = (name: string) => t.of(name).filter((c) => c.at <= until);
  const count = (type: CombatEvent["type"]) => events.filter((e) => e.type === type).length;
  assert.equal(played("hit").filter((c) => c.args[3].ability).length, count("spell"));
  assert.equal(played("unleash").length, count("spell"));
  assert.equal(played("cast").length, count("cast"));
  assert.equal(played("aura").length, count("aura"));
  assert.equal(played("hit").filter((c) => !c.args[3].ability).length, count("hit"));
  assert.equal(played("mobAttack").length, count("mobs") + count("shots"));
  assert.equal(played("mobShoot").length, events.reduce((sum, e) => sum + (e.type === "shots" ? e.shots.length : 0), 0));
  const blows = events.flatMap((e) => (e.type === "mobs" ? [{ at: e.at, hits: e.hits }] : e.type === "shots" ? [{ at: e.at, hits: e.shots }] : []));
  played("mobAttack").forEach((c, i) => {
    assert.ok(Math.abs(c.at - blows[i].at - 1.9 ) < 0.11, "marcha e depois a luta");
    assert.deepEqual(c.args[1].map((h: any) => h.amount), blows[i].hits.map((h) => h.amount));
  });
  const last = blows.at(-1)!.hits.at(-1)!;
  const shown = t.of("draw").filter((c) => c.at < until).at(-1)!.args[2].lives;
  assert.equal(Object.keys(shown).length, 3);
  assert.ok(last.life > 0);
});

test("an area attack is announced before it lands on everyone", () => {
  const t = setup();
  t.battle.setView(viewOf(["warrior", "druid", "mage"], 40, 10, "ossuary"), null);
  t.run(60);
  const sweeps = t.of("mobAttack").filter((c) => c.args[2]);
  assert.ok(sweeps.length > 0);
  assert.equal(sweeps[0].args[1].length, 3);
  const warned = t.of("warn")[0];
  assert.ok(sweeps[0].at - warned.at > 0.8 && sweeps[0].at - warned.at < 1);
  assert.equal(warned.args[0], "Flecha perfurante");
  assert.ok(warned.args[2].every((m: any) => m.role === "caster" || m.role === "captain"));
});

test("an ability is cast, leaves the hero and only then lands", () => {
  for (const id of ["meteor", "thunderbolt"] as AbilityId[]) {
    const t = setup();
    const view = viewOf(["mage"], 50, 10, "ossuary", {}, { mage: [id, "combustion"] });
    t.battle.setView(view, null);
    t.run(30);
    const cast = t.of("cast").find((c) => c.args[1] === id)!, left = t.of("unleash").find((c) => c.args[1] === id)!;
    const lands = t.of("hit").find((c) => c.args[3].ability === id)!;
    assert.ok(Math.abs(lands.at - cast.at - powerIn(fighters(view)[0], id).cast) < 0.11, id);
    assert.ok(left.at > cast.at && Math.abs(lands.at - left.at - left.args[3]) < 0.11, id);
  }
});

test("burning, stunning and marking reach the scene with the monsters they hit", () => {
  const t = setup();
  const pairs = { mage: ["combustion", "meteor"], druid: ["quake", "blizzard"], archer: ["hunterMark", "arrowRain"] } as const;
  t.battle.setView(viewOf(["mage", "druid", "archer"], 50, 4, "quarry", {}, pairs as any), null);
  t.run(60);
  assert.ok(t.of("burn").length > 0 && t.of("burn").every((c) => c.args[1] === "combustion" && c.args[2] > 0));
  assert.deepEqual([...new Set(t.of("curse").map((c) => `${c.args[1]} ${c.args[2]}`))].sort(), ["blizzard slow", "hunterMark mark", "quake stun"]);
  assert.ok(t.of("curse").every((c) => c.args[3] > 0));
});

test("a lost wave drops every hero and tells the group fell", () => {
  const t = setup();
  const floor = maxFloor(fighters(viewOf(["druid", "mage"], 20, 1))) + 40;
  const view = viewOf(["druid", "mage"], 20, floor);
  t.battle.setView(view, null);
  t.run(fightOf(view).seconds + 0.1);
  assert.deepEqual(t.of("fall").map((c) => c.args[0]), ["druid", "mage"]);
  assert.ok(t.of("draw").some((c) => c.args[2].lives.mage === 0 && c.args[2].lives.druid === 0));
  assert.ok(t.of("banner").some((c) => /caiu/.test(c.args[0])));
  assert.ok(t.of("kill").length < 3);
});

test("a new team or hunt starts a new wave at once; a new floor waits", () => {
  const t = setup();
  t.battle.setView(viewOf(["mage"], 30, 10), null);
  t.run(3);
  t.battle.setView(viewOf(["mage"], 30, 11), null);
  assert.equal(t.of("wave").length, 1);
  t.battle.setView(viewOf(["mage"], 30, 11, "bugs"), null);
  assert.equal(t.of("wave").length, 2);
  assert.equal(t.of("wave")[1].args[0], "bugs");
  t.battle.setView(viewOf(["mage", "druid"], 30, 11, "bugs"), null);
  assert.equal(t.of("wave").length, 3);
  assert.match(t.of("banner").at(-1)!.args[0], /11/);
});

test("the waves of the floor lead to a lone boss, and life carries over until it falls", () => {
  const t = setup();
  const view = viewOf(["warrior"], 100, 8);
  const waves = floorWaves(huntById("rats"), 8), WAVES = waves.length;
  t.battle.setView(view, null);
  while (t.of("wave").length < WAVES + 2) t.run(1);
  t.run(0.2);
  const packs = t.of("wave").map((c) => c.args[1]);
  assert.deepEqual(packs.slice(0, WAVES + 1).map((mobs) => [mobs.length, mobs[0].boss]), [...waves.map((wave) => [wave.length, false]), [1, true]]);
  const lifeAt = (n: number) => t.of("draw").find((c) => c.at > t.of("wave")[n].at)!.args[2].lives.warrior;
  for (let n = 1; n <= WAVES; n++) assert.ok(lifeAt(n) < lifeAt(n - 1), `fight ${n}`);
  assert.equal(lifeAt(WAVES + 1), 1);
  assert.ok(t.of("draw").some((c) => /^Ladrão$/.test(c.args[2].boss?.name)));
  assert.match(t.of("draw").at(-1)!.args[2].place, /Andar 9/);
});

test("the scene starts where the server is, and only catches up when it is far behind", () => {
  const t = setup();
  t.battle.setView(viewOf(["warrior"], 100, 10, "rats", { wave: 2, vitals: [{ life: 0.5, ready: { whirl: 3, ironAura: 3 } }] }), null);
  t.run(0.1);
  const hud = () => t.of("draw").at(-1)!.args[2];
  assert.deepEqual([hud().stage, hud().lives.warrior], [2, 0.5]);
  t.battle.setView(viewOf(["warrior"], 100, 10, "rats", { wave: 3, vitals: [{ life: 0.5, ready: { whirl: 3, ironAura: 3 } }] }), null);
  while (t.of("wave").length < 2) t.run(1);
  assert.equal(hud().stage, 3);
  t.battle.setView(viewOf(["warrior"], 100, 8, "rats", { wave: 4, vitals: [{ life: 0.3, ready: { whirl: 3, ironAura: 3 } }] }), null);
  while (t.of("wave").length < 3) t.run(1);
  t.run(0.1);
  assert.deepEqual([hud().stage, hud().lives.warrior, hud().place], [4, 0.3, "Porão · Andar 8"]);
});

test("signing in again starts a new wave without turning the scene's clock back", () => {
  const t = setup();
  t.battle.setView(viewOf(["mage"], 30, 10), null);
  t.run(20);
  const last = t.of("draw").at(-1)!.args[0];
  const waves = t.of("wave").length;
  t.battle.reset();
  t.run(1);
  assert.equal(t.of("draw").at(-1)!.args[0], last, "nothing is drawn while signed out");
  t.battle.setView(viewOf(["mage"], 30, 10), null);
  t.run(0.1);
  assert.equal(t.of("wave").length, waves + 1);
  assert.equal(t.of("wave").at(-1)!.args[2], true);
  assert.ok(t.of("draw").at(-1)!.args[0] > last);
});

test("coming back to a sleeping tab does not pile up blows", () => {
  const t = setup();
  t.battle.setView(viewOf(["mage"], 30, 10), null);
  t.run(2.5);
  const before = t.calls.length;
  t.battle.tick(3600);
  assert.ok(t.calls.length - before < 8);
  assert.equal(t.of("draw").at(-1)!.args[1], TICK);
});

test("items and golden monsters show up only when the server reports them", () => {
  const t = setup();
  const view = viewOf(["mage"], 60, 5);
  t.battle.setView(view, null);
  t.run(60);
  assert.ok(t.of("kill").every((c) => !c.args[1]));
  assert.ok(t.of("wave").every((c) => c.args[1].every((m: any) => !m.golden)));
  t.battle.setView(view, reportWith((r) => { r.items[2][3] = 1; r.golden = 1; }));
  t.run(60);
  assert.deepEqual(t.of("kill").map((c) => c.args[1]).filter(Boolean), [{ kind: 2, tier: 3 }]);
  assert.equal(t.of("wave").flatMap((c) => c.args[1]).filter((m: any) => m.golden).length, 1);
});

test("a level gained on the server is celebrated", () => {
  const t = setup();
  t.battle.setView(viewOf(["mage"], 30, 5), null);
  assert.equal(t.of("levelUp").length, 0);
  t.battle.setView(viewOf(["mage"], 31, 5), null);
  assert.deepEqual(t.of("levelUp")[0].args, ["mage", 31]);
});

test("the fight is the same at 30, 60 and 144 frames per second, always in steps of 1/60 s", () => {
  const played = [30, 60, 144].map((fps) => {
    const t = setup({}, 1 / fps);
    t.battle.setView(viewOf(["warrior", "druid", "mage"], 50, 10), null);
    t.run(12);
    assert.ok(t.of("step").every((c) => c.args[1] === 1 / 60));
    assert.ok(t.of("draw").every((c) => c.args[3] >= 0 && c.args[3] <= 1));
    const times = t.of("draw").map((c) => c.args[0]);
    assert.ok(times.every((at, i) => !i || at >= times[i - 1]), "o relógio da cena nunca volta");
    return t.calls.filter((c) => c.name === "hit" && c.at < 11.9).map((c) => c.args[2]);
  });
  assert.ok(played[0].length > 5);
  assert.deepEqual(played[0], played[1]);
  assert.deepEqual(played[1], played[2]);
});

test("strong blows hold the scene for an instant without delaying the fight", () => {
  const waves = [false, true].map((hitstop) => {
    const t = setup({ hitstop }, 1 / 60);
    t.battle.setView(viewOf(["warrior", "druid", "mage"], 50, 10), null);
    t.run(60);
    const times = t.of("draw").map((c) => c.args[0]);
    assert.equal(times.some((at, i) => i > 0 && at === times[i - 1]), hitstop);
    return t.of("wave").map((c) => c.at);
  });
  assert.equal(waves[0].length, waves[1].length);
  waves[0].forEach((at, i) => assert.ok(Math.abs(at - waves[1][i]) < 0.12, `onda ${i}`));
});

test("the panel counts down each ability from its last use", () => {
  const view = viewOf(["mage"], 50, 10, "ossuary");
  const { battle, of, run } = setup();
  battle.setView(view, null);
  run(2.2);
  const used = view.heroes[0].abilities[0] as AbilityId;
  const { cooldown } = powerIn(fighters(view)[0], used);
  for (let i = 0; i < 400 && !((battle.shown()!.waits.mage?.[used] ?? 0) > 0); i++) run(TICK);
  const first = battle.shown()!.waits.mage!;
  assert.equal(Object.keys(first).length, 2);
  assert.ok(first[used]! > 0 && first[used]! <= cooldown, "depois do primeiro uso, recarrega");
  run(1);
  assert.ok(Math.abs(first[used]! - 1 - battle.shown()!.waits.mage![used]) < 0.06);
  let peak = 0;
  for (let i = 0; i < 400; i++) { run(TICK); peak = Math.max(peak, battle.shown()!.waits.mage![used]!); }
  assert.ok(of("unleash").length > 0);
  assert.ok(peak > cooldown * 0.9 && peak <= cooldown + 1e-9, "volta ao começo depois do uso");
});

test("the scene is told how late each slow hero arrives", () => {
  const t = setup();
  const view = viewOf(["warrior", "mage"], 50, 10);
  const [front, mage] = forceOf(fighters(view), foeOf(huntById(view.hunt.id), view.hunt.floor)).strikers;
  t.battle.setView(view, null);
  t.run(1);
  const late = t.of("wave")[0].args[4];
  assert.deepEqual(Object.keys(late), ["mage"]);
  assert.ok(Math.abs(late.mage - (mage.walk - front.walk)) < 1e-9, `${late.mage}`);
});

test("ordering the boss starts its fight at once, and the scene goes back to floor 10 only after it", () => {
  const t = setup();
  t.battle.setView(viewOf(["warrior"], 100, 10, "rats", { wave: 2 }), null);
  t.run(1);
  t.battle.setView(viewOf(["warrior"], 100, 10, "rats", { challenge: true }), null);
  t.run(0.1);
  const mobs = t.of("wave").at(-1)!.args[1];
  assert.deepEqual([mobs.length, mobs[0].role, mobs[0].boss], [1, "boss", true]);
  assert.equal(t.of("draw").at(-1)!.args[2].boss.name, "Ladrão");
  t.battle.setView(viewOf(["warrior"], 100, 10, "rats"), null); // o servidor já resolveu
  const staged = t.of("wave").length;
  t.run(0.5);
  assert.equal(t.of("wave").length, staged, "a cena toca a luta até o fim");
  while (t.of("wave").length === staged) t.run(1);
  assert.ok(t.of("banner").some((c) => c.args[0] === "Boss derrotado"));
  assert.equal(t.of("wave").at(-1)!.args[1][0].boss, false);
});

test("the map leaves the boss together with the scene, without waiting for the server", () => {
  const t = setup();
  const boss = viewOf(["warrior"], 100, 10, "rats", { challenge: true });
  const map = (view: GameView) => huntControls(onScene(view, t.battle.shown()), isPastBoss(view, t.battle.shown()));
  t.battle.setView(boss, null);
  assert.match(map(boss), /Em luta/);
  assert.equal(isPastBoss(boss, t.battle.shown()), false);
  const staged = t.of("wave").length;
  while (t.of("wave").length === staged) t.run(1);
  // O servidor ainda diz boss: o mapa já mostra o andar 10, mas nenhum clique pode gastar a chave.
  assert.equal(isPastBoss(boss, t.battle.shown()), true);
  assert.doesNotMatch(map(boss), /Em luta/);
  assert.match(map(boss), /aria-label="Andar 10[^"]*o time está aqui/);
  assert.doesNotMatch(huntFrame(onScene(boss, t.battle.shown())), /Luta com o boss/);
  assert.equal(map(boss).match(/data-do="floor"[^>]*disabled/g)!.length, 10);
  assert.match(map(boss), /data-do="boss"[^>]*disabled/);
  const back = viewOf(["warrior"], 100, 10, "rats");
  t.battle.setView(back, null);
  assert.equal(isPastBoss(back, t.battle.shown()), false);
  assert.doesNotMatch(map(back), /data-floor="1"[^>]*disabled/);
});

test("a boss in sequence plays one fight after the other, without going back to the floor or starting twice", () => {
  const boss = (keys: number, repeat = true): GameView => ({ ...viewOf(["warrior"], 100, 10, "rats", { challenge: true, repeat }), keys: { rats: keys } });
  for (const serverFirst of [true, false]) {
    const t = setup();
    t.battle.setView(boss(2), null);
    const waves = () => t.of("wave").length;
    const first = waves();
    if (serverFirst) t.battle.setView(boss(1), null);
    assert.equal(waves(), first, "a luta de agora vai até o fim");
    while (waves() === first) t.run(1);
    if (!serverFirst) {
      assert.equal(isPastBoss(boss(2), t.battle.shown()), false);
      t.battle.setView(boss(1), null);
    }
    assert.equal(waves(), first + 1);
    assert.equal(t.of("wave").at(-1)!.args[1][0].boss, true);
  }
});

test("a fight the scene started early is dropped when the server says the sequence ended", () => {
  const t = setup();
  const boss = { ...viewOf(["warrior"], 100, 10, "rats", { challenge: true, repeat: true }), keys: { rats: 2 } } as GameView;
  t.battle.setView(boss, null);
  const first = t.of("wave").length;
  while (t.of("wave").length === first) t.run(1);
  assert.equal(t.battle.shown()!.foreseen, true);
  t.battle.setView({ ...viewOf(["warrior"], 100, 10, "rats"), keys: { rats: 2 } } as GameView, null);
  assert.equal(t.battle.shown()!.foreseen, false);
  assert.equal(t.of("wave").at(-1)!.args[1][0].boss, false);
});

test("without a key left, or with the sequence off, the scene goes back to the floor", () => {
  for (const [keys, repeat] of [[0, true], [3, false]] as const) {
    const t = setup();
    t.battle.setView({ ...viewOf(["warrior"], 100, 10, "rats", { challenge: true, repeat }), keys: { rats: keys } }, null);
    const first = t.of("wave").length;
    while (t.of("wave").length === first) t.run(1);
    assert.equal(t.of("wave").at(-1)!.args[1][0].boss, false);
  }
});

test("while the scene still plays the boss, the map stays on it even if the server is done", () => {
  const t = setup();
  t.battle.setView(viewOf(["warrior"], 100, 10, "rats", { challenge: true }), null);
  const done = viewOf(["warrior"], 100, 10, "rats");
  t.battle.setView(done, null);
  assert.match(huntControls(onScene(done, t.battle.shown())), /Em luta/);
});

test("a hero who enters mid-floor shows the recharge at once, and the hurt one the life they had", () => {
  const t = setup();
  const view = viewOf(["warrior", "mage"], 100, 10, "rats", { wave: 2 });
  t.battle.setView(view, null);
  t.battle.setView(viewOf(["warrior", "druid"], 100, 10, "rats", { wave: 2, vitals: [{ life: 0.3, ready: { whirl: 4, ironAura: 2 } }, { life: 1, ready: { frostWave: 9 } }] } as Partial<Hunt>), null);
  const { lives, waits } = t.battle.shown()!;
  assert.equal(lives.warrior, 0.3);
  assert.ok((waits.warrior as Record<string, number>).whirl >= 4);
  assert.ok((waits.druid as Record<string, number>).frostWave >= 9);
});

test("leaving the screen and coming back finds the boss fight where it would be, and never from the start", () => {
  const boss = viewOf(["warrior", "mage", "priest"], 8, 10, "rats", { challenge: true });
  const state = (t: ReturnType<typeof setup>) => { const { boss: foe, lives } = t.of("draw").at(-1)!.args[2]; return [foe.mob.hp, { ...lives }]; };
  const stayed = setup(), left = setup();
  for (const t of [stayed, left]) t.battle.setView(boss, null, 0);
  stayed.run(14);
  left.run(5);
  left.battle.reset();
  left.battle.setView(boss, null, 14);
  left.battle.tick(0);
  const { hp, max } = left.of("draw").at(-1)!.args[2].boss.mob;
  assert.ok(hp > 0 && hp < max);
  assert.deepEqual(state(left), state(stayed));
  // Passado do fim: ainda encena o desfecho, em vez de recomeçar.
  const late = setup();
  late.battle.setView(boss, null, 5000);
  assert.ok(!late.of("banner").some((c) => /derrotado|caiu/.test(c.args[0])));
  late.run(4);
  assert.ok(late.of("banner").some((c) => /derrotado|caiu/.test(c.args[0])));
});

test("the map moves on as soon as the captain falls on screen, without waiting for the server", () => {
  const t = setup();
  const view = viewOf(["warrior", "druid", "mage"], 100, 3);
  t.battle.setView(view, null);
  const captainFell = () => t.of("banner").some((c) => /derrotado/.test(c.args[0]));
  while (!captainFell()) {
    assert.equal(t.battle.shown()!.pin, 3);
    assert.equal(t.battle.shown()!.beaten, 0);
    t.run(TICK);
  }
  assert.equal(t.battle.shown()!.pin, 4);
  assert.equal(t.battle.shown()!.beaten, 3);
  t.battle.setView(viewOf(["warrior", "druid", "mage"], 100, 1, "bugs"), null);
  assert.equal(t.battle.shown()!.beaten, 0);
});

test("a floor picked by the player starts its fight at once", () => {
  const t = setup();
  t.battle.setView(viewOf(["warrior"], 100, 8), null);
  t.run(1);
  const waves = t.of("wave").length;
  t.battle.jump(viewOf(["warrior"], 100, 9));
  assert.equal(t.of("wave").length, waves + 1);
  assert.equal(t.battle.shown()!.floor, 9);
  assert.equal(t.battle.shown()!.pin, 9);
});

test("a new floor shows every ability ready while the group still walks to it", () => {
  const t = setup();
  t.battle.setView(viewOf(["mage"], 50, 10, "ossuary"), null);
  t.run(5);
  assert.ok(Object.values(t.battle.shown()!.waits.mage!).some((wait) => wait > 0), "já usou e está recarregando");
  t.battle.jump(viewOf(["mage"], 50, 9, "ossuary"));
  assert.ok(Object.values(t.battle.shown()!.waits.mage ?? {}).every((wait) => wait === 0), JSON.stringify(t.battle.shown()!.waits.mage));
});

test("the scene warns before each boss skill, shows whom it caught and brings the called monsters", () => {
  const t = setup();
  const view = viewOf(["warrior", "mage", "archer"], 60, 10, "emberNest", { challenge: true });
  t.battle.setView(view, null);
  t.run(60);
  const skills = t.of("bossSkill"), [first] = skills;
  assert.deepEqual([...new Set(skills.map((c) => c.args[0]))].sort(), ["push", "summon"]);
  assert.ok(t.of("warn").some((c) => c.args[0] === "Chamado da Horda" && Math.abs(first.at - c.at - 0.9) <= 0.11));
  assert.equal(t.of("wave")[0].args[1].length, 1);
  const [, boss, , called] = first.args;
  assert.ok(boss.boss && called.length === 3 && called.every((mob: { boss: boolean; golden: boolean }) => !mob.boss && !mob.golden));
  assert.ok(called.every((mob: unknown) => t.of("kill").some((c) => c.args[0] === mob)));
  assert.ok(skills.some((c) => c.args[0] === "push" && c.args[2].length === 3));
});

test("a silenced hero shows the seconds left, and the silence does not reach the next fight", () => {
  const t = setup();
  t.battle.setView(viewOf(["warrior", "mage", "archer"], 60, 10, "sewer", { challenge: true }), null);
  const silenced = () => t.of("bossSkill").findLast((c) => c.args[0] === "silence");
  assert.deepEqual(t.battle.shown()!.mutes, {});
  for (let i = 0; i < 600 && !silenced(); i++) t.run(TICK);
  const caught: { cls: ClassId; lasts: number }[] = silenced()!.args[2];
  assert.deepEqual(Object.keys(t.battle.shown()!.mutes).sort(), caught.map(({ cls }) => cls).sort());
  for (const { cls, lasts } of caught) assert.ok(Math.abs(t.battle.shown()!.mutes[cls]! - lasts) < 0.2);
  t.battle.jump(viewOf(["warrior", "mage", "archer"], 60, 9, "sewer"));
  assert.deepEqual(t.battle.shown()!.mutes, {});
});

test("after a chief, a team that was training waits for the server instead of starting a hunt that does not exist", () => {
  const back = newHunt("rats", 1);
  const chief = (training: boolean) => viewOf(["mage"], 1, 10, "rats", { challenge: true, shielded: true, summon: { boss: "voltharion", difficulty: "easy", back, ...(training && { training }) } });
  const trained = setup(), hunted = setup();
  trained.battle.setView(chief(true), null);
  hunted.battle.setView(chief(false), null);
  for (const one of [trained, hunted]) one.run(600);
  const shown = trained.battle.shown()!;
  assert.deepEqual([shown.over, shown.hunt.summon?.boss, trained.of("wave").length], [true, "voltharion", 1]);
  assert.ok(hunted.of("wave").length > 1 && !hunted.battle.shown()!.over, "quem caçava volta à caçada");
});

test("only a chief fight that ends in training sends the player back to the Chefes screen", () => {
  const chief = viewOf(["mage"], 1, 10, "rats", { summon: { boss: "voltharion", difficulty: "easy", back: newHunt("rats", 1), training: true } });
  const hunting = viewOf(["mage"], 1, 1), training = { ...hunting, activity: "training" as const };
  assert.deepEqual([leftChief(chief, training), leftChief(chief, hunting), leftChief(hunting, training), leftChief(null, training), leftChief(chief, chief)], [true, false, false, false, false]);
});
