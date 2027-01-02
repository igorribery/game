import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { newGame } from "../../shared/state.js";
import { registerUser, startTestServer, type TestServer } from "./helpers.js";

const HOUR = 3_600_000;
let server: TestServer;
let now = Date.UTC(2027, 0, 1);
let nextId = 0;

before(async () => {
  server = await startTestServer();
  const { setClock } = await import("../../server/src/services/gameService.js");
  setClock(() => now);
});
after(() => server.close());

async function player(cls: string | null = "mage") {
  const { token, userId } = await registerUser(server.url);
  const call = async (path: string, body?: object) => {
    const res = await fetch(`${server.url}/api/game${path}`, {
      method: body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: body && JSON.stringify({ requestId: `request-${nextId++}`, ...body }),
    });
    return { status: res.status, body: await res.json() };
  };
  if (cls) {
    assert.equal((await call("/start", { look: "king", name: `Teste${userId}` })).status, 200);
    // Cada teste parte de um herói só, da vocação que ele pede.
    await edit(userId, (s) => {
      s.heroes = s.heroes.filter((h: any) => h.cls === cls);
      s.team = [cls];
      s.activity = "dungeon"; // o reino nasce parado; os testes partem do herói já caçando
    });
  }
  return { userId, call, game: async () => (await call("")).body.game };
}

/** Muda o estado salvo direto no banco de teste. */
async function edit(userId: number, change: (state: any) => void) {
  const { getDb } = await import("../../server/src/db/database.js");
  const row = getDb().prepare("SELECT state_json FROM games WHERE user_id = ?").get(userId) as { state_json: string };
  const state = JSON.parse(row.state_json);
  change(state);
  getDb().prepare("UPDATE games SET state_json = ? WHERE user_id = ?").run(JSON.stringify(state), userId);
}

test("the game needs a login", async () => {
  assert.equal((await fetch(`${server.url}/api/game`)).status, 401);
});

test("a new account has no game until it picks who rules, once", async () => {
  const p = await player(null);
  assert.deepEqual((await p.call("")).body, { ok: true, now, game: null });
  assert.equal((await p.call("/sell", { kind: 0, tier: 0, count: 1 })).status, 400);
  assert.equal((await p.call("/start", { look: "wizard", name: "Teste" })).status, 400);
  for (const name of ["<img src=x>", "a", null, undefined]) assert.equal((await p.call("/start", { look: "queen", name })).status, 400);
  const { game: started } = (await p.call("/start", { look: "queen", name: "Ana" })).body;
  assert.deepEqual([started.heroes.length, started.team, started.ruler], [7, ["warrior", "priest", "mage"], { look: "queen", name: "Ana" }]);
  assert.equal(started.activity, "idle");
  assert.equal((await p.call("/start", { look: "king", name: "Teste" })).status, 400);
  const game = await p.game();
  assert.equal("seed" in game || "brewSeed" in game || "requests" in game, false);
});

test("two kingdoms cannot have a ruler with the same name, whatever the capitals", async () => {
  const first = await player(null), second = await player(null);
  assert.equal((await first.call("/start", { look: "queen", name: "Joana" })).status, 200);
  const refused = await second.call("/start", { look: "king", name: "  JOANA " });
  assert.equal(refused.status, 400);
  assert.match(refused.body.error, /já está em uso/);
  assert.equal(await second.game(), null);
  assert.equal((await second.call("/start", { look: "king", name: "Joao" })).status, 200);
  await edit(second.userId, (s) => { s.ruler = null; });
  assert.equal((await second.call("/ruler", { look: "king", name: "joana" })).status, 400, "conta antiga também");
  assert.equal((await second.call("/ruler", { look: "king", name: "Joao" })).status, 200);
});

test("time passes on the server and only once", async () => {
  const p = await player();
  now += HOUR;
  const answer = (await p.call("")).body;
  const first = answer.game;
  assert.ok(first.gold > 0 && first.kills > 0);
  assert.equal(answer.report.kills, first.kills);
  assert.deepEqual(await p.game(), first);
});

test("a repeated request counts once", async () => {
  const p = await player();
  await edit(p.userId, (s) => { s.seed = 1; s.bag[0][0] = 9; s.gold = 1000; }); // com o sorteio fixo, a fusão sempre dá certo
  const body = { requestId: "same-request", kind: 0, tier: 0, boost: 0, all: false };
  const first = await p.call("/fuse", body);
  const second = await p.call("/fuse", body);
  assert.deepEqual([first.status, second.status], [200, 200]);
  assert.deepEqual(first.body.result, { made: 1, failed: 0, spent: 40 });
  assert.equal(second.body.game.bag[0][0], 6);
  assert.equal(second.body.game.gold, 960);
});

test("two open tabs earn the same as one", async () => {
  const one = await player(), two = await player();
  await edit(two.userId, (s) => { s.seed = 1; });
  await edit(one.userId, (s) => { s.seed = 1; });
  for (let i = 0; i < 40; i++) {
    now += 15_000;
    await one.game();
    await Promise.all([two.game(), two.game()]);
  }
  const { seenAt: a, ruler: c, ...first } = await one.game(), { seenAt: b, ruler: d, ...second } = await two.game();
  assert.deepEqual(second, first);
});

test("no request creates gold, items or levels", async () => {
  const p = await player();
  await edit(p.userId, (s) => { s.bag[49][1] = 2; s.gold = 50; });
  const before = await p.game();
  const attempts: [string, object][] = [
    ...[-1, 1.5, "1e9", null, 3, true].map((count): [string, object] => ["/sell", { kind: 49, tier: 1, count }]),
    ["/melt", { kind: 486, tier: 1, count: 1 }],
    ["/sell", { kind: 49, tier: "ouro", count: 1 }],
    ["/sell", { kind: "__proto__", tier: 1, count: 1 }],
    ["/team", { team: ["mage", "druid", "warrior", "archer"] }],
    ["/team", { team: "mage" }],
    ["/focus", { cls: "mage", skill: "attack" }],
    ["/focus", { cls: "mage" }],
    ["/ability", { cls: "mage", slot: 0, ability: "whirl" }],
    ["/ability", { cls: "mage", slot: 2, ability: "chain" }],
    ["/ability", { cls: "mage", slot: "0", ability: "chain" }],
    ["/ability", { cls: "mage", slot: 0, ability: "__proto__" }],
    ["/ability", { cls: "warrior", slot: 0, ability: "whirl" }],
    ["/hunt", { id: "dragons", floor: 80, locked: false }],
    ["/hunt", { id: "rats", floor: 2, locked: false }],
    ["/equip", { cls: "mage", kind: 49, tier: 6 }],
    ["/fuse", { kind: 49, tier: 1, boost: 0, all: false }],
    ["/fuse", { kind: 49, tier: 1, boost: -4, all: false }],
    ["/mix", { tier: 1, picks: [{ kind: 49, count: 10 }] }],
    ["/mix", { tier: 1, picks: [{ kind: 49, count: 20 }, { kind: 49, count: -10 }] }],
    ["/mix", { tier: 0, picks: [{ kind: "__proto__", count: 10 }] }],
    ["/mix", {}],
    ["/unequip", { cls: "mage", slot: 0 }],
    ["/unequip", { cls: "warrior", slot: 0 }],
    ["/forge", { kind: 49, tier: 0, count: 1 }],
    ["/forge", { kind: 49, tier: 0, count: -1 }],
    ["/forge", { grade: 1, count: 1 }],
    ["/brew", { grade: 1, count: -1 }],
    ["/brew", { grade: "1", count: 1 }],
    ["/cancel", { index: 0, grade: 1 }],
    ...[-1, 0, 1.5, "1", null, 1e9].map((count): [string, object] => ["/buy", { skill: "fire", size: 0, count }]),
    ["/buy", { skill: "fire", size: 3, count: 1 }],
    ["/buy", { skill: "fire", size: "length", count: 1 }],
    ["/buy", { skill: "attack", size: 0, count: 1 }],
    ["/buy", { skill: "__proto__", size: 0, count: 1 }],
    ["/buy", { skill: "fire", size: 0, count: 1 }],
    ["/wand", { cls: "mage", skill: "fire" }],
    ["/wand", { cls: "mage" }],
    ["/sell", { kind: 49, tier: 1, count: 1, requestId: "short" }],
    ["/sell", { kind: 49, tier: 1, count: 1, requestId: null }],
  ];
  for (const [path, body] of attempts) assert.equal((await p.call(path, body)).status, 400, path + JSON.stringify(body));
  assert.deepEqual(await p.game(), before);
  const extra = await p.call("/chest", { gold: 999, game: { gold: 999 }, now: now + HOUR });
  assert.deepEqual(extra.body.game, before);
});

test("legendary pieces ask for confirmation", async () => {
  const p = await player();
  await edit(p.userId, (s) => { s.bag[0][3] = 10; s.gold = 1e6; s.materials.scale = 50; });
  for (const [path, body] of [["/sell", { count: 1 }], ["/melt", { count: 1 }], ["/fuse", { boost: 0, all: false }]] as const) {
    const refused = await p.call(path, { kind: 0, tier: 3, ...body });
    assert.equal(refused.status, 409);
    assert.equal(refused.body.details.code, "confirm");
    assert.equal((await p.call(path, { kind: 0, tier: 3, ...body, confirm: true })).status, 200);
  }
});

test("the random fusion answers with the piece that came, and asks first for the same rarities as the other", async () => {
  const p = await player();
  await edit(p.userId, (s) => { s.gold = 1e6; s.materials.scale = 100; s.bag[0][0] = 9; s.bag[0][3] = 3; s.pity[0][0] = 25; });
  const body = { picks: [{ kind: 0, count: 3 }], boost: 0, all: false };
  const done = await p.call("/mix", { tier: 0, ...body });
  assert.equal(done.status, 200);
  assert.equal(done.body.game.bag[done.body.result.made[0]][1], 1);
  assert.equal(done.body.game.gold, 1e6 - 40);
  const all = (await p.call("/mix", { tier: 0, ...body, all: true })).body;
  assert.deepEqual([all.result.made.length + all.result.failed, all.game.bag[0][0]], [2, 0]);
  const refused = await p.call("/mix", { tier: 3, ...body });
  assert.deepEqual([refused.status, refused.body.details.code], [409, "confirm"]);
  const sure = await p.call("/mix", { tier: 3, ...body, confirm: true });
  assert.deepEqual([sure.status, sure.body.game.materials.scale], [200, 80]);
});

test("a worn piece is refined for its price, and selling a refined one asks first", async () => {
  const p = await player("warrior");
  await edit(p.userId, (s) => { s.gold = 1e6; s.refined = [{ kind: 0, tier: 0, plus: 2 }]; });
  const done = await p.call("/refine", { cls: "warrior", slot: 0 });
  assert.deepEqual([done.status, done.body.result, done.body.game.heroes[0].gear[0].plus, done.body.game.gold], [200, { success: true, plus: 1 }, 1, 1e6 - 5]);
  assert.equal((await p.call("/refine", { cls: "mage", slot: 0 })).status, 400);
  const sale = { kind: 0, tier: 0, plus: 2, count: 1 };
  assert.equal((await p.call("/sell", sale)).status, 409);
  assert.deepEqual((await p.call("/sell", { ...sale, confirm: true })).body.game.refined, []);
  assert.equal((await p.call("/sell", { ...sale, plus: { $gt: 0 }, confirm: true })).status, 400);
});

test("a player goes from first item to a bigger group", async () => {
  const p = await player("warrior");
  await edit(p.userId, (s) => { s.heroes[0].level = 8; s.bag[0][2] = 1; s.record = 12; s.heroes.push(newGame("mage", 0, 1).heroes[0]); });
  assert.equal((await p.call("/equip", { best: true })).body.game.heroes[0].gear[0].tier, 2);
  assert.equal((await p.call("/focus", { cls: "warrior", skill: "defense" })).body.game.heroes[0].focus, "defense");
  assert.equal((await p.call("/equip", { cls: "warrior", kind: 0, tier: 0 })).body.game.heroes[0].gear[0].tier, 0);
  const waiting = (await p.call("/ability", { cls: "warrior", slot: 0, ability: "bulwark" })).body.game.heroes[0];
  assert.deepEqual([waiting.abilities, waiting.nextAbilities], [["whirl", "ironAura"], ["bulwark", "ironAura"]], "na masmorra espera a próxima luta");
  assert.deepEqual((await p.call("/train", {})).body.game.heroes[0].abilities, ["bulwark", "ironAura"]);
  assert.deepEqual((await p.call("/team", { team: ["mage", "warrior"] })).body.game.team, ["warrior", "mage"]);
  assert.equal((await p.call("/hunt", { id: "bugs", floor: 1, locked: true })).body.game.hunt.id, "bugs");
});

test("the group leaves the dungeon to train and goes back", async () => {
  const p = await player();
  assert.equal((await p.call("/train", {})).body.game.activity, "training");
  assert.equal((await p.call("/train", {})).status, 200, "pedir de novo não é erro");
  now += HOUR;
  const { game, report } = (await p.call("")).body;
  assert.deepEqual([game.kills, game.gold, report.trainingSeconds], [0, 0, 3600]);
  assert.ok(game.heroes[0].skills.fire.level > 10);
  assert.equal((await p.call("/hunt", { id: "rats", floor: 1, locked: false })).body.game.activity, "dungeon");
});

test("a player buys a wand and trains with it", async () => {
  const p = await player();
  await edit(p.userId, (s) => { s.gold = 2500; });
  const { game: bought } = (await p.call("/buy", { skill: "fire", size: 0, count: 1, gold: 0 })).body;
  assert.deepEqual([bought.gold, bought.wands.fire], [500, [1, 0, 0]]);
  for (const skill of ["defense", "lightning"]) assert.equal((await p.call("/wand", { cls: "mage", skill })).status, 400);
  assert.equal((await p.call("/wand", { cls: "mage", skill: "fire" })).body.game.heroes[0].wand, "fire");
  await p.call("/train", {});
  now += HOUR;
  const { game, report } = (await p.call("")).body;
  assert.ok(Math.abs(report.wands.mage - 500) < 1e-6);
  assert.deepEqual([game.heroes[0].wand, game.heroes[0].charges, game.wands.fire], [null, {}, [0, 0, 0]]);
  assert.ok(game.heroes[0].skills.fire.level > game.heroes[0].skills.lightning.level);
});

test("an older account crowns its ruler once", async () => {
  const p = await player();
  await edit(p.userId, (s) => { s.ruler = null; });
  assert.equal((await p.call("/ruler", { look: "king", name: "<b>" })).status, 400);
  assert.equal((await p.call("/ruler", { look: "queen", name: "Beatriz" })).body.game.ruler.name, "Beatriz");
  assert.equal((await p.call("/ruler", { look: "king", name: "Outro" })).status, 400);
});

test("accounts never see each other's game", async () => {
  const a = await player("mage"), b = await player("druid");
  await edit(a.userId, (s) => { s.gold = 777; });
  assert.equal((await b.call("/chest", { userId: a.userId, user_id: a.userId })).body.game.gold, 0);
  assert.equal((await b.game()).heroes[0].cls, "druid");
  assert.equal((await a.game()).gold, 777);
});

test("a failed save undoes the whole action", async () => {
  const p = await player();
  await edit(p.userId, (s) => { s.bag[0][0] = 1; });
  const before = await p.game();
  const { getDb } = await import("../../server/src/db/database.js");
  getDb().exec("CREATE TRIGGER fail_save BEFORE UPDATE ON games BEGIN SELECT RAISE(ABORT, 'disk full'); END");
  const failed = await p.call("/sell", { kind: 0, tier: 0, count: 1 });
  getDb().exec("DROP TRIGGER fail_save");
  assert.equal(failed.status, 500);
  assert.deepEqual(await p.game(), before);
});

test("coming back after a year is quick and brings a chest", async () => {
  const p = await player();
  now += 365 * 24 * HOUR;
  const start = performance.now();
  const game = await p.game();
  assert.ok(performance.now() - start < 1000);
  assert.deepEqual([game.chest.rested, game.activity, game.chest.trainingSeconds], [true, "training", 24 * 3600]);
  assert.ok(game.chest.kills > 0);
  assert.equal((await p.call("/chest", {})).body.game.chest, null);
});

test("a new player forges and wears a first piece", async () => {
  const p = await player("warrior");
  await edit(p.userId, (s) => { s.gold = 60; s.materials.metal1 = 10; s.heroes[0].level = 10; });
  assert.equal((await p.call("/forge", { kind: 0, tier: 0, count: 1 })).status, 400, "nível 1 não se cria");
  const { game: done } = (await p.call("/forge", { kind: 1, tier: 0, count: 1 })).body;
  assert.deepEqual([done.materials.metal1, done.bag[1][0], done.work.skills.forge.points], [0, 1, 4]);
  assert.equal((await p.call("/equip", { cls: "warrior", kind: 1, tier: 0 })).body.game.heroes[0].gear[0].kind, 1);
});

test("the boss order needs a key, and a second click spends no other", async () => {
  const p = await player("warrior");
  assert.equal((await p.call("/boss", { id: "rats" })).status, 400);
  await edit(p.userId, (s) => { s.cleared = { rats: 10 }; s.keys = { rats: 2 }; });
  const first = await p.call("/boss", { id: "rats" });
  assert.deepEqual([first.status, first.body.game.hunt.challenge, first.body.game.keys.rats], [200, true, 1]);
  const second = await p.call("/boss", { id: "rats" });
  assert.equal(second.status, 400);
  assert.equal((await p.game()).keys.rats, 1);
});

test("the player brews a potion, gives it to one hero and turns the automatic switches", async () => {
  const p = await player("warrior");
  await edit(p.userId, (s) => { s.gold = 1000; s.work.skills.alchemy.level = 10; s.materials.extract_fisico = 2; s.materials.slime = 2; s.potions = { attack_fisico_0: 2 }; });
  const brewed = (await p.call("/brew", { potion: "attack_fisico_0", count: 2 })).body.game;
  assert.deepEqual([brewed.gold >= 600 && brewed.gold < 1000, brewed.work.queue], [true, [{ potion: "attack_fisico_0", count: 2 }]]);
  assert.deepEqual((await p.call("/cancel", { index: 0, potion: "attack_fisico_0" })).body.game.work.queue, []);
  assert.equal((await p.call("/drink", { cls: "warrior", potion: "attack_fisico_0" })).body.game.heroes[0].buffs.attack.id, "attack_fisico_0");
  assert.equal((await p.call("/drink", { cls: "warrior", potion: "toString" })).status, 400);
  assert.equal((await p.call("/drink", { cls: "mage", potion: "attack_fisico_0" })).status, 400);
  assert.equal((await p.call("/auto", { cls: "warrior", on: true })).body.game.heroes[0].autoPotions, true);
  assert.equal((await p.call("/elixir", { on: false })).body.game.autoElixir, false);
});

test("a building goes up once per request, and the dear ones ask to confirm", async () => {
  const p = await player();
  await edit(p.userId, (s) => { s.gold = 1e7; s.essence = 1e4; s.heroes[0].level = 250; s.buildings.depot = 7; for (const id of Object.keys(s.materials)) s.materials[id] = 9000; });
  const body = { requestId: "build-forge-0", id: "forge", from: 0 };
  await p.call("/build", body);
  const { game } = (await p.call("/build", body)).body;
  assert.equal(game.buildings.forge, 1);
  assert.equal((await p.call("/build", { id: "forge", from: 0 })).status, 400);
  const asked = await p.call("/build", { id: "depot", from: 7 });
  assert.deepEqual([asked.status, asked.body.details.code], [409, "confirm"]);
  assert.equal((await p.game()).buildings.depot, 7);
  assert.equal((await p.call("/build", { id: "depot", from: 7, confirm: true })).body.game.buildings.depot, 8);
  assert.equal((await p.call("/build", { id: "castle", from: 1 })).status, 400);
});

test("a boss chest hides its piece until opened, and the same request opens it once", async () => {
  const p = await player();
  await edit(p.userId, (state) => { state.bossChests = [{ from: "rats", kind: 0, tier: 2 }, { from: "rats", kind: 0, tier: 3 }]; });
  const { bossChests: chests } = await p.game();
  assert.deepEqual(chests, [{ from: "rats", level: 1 }, { from: "rats", level: 1 }]);
  const order = { requestId: "open-one-chest", from: "rats", level: 1 };
  const { body } = await p.call("/open", order);
  assert.deepEqual(body.result, [{ kind: 0, tier: 2 }]);
  assert.equal((await p.call("/open", order)).body.game.bossChests.length, 1);
  assert.deepEqual((await p.call("/open", { all: true })).body.result, [{ kind: 0, tier: 3 }]);
  assert.equal((await p.call("/open", { all: true })).status, 400);
});

test("a stored piece is refined without wearing it, and materials sell for their price", async () => {
  const p = await player("warrior");
  await edit(p.userId, (s) => { s.gold = 1000; s.bag[0][0] = 2; s.materials.horn = 3; s.materials.heart = 1; });
  const done = await p.call("/refine", { kind: 0, tier: 0, plus: 0 });
  assert.deepEqual([done.status, done.body.result, done.body.game.bag[0][0], done.body.game.refined], [200, { success: true, plus: 1 }, 1, [{ kind: 0, tier: 0, plus: 1 }]]);
  const sold = await p.call("/sell-material", { id: "horn", count: 2 });
  assert.deepEqual([sold.status, sold.body.result, sold.body.game.gold, sold.body.game.materials.horn], [200, 10, 1000 - 5 + 10, 1]);
  assert.equal((await p.call("/sell-material", { id: "horn", count: 2 })).status, 400);
  assert.equal((await p.call("/sell-material", { id: "heart", count: 1 })).status, 409);
  assert.equal((await p.call("/sell-material", { id: "heart", count: 1, confirm: true })).body.game.materials.heart, 0);
});

test("the boss sequence and the wand chest work over the network, and refuse what the rules refuse", async () => {
  const p = await player("mage");
  await edit(p.userId, (s) => {
    s.cleared = { rats: 10 };
    s.keys = { rats: 3 };
    s.wandChests = [1, 0, 0];
  });
  assert.equal((await p.call("/repeat", { on: true })).status, 400);
  const { game } = (await p.call("/boss", { id: "rats", repeat: true })).body;
  assert.deepEqual([game.keys.rats, game.hunt.repeat], [2, true]);
  const off = (await p.call("/repeat", { on: false })).body.game;
  assert.deepEqual([off.keys.rats, off.hunt.challenge, off.hunt.repeat ?? false], [2, true, false]);
  assert.equal((await p.call("/open-wands", { size: 0, picks: ["fire"] })).status, 400);
  const opened = (await p.call("/open-wands", { size: 0, picks: ["fire", "fire", "lightning"] })).body.game;
  assert.deepEqual([opened.wandChests, opened.wands.fire, opened.wands.lightning], [[0, 0, 0], [2, 0, 0], [1, 0, 0]]);
});
