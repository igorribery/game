// server/src/config.ts
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
var __dirname = path.dirname(fileURLToPath(import.meta.url));
var rootDir = path.resolve(__dirname, "../..");
dotenv.config({ path: path.join(rootDir, ".env") });
var config = {
  port: Number(process.env.PORT) || 3e3,
  nodeEnv: process.env.NODE_ENV || "development",
  isDev: (process.env.NODE_ENV || "development") !== "production",
  jwtSecret: process.env.JWT_SECRET || "dev-insecure-secret",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  maxCharactersPerUser: Number(process.env.MAX_CHARACTERS_PER_USER) || 4,
  databasePath: path.resolve(
    rootDir,
    process.env.DATABASE_PATH || "./server/data/ashoria.db"
  ),
  rootDir,
  publicDir: path.join(rootDir, "public")
};
if (config.nodeEnv === "production" && config.jwtSecret.includes("dev")) {
  console.warn(
    "[WARN] JWT_SECRET parece ser de desenvolvimento. Defina um segredo forte em produ\xE7\xE3o."
  );
}

// server/src/app.ts
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import path3 from "path";
import fs2 from "fs";

// server/src/utils/errors.ts
var HttpError = class extends Error {
  status;
  details;
  constructor(status, message, details = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
};
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

// server/src/routes/health.ts
import { Router } from "express";

// server/src/db/database.ts
import fs from "fs";
import path2 from "path";
import Database from "better-sqlite3";
var db = null;
function getDb() {
  if (!db) throw new Error("Database n\xE3o inicializado. Chame initDatabase().");
  return db;
}
function initDatabase() {
  const dir = path2.dirname(config.databasePath);
  fs.mkdirSync(dir, { recursive: true });
  db = new Database(config.databasePath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  const schema = fs.readFileSync(path2.join(config.rootDir, "server/src/db/schema.sql"), "utf8");
  db.exec(schema);
  if (config.nodeEnv !== "test") console.log(`[db] SQLite pronto: ${config.databasePath}`);
  return db;
}

// server/src/routes/health.ts
var router = Router();
router.get("/", (_req, res) => {
  let dbOk = false;
  try {
    getDb().prepare("SELECT 1").get();
    dbOk = true;
  } catch {
    dbOk = false;
  }
  res.json({
    ok: true,
    service: "ashoria-api",
    version: "0.4.0",
    db: dbOk ? "up" : "down",
    time: (/* @__PURE__ */ new Date()).toISOString()
  });
});
var health_default = router;

// server/src/routes/auth.ts
import { Router as Router2 } from "express";

// server/src/utils/validate.ts
var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
var USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;
var CHAR_NAME_RE = /^[a-zA-Z0-9_À-ÿ ]{2,16}$/;
var VALID_CLASSES = ["warrior", "mage", "druid", "paladin"];
function validateRegister(body) {
  const errors = [];
  const e = String(body.email || "").trim().toLowerCase();
  const u = String(body.username || "").trim();
  const p = String(body.password || "");
  if (!EMAIL_RE.test(e)) errors.push("Email inv\xE1lido");
  if (!USERNAME_RE.test(u)) {
    errors.push("Username: 3-20 chars, letras, n\xFAmeros ou _");
  }
  if (p.length < 6) errors.push("Senha deve ter no m\xEDnimo 6 caracteres");
  if (p.length > 72) errors.push("Senha muito longa");
  if (errors.length) throw new HttpError(400, "Dados inv\xE1lidos", errors);
  return { email: e, username: u, password: p };
}
function validateLogin(body) {
  const l = String(body.login || "").trim();
  const p = String(body.password || "");
  if (!l || !p) throw new HttpError(400, "Login e senha s\xE3o obrigat\xF3rios");
  return { login: l, password: p };
}
function validateCharacterCreate(body) {
  const n = String(body.name || "").trim();
  const c = String(body.classId || "").trim();
  const errors = [];
  if (!CHAR_NAME_RE.test(n)) {
    errors.push("Nome do personagem: 2-16 letras/n\xFAmeros");
  }
  if (!VALID_CLASSES.includes(c)) {
    errors.push("Voca\xE7\xE3o inv\xE1lida");
  }
  if (errors.length) throw new HttpError(400, "Dados inv\xE1lidos", errors);
  return { name: n, classId: c };
}

// server/src/services/userService.ts
import bcrypt from "bcryptjs";

// server/src/middleware/auth.ts
import jwt from "jsonwebtoken";
function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      username: user.username,
      email: user.email
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}
function requireAuth(req, _res, next) {
  const header = req.headers.authorization || "";
  const [, token] = header.split(" ");
  if (!token) {
    next(new HttpError(401, "N\xE3o autenticado"));
    return;
  }
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const user = getDb().prepare(
      `SELECT id, email, username, created_at, last_login_at
         FROM users WHERE id = ?`
    ).get(payload.sub);
    if (!user) {
      next(new HttpError(401, "Usu\xE1rio n\xE3o encontrado"));
      return;
    }
    req.user = user;
    req.tokenPayload = payload;
    next();
  } catch {
    next(new HttpError(401, "Token inv\xE1lido ou expirado"));
  }
}

// server/src/services/userService.ts
var SALT_ROUNDS = 10;
function registerUser({
  email,
  username,
  password
}) {
  const db2 = getDb();
  const exists = db2.prepare(
    `SELECT id FROM users
       WHERE email = ? COLLATE NOCASE OR username = ? COLLATE NOCASE`
  ).get(email, username);
  if (exists) {
    throw new HttpError(409, "Email ou username j\xE1 cadastrado");
  }
  const password_hash = bcrypt.hashSync(password, SALT_ROUNDS);
  const result = db2.prepare(
    `INSERT INTO users (email, username, password_hash)
       VALUES (?, ?, ?)`
  ).run(email, username, password_hash);
  const user = db2.prepare(
    `SELECT id, email, username, created_at FROM users WHERE id = ?`
  ).get(result.lastInsertRowid);
  const token = signToken(user);
  return { user, token };
}
function loginUser({
  login,
  password
}) {
  const db2 = getDb();
  const isEmail = login.includes("@");
  const user = db2.prepare(
    isEmail ? `SELECT * FROM users WHERE email = ? COLLATE NOCASE` : `SELECT * FROM users WHERE username = ? COLLATE NOCASE`
  ).get(login);
  if (!user) throw new HttpError(401, "Credenciais inv\xE1lidas");
  const ok = bcrypt.compareSync(password, user.password_hash);
  if (!ok) throw new HttpError(401, "Credenciais inv\xE1lidas");
  db2.prepare(
    `UPDATE users SET last_login_at = datetime('now'), updated_at = datetime('now')
     WHERE id = ?`
  ).run(user.id);
  const safe = {
    id: user.id,
    email: user.email,
    username: user.username,
    created_at: user.created_at,
    last_login_at: user.last_login_at
  };
  return { user: safe, token: signToken(safe) };
}

// server/src/routes/auth.ts
var router2 = Router2();
router2.post(
  "/register",
  asyncHandler(async (req, res) => {
    const data = validateRegister(req.body);
    const result = registerUser(data);
    res.status(201).json({
      ok: true,
      message: "Conta criada com sucesso",
      ...result
    });
  })
);
router2.post(
  "/login",
  asyncHandler(async (req, res) => {
    const data = validateLogin(req.body);
    const result = loginUser(data);
    res.json({
      ok: true,
      message: "Login ok",
      ...result
    });
  })
);
router2.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ ok: true, user: req.user });
  })
);
var auth_default = router2;

// server/src/routes/characters.ts
import { Router as Router3 } from "express";

// server/src/services/characterService.ts
function buildInitialState(classId, name) {
  const starts = {
    warrior: {
      melee: 10,
      distance: 10,
      sword: 10,
      axe: 10,
      club: 10,
      shielding: 10,
      magic: 0
    },
    mage: {
      melee: 10,
      distance: 10,
      sword: 10,
      axe: 10,
      club: 10,
      shielding: 10,
      magic: 0
    },
    druid: {
      melee: 10,
      distance: 10,
      sword: 10,
      axe: 10,
      club: 10,
      shielding: 10,
      magic: 0
    },
    paladin: {
      melee: 10,
      distance: 10,
      sword: 10,
      axe: 10,
      club: 10,
      shielding: 10,
      magic: 0
    }
  };
  const STAMINA_MAX = 12 * 60;
  const emptyProg = {
    melee: 0,
    distance: 0,
    sword: 0,
    axe: 0,
    club: 0,
    shielding: 0,
    magic: 0
  };
  const uid = `start_${classId}_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
  const starterWeapons = {
    warrior: {
      uid,
      name: "Sword",
      icon: "\u{1F5E1}\uFE0F",
      slot: "weapon",
      weaponType: "sword",
      rarity: "common",
      level: 0,
      stats: { atk: 14 },
      sell: 8,
      weight: 35,
      catalogId: "sword",
      type: "equipment"
    },
    paladin: {
      uid,
      name: "Bow",
      icon: "\u{1F3F9}",
      slot: "weapon",
      weaponType: "distance",
      rarity: "common",
      level: 0,
      stats: { atk: 18 },
      sell: 15,
      weight: 31,
      catalogId: "bow",
      type: "equipment"
    },
    mage: {
      uid,
      name: "Wand Ember",
      icon: "\u{1FA84}",
      slot: "weapon",
      weaponType: "wand",
      rarity: "common",
      level: 0,
      stats: {},
      dmgMin: 2,
      dmgMax: 5,
      manaPerShot: 1,
      element: "fire",
      range: 3,
      sell: 12,
      weight: 19,
      catalogId: "wand_ember",
      type: "equipment"
    },
    druid: {
      uid,
      name: "Rod Frost",
      icon: "\u{1F33F}",
      slot: "weapon",
      weaponType: "rod",
      rarity: "common",
      level: 0,
      stats: {},
      dmgMin: 2,
      dmgMax: 5,
      manaPerShot: 1,
      element: "ice",
      range: 3,
      sell: 12,
      weight: 19,
      catalogId: "rod_frost",
      type: "equipment"
    }
  };
  const weapon = starterWeapons[classId] || starterWeapons.warrior;
  const attack0 = classId === "mage" ? "spell:mag_atk_0" : classId === "druid" ? "spell:dru_atk_0" : classId === "paladin" ? "spell:pal_atk_0" : "spell:war_atk_0";
  const heal0 = classId === "warrior" ? "spell:war_heal_0" : "pot:pot_hp_0";
  return {
    name,
    classId,
    level: 1,
    xp: 0,
    gold: 500,
    hp: null,
    mana: null,
    inventory: [],
    depot: [],
    equipment: {
      helmet: null,
      armor: null,
      legs: null,
      boots: null,
      amulet: null,
      ring: null,
      weapon,
      shield: null
    },
    fighting: { ...starts[classId] || starts.warrior },
    skillProgress: { ...emptyProg },
    spellCds: {},
    potionCds: {},
    potionCdUntil: 0,
    combatSetup: {
      heal: [heal0, null, null, null],
      healPct: [90, 80, 70, 60],
      mana: "pot:pot_mana_0",
      manaPct: 40,
      attack: [attack0, null, null, null],
      attackWhen: ["1+", "1+", "1+", "1+"],
      arrow: classId === "paladin" ? "arrow_0" : null
    },
    kills: 0,
    location: "hub",
    currentHuntId: null,
    autoBattle: true,
    battleSpeed: 1,
    buffs: { atk: 0, def: 0, turns: 0 },
    stamina: STAMINA_MAX,
    staminaMax: STAMINA_MAX,
    staminaUpdatedAt: Date.now(),
    activity: "idle"
  };
}
function parseState(row) {
  let state;
  try {
    state = JSON.parse(row.state_json);
  } catch {
    throw new HttpError(500, "Save corrompido");
  }
  const colGold = Math.max(0, Math.floor(Number(row.gold) || 0));
  const stateGold = Math.max(0, Math.floor(Number(state.gold) || 0));
  if (colGold > stateGold) {
    state.gold = colGold;
  } else if (stateGold > colGold) {
    state.gold = stateGold;
  } else {
    state.gold = colGold;
  }
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    classId: row.class_id,
    level: row.level,
    gold: Number(state.gold) || 0,
    kills: row.kills,
    zoneId: row.zone_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastPlayedAt: row.last_played_at,
    state,
    zoneKills: state.instanceKills ?? state.zoneKills ?? 0
  };
}
function listCharacters(userId) {
  const rows = getDb().prepare(
    `SELECT id, user_id, name, class_id, level, gold, kills, zone_id,
              created_at, updated_at, last_played_at, state_json
       FROM characters
       WHERE user_id = ?
       ORDER BY last_played_at DESC`
  ).all(userId);
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    classId: r.class_id,
    level: r.level,
    gold: r.gold,
    kills: r.kills,
    zoneId: r.zone_id,
    createdAt: r.created_at,
    lastPlayedAt: r.last_played_at
  }));
}
function getCharacter(userId, characterId) {
  const row = getDb().prepare(`SELECT * FROM characters WHERE id = ? AND user_id = ?`).get(characterId, userId);
  if (!row) throw new HttpError(404, "Personagem n\xE3o encontrado");
  return parseState(row);
}
function createCharacter(userId, { name, classId }) {
  const db2 = getDb();
  const countRow = db2.prepare(`SELECT COUNT(*) AS c FROM characters WHERE user_id = ?`).get(userId);
  if (countRow.c >= config.maxCharactersPerUser) {
    throw new HttpError(
      400,
      `Limite de ${config.maxCharactersPerUser} personagens por conta`
    );
  }
  const exists = db2.prepare(
    `SELECT id FROM characters
       WHERE user_id = ? AND name = ? COLLATE NOCASE`
  ).get(userId, name);
  if (exists) {
    throw new HttpError(409, "Voc\xEA j\xE1 tem um personagem com esse nome");
  }
  const state = buildInitialState(classId, name);
  const state_json = JSON.stringify(state);
  try {
    const result = db2.prepare(
      `INSERT INTO characters
         (user_id, name, class_id, level, gold, kills, zone_id, state_json)
         VALUES (?, ?, ?, 0, 50, 0, 'hub', ?)`
    ).run(userId, name, classId, state_json);
    return getCharacter(userId, Number(result.lastInsertRowid));
  } catch (err) {
    if (String(err.message).includes("UNIQUE")) {
      throw new HttpError(409, "Nome de personagem j\xE1 usado nesta conta");
    }
    throw err;
  }
}
function saveCharacter(userId, characterId, payload) {
  const db2 = getDb();
  const row = db2.prepare(`SELECT id FROM characters WHERE id = ? AND user_id = ?`).get(characterId, userId);
  if (!row) throw new HttpError(404, "Personagem n\xE3o encontrado");
  const player = payload?.player;
  if (!player || typeof player !== "object") {
    throw new HttpError(400, "Payload inv\xE1lido: player obrigat\xF3rio");
  }
  const safePlayer = { ...player };
  safePlayer.buffs = { atk: 0, def: 0, turns: 0 };
  safePlayer.spellCds = {};
  if (safePlayer.location === "instance" && !safePlayer.currentHuntId) {
    safePlayer.location = "hub";
  }
  const level = Math.max(1, Math.min(2e3, Number(safePlayer.level) || 1));
  const gold = Math.max(0, Math.floor(Number(safePlayer.gold) || 0));
  const kills = Math.max(0, Math.floor(Number(safePlayer.kills) || 0));
  const zoneId = safePlayer.location === "instance" ? String(safePlayer.currentHuntId || "instance").slice(0, 40) : "hub";
  const state_json = JSON.stringify(safePlayer);
  db2.prepare(
    `UPDATE characters SET
       level = ?,
       gold = ?,
       kills = ?,
       zone_id = ?,
       state_json = ?,
       updated_at = datetime('now'),
       last_played_at = datetime('now')
     WHERE id = ? AND user_id = ?`
  ).run(level, gold, kills, zoneId, state_json, characterId, userId);
  return getCharacter(userId, characterId);
}
function deleteCharacter(userId, characterId) {
  const result = getDb().prepare(`DELETE FROM characters WHERE id = ? AND user_id = ?`).run(characterId, userId);
  if (result.changes === 0) {
    throw new HttpError(404, "Personagem n\xE3o encontrado");
  }
  return { ok: true };
}
function touchPlayed(userId, characterId) {
  getDb().prepare(
    `UPDATE characters SET last_played_at = datetime('now')
       WHERE id = ? AND user_id = ?`
  ).run(characterId, userId);
}

// server/src/routes/characters.ts
var router3 = Router3();
router3.use(requireAuth);
router3.get(
  "/",
  asyncHandler(async (req, res) => {
    const characters = listCharacters(req.user.id);
    res.json({ ok: true, characters });
  })
);
router3.post(
  "/",
  asyncHandler(async (req, res) => {
    const data = validateCharacterCreate(req.body);
    const character = createCharacter(req.user.id, data);
    res.status(201).json({ ok: true, character });
  })
);
router3.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const character = getCharacter(
      req.user.id,
      Number(req.params.id)
    );
    touchPlayed(req.user.id, character.id);
    res.json({ ok: true, character });
  })
);
router3.put(
  "/:id/save",
  asyncHandler(async (req, res) => {
    const character = saveCharacter(
      req.user.id,
      Number(req.params.id),
      req.body
    );
    res.json({ ok: true, character, savedAt: (/* @__PURE__ */ new Date()).toISOString() });
  })
);
router3.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    deleteCharacter(req.user.id, Number(req.params.id));
    res.json({ ok: true, message: "Personagem removido" });
  })
);
var characters_default = router3;

// server/src/routes/friends.ts
import { Router as Router4 } from "express";

// server/src/services/friendService.ts
function listFriends(userId) {
  const db2 = getDb();
  const rows = db2.prepare(
    `SELECT f.id, f.friend_character_id, f.created_at,
              c.name, c.class_id, c.level, c.zone_id, c.last_played_at, c.user_id
       FROM friends f
       JOIN characters c ON c.id = f.friend_character_id
       WHERE f.user_id = ?
       ORDER BY c.last_played_at DESC`
  ).all(userId);
  return rows.map((r) => ({
    id: r.id,
    characterId: r.friend_character_id,
    name: r.name,
    classId: r.class_id,
    level: r.level,
    zoneId: r.zone_id,
    lastPlayedAt: r.last_played_at,
    ownerUserId: r.user_id,
    createdAt: r.created_at
  }));
}
function addFriend(userId, characterName) {
  const db2 = getDb();
  const charRow = db2.prepare(
    `SELECT id, user_id, name, class_id, level
       FROM characters
       WHERE name = ? COLLATE NOCASE
       ORDER BY last_played_at DESC
       LIMIT 1`
  ).get(characterName);
  if (!charRow) {
    throw new HttpError(404, "Personagem n\xE3o encontrado");
  }
  if (charRow.user_id === userId) {
    throw new HttpError(400, "N\xE3o pode adicionar personagem da pr\xF3pria conta como amigo");
  }
  const result = db2.prepare(
    `INSERT OR IGNORE INTO friends (user_id, friend_character_id)
       VALUES (?, ?)`
  ).run(userId, charRow.id);
  if (result.changes === 0) {
    throw new HttpError(409, "J\xE1 \xE9 seu amigo");
  }
  return {
    id: Number(result.lastInsertRowid),
    characterId: charRow.id,
    name: charRow.name,
    classId: charRow.class_id,
    level: charRow.level
  };
}
function removeFriend(userId, friendCharacterId) {
  const db2 = getDb();
  const result = db2.prepare(
    `DELETE FROM friends
       WHERE user_id = ? AND friend_character_id = ?`
  ).run(userId, friendCharacterId);
  if (result.changes === 0) {
    throw new HttpError(404, "Amigo n\xE3o encontrado");
  }
  return { ok: true };
}

// server/src/routes/friends.ts
var router4 = Router4();
router4.use(requireAuth);
router4.get(
  "/",
  asyncHandler(async (req, res) => {
    const friends = listFriends(req.user.id);
    res.json({ ok: true, friends });
  })
);
router4.post(
  "/",
  asyncHandler(async (req, res) => {
    const { characterName } = req.body;
    if (!characterName || typeof characterName !== "string" || !characterName.trim()) {
      res.status(400).json({ ok: false, error: "Nome do personagem \xE9 obrigat\xF3rio" });
      return;
    }
    const friend = addFriend(req.user.id, characterName.trim());
    res.status(201).json({ ok: true, friend });
  })
);
router4.delete(
  "/:friendCharacterId",
  asyncHandler(async (req, res) => {
    const result = removeFriend(
      req.user.id,
      Number(req.params.friendCharacterId)
    );
    res.json(result);
  })
);
var friends_default = router4;

// server/src/routes/game.ts
import { Router as Router5 } from "express";

// shared/catalog.ts
var SWORD = 0;
var BOW = 1;
var STAFF = 2;
var SHIELD = 3;
var HELMET = 4;
var ARMOR = 5;
var KINDS = ["Espada", "Arco", "Cajado", "Escudo", "Elmo", "Armadura"];
var TIERS = [
  { name: "Comum", color: "#a9a196", power: 1, drop: 70, sell: 120, melt: 2, fuse: 100 },
  { name: "Incomum", color: "#57c878", power: 1.4, drop: 22, sell: 400, melt: 6, fuse: 90 },
  { name: "Raro", color: "#6ea6ff", power: 2, drop: 6.5, sell: 1500, melt: 18, fuse: 75 },
  { name: "Lend\xE1rio", color: "#ffb02e", power: 3, drop: 1.3, sell: 6500, melt: 54, fuse: 55 },
  { name: "M\xEDtico", color: "#ff6b7d", power: 4.5, drop: 0.18, sell: 35e3, melt: 162, fuse: 35 },
  { name: "Divino", color: "#fff0c0", power: 7, drop: 0.02, sell: 26e4, melt: 486, fuse: 20 },
  { name: "Celestial", color: "#8fe9ff", power: 11, drop: 0, sell: 22e5, melt: 1458, fuse: 0 }
];
var CONFIRM_TIER = 3;
var CLASSES = {
  warrior: { name: "Guerreiro", damage: 1.02, life: 1.45, heal: 0, weapon: SWORD, armor: [SHIELD, HELMET, ARMOR] },
  paladin: { name: "Arqueiro", damage: 1.1, life: 1.15, heal: 0, weapon: BOW, armor: [HELMET, ARMOR] },
  mage: { name: "Mago", damage: 1.18, life: 0.94, heal: 0, weapon: STAFF, armor: [HELMET, ARMOR] },
  druid: { name: "Druida", damage: 0.98, life: 0.98, heal: 0.02, weapon: STAFF, armor: [HELMET, ARMOR] }
};
var CLASS_IDS = ["warrior", "paladin", "mage", "druid"];
var FRONT_ORDER = ["warrior", "paladin", "druid", "mage"];
var MAX_TEAM = 3;
var UNLOCK_LEVELS = [8, 20, 35];
var GOLDEN = 1 / 2e3;
var HUNTS = [
  { id: "rats", name: "Por\xE3o", monster: "rat", record: 1, xp: 1, gold: 1, favorite: SWORD, goldenRate: GOLDEN },
  { id: "bugs", name: "Toca", monster: "bug", record: 10, xp: 1.2, gold: 0.6, favorite: BOW, goldenRate: GOLDEN },
  { id: "rotworms", name: "Ra\xEDzes", monster: "rotworm", record: 20, xp: 0.7, gold: 1.5, favorite: STAFF, goldenRate: GOLDEN },
  { id: "trolls", name: "Caverna", monster: "troll", record: 35, xp: 1, gold: 1, favorite: SHIELD, goldenRate: GOLDEN },
  { id: "orcs", name: "Acampamento", monster: "orc", record: 50, xp: 1.2, gold: 0.6, favorite: HELMET, goldenRate: GOLDEN },
  { id: "minotaurs", name: "Labirinto", monster: "minotaur", record: 65, xp: 0.7, gold: 1.5, favorite: ARMOR, goldenRate: GOLDEN },
  { id: "dragons", name: "Covil", monster: "dragon", record: 80, xp: 1, gold: 1, favorite: null, goldenRate: GOLDEN * 2 }
];
var huntById = (id) => HUNTS.find((h) => h.id === id);

// shared/balance.ts
var PACK_SIZE = 3;
var REST_SECONDS = 3;
var STARTING_SKILL = 10;
var MOB_GROWTH = 1.06;
var GOLD_GROWTH = 1.04;
var MOB_FLOOR_1 = { hp: 143, atk: 4.8, xp: 1.05, gold: 1 };
var XP_BONUS_PER_EXTRA_HERO = 0.2;
var damage = (f) => (f.level * 2 + f.skill * 3) * f.weapon * CLASSES[f.cls].damage;
var life = (f) => (150 + f.level * 15) * f.armor * CLASSES[f.cls].life;
var byFrontOrder = (team) => [...team].sort((a, b) => FRONT_ORDER.indexOf(a.cls) - FRONT_ORDER.indexOf(b.cls));
var front = (team) => byFrontOrder(team)[0];
var healing = (team) => team.reduce((sum, f) => sum + CLASSES[f.cls].heal, 0) * life(front(team));
function mob(floor) {
  const growth = MOB_GROWTH ** (floor - 1);
  return {
    hp: MOB_FLOOR_1.hp * growth,
    atk: MOB_FLOOR_1.atk * growth,
    xp: MOB_FLOOR_1.xp * growth,
    gold: MOB_FLOOR_1.gold * GOLD_GROWTH ** (floor - 1)
  };
}
var xpShare = (heroes) => (1 + XP_BONUS_PER_EXTRA_HERO * (heroes - 1)) / heroes;
var xpToNext = (level) => 50 * level ** 2 - 150 * level + 200;
var skillCost = (skill) => 50 * 1.1 ** (skill - STARTING_SKILL);
var earlyXp = (level) => Math.max(1, 5 - (level - 1) * 4 / 9);
function wave(team, floor, luck = 1) {
  const enemy = mob(floor);
  const secondsPerMob = enemy.hp / (team.reduce((sum, f) => sum + damage(f), 0) * luck);
  const maxLife = life(front(team));
  const heal = healing(team);
  let hp = maxLife;
  let seconds = REST_SECONDS;
  for (let alive = PACK_SIZE; alive > 0; alive--) {
    const lossPerSecond = enemy.atk * alive - heal;
    if (hp - lossPerSecond * secondsPerMob <= 0) return { win: false, seconds: seconds + hp / lossPerSecond };
    hp = Math.min(maxLife, hp - lossPerSecond * secondsPerMob);
    seconds += secondsPerMob;
  }
  return { win: true, seconds };
}

// shared/rng.ts
function step(seed) {
  const next = seed + 1831565813 | 0;
  let t = Math.imul(next ^ next >>> 15, 1 | next);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return { value: ((t ^ t >>> 14) >>> 0) / 4294967296, seed: next };
}

// shared/state.ts
var STATE_VERSION = 1;
var WINS_TO_CLIMB = 5;
var WINS_AFTER_LOSS = 10;
var RuleError = class extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
};
var emptyItems = () => KINDS.map(() => TIERS.map(() => 0));
function nextRandom(state) {
  const { value, seed } = step(state.seed);
  state.seed = seed;
  return value;
}
function newHero(cls, level, skill) {
  const gear = {};
  for (const kind of [CLASSES[cls].weapon, ...CLASSES[cls].armor]) gear[kind] = 0;
  return { cls, level, xp: 0, skill, skillPoints: 0, gear };
}
function assertClass(cls) {
  if (!CLASS_IDS.includes(cls)) throw new RuleError("class", "Classe desconhecida.");
}
function newGame(cls, now, seed) {
  assertClass(cls);
  return {
    version: STATE_VERSION,
    seed,
    heroes: [newHero(cls, 1, STARTING_SKILL)],
    team: [cls],
    hunt: { id: "rats", floor: 1, home: 1, locked: false, wins: 0, need: WINS_TO_CLIMB },
    record: 1,
    kills: 0,
    gold: 0,
    essence: 0,
    bag: emptyItems(),
    pity: TIERS.map(() => 0),
    clock: now,
    seenAt: now,
    chest: null,
    requests: []
  };
}
function heroOf(state, cls) {
  const hero = state.heroes.find((h) => h.cls === cls);
  if (!hero) throw new RuleError("hero", "Esse her\xF3i ainda n\xE3o foi liberado.");
  return hero;
}
var nextUnlock = (state) => UNLOCK_LEVELS[state.heroes.length - 1] ?? null;
function unlockHero(state, cls) {
  assertClass(cls);
  const level = nextUnlock(state);
  if (level === null || state.heroes.some((h) => h.cls === cls)) throw new RuleError("hero", "Esse her\xF3i j\xE1 est\xE1 com voc\xEA.");
  if (Math.max(...state.heroes.map((h) => h.level)) < level) throw new RuleError("level", `O pr\xF3ximo her\xF3i chega no n\xEDvel ${level}.`);
  state.heroes.push(newHero(cls, level, Math.min(...state.heroes.map((h) => h.skill))));
}
function restartWave(state, now) {
  state.clock = now;
  state.hunt.wins = 0;
  state.hunt.need = WINS_TO_CLIMB;
}
function setTeam(state, team, now) {
  if (!Array.isArray(team) || team.length < 1 || team.length > MAX_TEAM) throw new RuleError("team", "Leve de 1 a 3 her\xF3is.");
  if (new Set(team).size !== team.length) throw new RuleError("team", "Cada her\xF3i s\xF3 pode ir uma vez.");
  const heroes = team.map((cls) => heroOf(state, cls));
  state.team = byFrontOrder(heroes).map((h) => h.cls);
  restartWave(state, now);
}
function setHunt(state, id, floor, locked, now) {
  const hunt = HUNTS.find((h) => h.id === id);
  if (!hunt) throw new RuleError("hunt", "Hunt desconhecida.");
  if (hunt.record > state.record) throw new RuleError("hunt", `${hunt.name} abre no andar ${hunt.record}.`);
  if (!Number.isInteger(floor) || floor < 1 || floor > state.record) throw new RuleError("floor", `Escolha um andar de 1 a ${state.record}.`);
  state.hunt = { id, floor, home: floor, locked: locked === true, wins: 0, need: WINS_TO_CLIMB };
  restartWave(state, now);
}
function toFighter(hero) {
  const { weapon, armor } = CLASSES[hero.cls];
  const power = (kind) => TIERS[hero.gear[kind] ?? 0].power;
  return {
    cls: hero.cls,
    level: hero.level,
    skill: hero.skill,
    weapon: power(weapon),
    armor: armor.reduce((sum, kind) => sum + power(kind), 0) / armor.length
  };
}
var fighters = (state) => state.team.map((cls) => toFighter(state.heroes.find((h) => h.cls === cls)));

// shared/items.ts
var FUSE_PIECES = 3;
var MAX_BOOST = 4;
var BOOST_POINTS = 5;
var PITY_POINTS = 10;
var FUSE_COST_RATE = 0.25;
var isIndex = (value, length) => Number.isInteger(value) && value >= 0 && value < length;
function assertItem(kind, tier) {
  if (!isIndex(kind, KINDS.length) || !isIndex(tier, TIERS.length)) throw new RuleError("item", "Item desconhecido.");
}
function assertAvailable(state, kind, tier, count) {
  assertItem(kind, tier);
  if (!Number.isInteger(count) || count < 1) throw new RuleError("count", "Escolha uma quantidade v\xE1lida.");
  if (state.bag[kind][tier] < count) throw new RuleError("count", "Voc\xEA n\xE3o tem tantas pe\xE7as assim.");
}
function sell(state, kind, tier, count) {
  assertAvailable(state, kind, tier, count);
  const gold = TIERS[tier].sell * count;
  state.bag[kind][tier] -= count;
  state.gold += gold;
  return gold;
}
function melt(state, kind, tier, count) {
  assertAvailable(state, kind, tier, count);
  const essence = TIERS[tier].melt * count;
  state.bag[kind][tier] -= count;
  state.essence += essence;
  return essence;
}
var slotsOf = (cls) => [CLASSES[cls].weapon, ...CLASSES[cls].armor];
function swapGear(state, hero, kind, tier) {
  const worn = hero.gear[kind];
  if (worn !== void 0) state.bag[kind][worn]++;
  state.bag[kind][tier]--;
  hero.gear[kind] = tier;
}
function equip(state, cls, kind, tier) {
  assertAvailable(state, kind, tier, 1);
  const hero = heroOf(state, cls);
  if (!slotsOf(cls).includes(kind)) throw new RuleError("class", `${CLASSES[cls].name} n\xE3o usa ${KINDS[kind].toLowerCase()}.`);
  swapGear(state, hero, kind, tier);
}
function equipBest(state) {
  const bench = state.heroes.filter((h) => !state.team.includes(h.cls));
  for (const hero of [...state.team.map((cls) => heroOf(state, cls)), ...bench]) {
    for (const kind of slotsOf(hero.cls)) {
      const best = state.bag[kind].findLastIndex((count) => count > 0);
      if (best > (hero.gear[kind] ?? -1)) swapGear(state, hero, kind, best);
    }
  }
}
var fuseCost = (tier) => (TIERS[tier + 1]?.sell ?? 0) * FUSE_COST_RATE;
var boostCost = (tier, boost) => 3 ** tier * boost;
var fuseChance = (state, tier, boost) => Math.min(100, TIERS[tier].fuse + state.pity[tier] + boost * BOOST_POINTS);
function assertFusible(state, kind, tier, boost, all) {
  assertItem(kind, tier);
  if (TIERS[tier].fuse === 0) throw new RuleError("fuse", "Celestial \xE9 a raridade m\xE1xima.");
  if (!isIndex(boost, MAX_BOOST + 1) || all && boost > 0) throw new RuleError("boost", "Refor\xE7o de ess\xEAncia inv\xE1lido.");
  if (state.bag[kind][tier] < FUSE_PIECES) throw new RuleError("count", "Junte 3 pe\xE7as iguais para fundir.");
  if (state.gold < fuseCost(tier)) throw new RuleError("gold", "Falta ouro para esta fus\xE3o.");
  if (state.essence < boostCost(tier, boost)) throw new RuleError("essence", "Falta ess\xEAncia para este refor\xE7o.");
}
function fuseOnce(state, kind, tier, boost) {
  const success = nextRandom(state) * 100 < fuseChance(state, tier, boost);
  state.gold -= fuseCost(tier);
  state.essence -= boostCost(tier, boost);
  state.bag[kind][tier] -= success ? FUSE_PIECES : 1;
  if (success) state.bag[kind][tier + 1]++;
  state.pity[tier] = success ? 0 : state.pity[tier] + PITY_POINTS;
  return success;
}
function fuse(state, kind, tier, boost, all) {
  assertFusible(state, kind, tier, boost, all);
  const result = { made: 0, failed: 0, spent: 0 };
  do {
    if (fuseOnce(state, kind, tier, boost)) result.made++;
    else result.failed++;
    result.spent += fuseCost(tier);
  } while (all && state.bag[kind][tier] >= FUSE_PIECES && state.gold >= fuseCost(tier));
  return result;
}

// server/src/services/gameService.ts
import { randomInt } from "node:crypto";

// shared/advance.ts
var OFFLINE_CAP_MS = 12 * 36e5;
var CHEST_AFTER_MS = 5 * 6e4;
var LUCK_SPREAD = 0.05;
var DROP_CHANCE = 4e-3;
var DROP_FALLOFF = 1.06;
var GOLDEN_GOLD = 10;
var GUARANTEED_DROP_KILL = 10;
var SKILL_PER_MINUTE = { hunting: 24, training: 30 };
var newReport = (floor) => ({
  seconds: 0,
  kills: 0,
  gold: 0,
  losses: 0,
  golden: 0,
  floorFrom: floor,
  floorTo: floor,
  levels: {},
  items: emptyItems(),
  capped: false
});
function advance(state, now) {
  const report = newReport(state.hunt.floor);
  const away = now - state.seenAt;
  if (away < 0) {
    state.clock = state.seenAt = now;
    return report;
  }
  const end = Math.min(now, state.seenAt + OFFLINE_CAP_MS);
  while (playWave(state, end, report)) ;
  report.capped = away > OFFLINE_CAP_MS;
  report.seconds = (end - state.seenAt) / 1e3;
  report.floorTo = state.hunt.floor;
  if (report.capped) state.clock = now;
  state.seenAt = now;
  if (away > CHEST_AFTER_MS) state.chest = mergeReports(state.chest, report);
  return report;
}
function playWave(state, end, report) {
  const luck = step(state.seed);
  const result = wave(fighters(state), state.hunt.floor, 1 + (luck.value * 2 - 1) * LUCK_SPREAD);
  const finishedAt = state.clock + result.seconds * 1e3;
  if (finishedAt > end) return false;
  state.seed = luck.seed;
  state.clock = finishedAt;
  trainSkills(state, result.seconds / 60);
  if (result.win) collectRewards(state, report);
  else report.losses++;
  moveFloor(state, result.win);
  return true;
}
function collectRewards(state, report) {
  const hunt = huntById(state.hunt.id);
  const enemy = mob(state.hunt.floor);
  state.record = Math.max(state.record, state.hunt.floor);
  grantXp(state, enemy.xp * PACK_SIZE * hunt.xp, report);
  for (let i = 0; i < PACK_SIZE; i++) lootMob(state, hunt, enemy.gold * hunt.gold, report);
}
function grantXp(state, xp, report) {
  const share = xp * xpShare(state.team.length);
  for (const hero of state.heroes) {
    if (!state.team.includes(hero.cls)) continue;
    hero.xp += share * earlyXp(hero.level);
    while (hero.xp >= xpToNext(hero.level)) {
      hero.xp -= xpToNext(hero.level);
      hero.level++;
      report.levels[hero.cls] = (report.levels[hero.cls] ?? 0) + 1;
    }
  }
}
function trainSkills(state, minutes) {
  for (const hero of state.heroes) {
    addSkill(hero, minutes * (state.team.includes(hero.cls) ? SKILL_PER_MINUTE.hunting : SKILL_PER_MINUTE.training));
  }
}
function addSkill(hero, points) {
  hero.skillPoints += points;
  while (hero.skillPoints >= skillCost(hero.skill)) {
    hero.skillPoints -= skillCost(hero.skill);
    hero.skill++;
  }
}
function lootMob(state, hunt, baseGold, report) {
  state.kills++;
  report.kills++;
  const golden = nextRandom(state) < hunt.goldenRate;
  const gold = baseGold * (golden ? GOLDEN_GOLD : 1);
  state.gold += gold;
  report.gold += gold;
  if (golden) report.golden++;
  const chance = DROP_CHANCE * Math.min(1, DROP_FALLOFF ** (state.hunt.floor - state.record));
  const dropped = nextRandom(state) < chance;
  if (!golden && !dropped && state.kills !== GUARANTEED_DROP_KILL) return;
  const { kind, tier } = rollItem(state, hunt, golden ? 1 : 0);
  state.bag[kind][tier]++;
  report.items[kind][tier]++;
}
function rollItem(state, hunt, minTier) {
  const kind = pick(state, KINDS.map((_, k) => k === hunt.favorite ? 2 : 1));
  const tier = pick(state, TIERS.map((t, k) => k < minTier ? 0 : t.drop));
  return { kind, tier };
}
function pick(state, weights) {
  let left = nextRandom(state) * weights.reduce((a, b) => a + b, 0);
  let last = 0;
  for (let i = 0; i < weights.length; i++) {
    if (weights[i] === 0) continue;
    last = i;
    if ((left -= weights[i]) < 0) break;
  }
  return last;
}
function moveFloor(state, won) {
  const { hunt } = state;
  if (won) {
    hunt.wins++;
    if (hunt.wins < hunt.need || hunt.locked && hunt.floor >= hunt.home) return;
    hunt.floor++;
    hunt.need = WINS_TO_CLIMB;
  } else if (hunt.floor > 1) {
    hunt.floor--;
    hunt.need = WINS_AFTER_LOSS;
  }
  hunt.wins = 0;
}
function mergeReports(a, b) {
  if (!a) return structuredClone(b);
  const levels = { ...a.levels };
  for (const [cls, gained] of Object.entries(b.levels)) levels[cls] = (levels[cls] ?? 0) + gained;
  return {
    seconds: a.seconds + b.seconds,
    kills: a.kills + b.kills,
    gold: a.gold + b.gold,
    losses: a.losses + b.losses,
    golden: a.golden + b.golden,
    floorFrom: a.floorFrom,
    floorTo: b.floorTo,
    levels,
    items: a.items.map((row, kind) => row.map((count, tier) => count + b.items[kind][tier])),
    capped: a.capped || b.capped
  };
}

// shared/view.ts
function toView(state) {
  const { seed: _seed, requests: _requests, ...visible } = state;
  return { ...visible, nextUnlock: nextUnlock(state) };
}

// server/src/services/gameService.ts
var REMEMBERED_REQUESTS = 50;
var MAX_SEED = 2 ** 32;
var clock = Date.now;
function load(userId) {
  const row = getDb().prepare("SELECT state_json FROM games WHERE user_id = ?").get(userId);
  return row ? JSON.parse(row.state_json) : null;
}
function save(userId, state) {
  getDb().prepare(
    `INSERT INTO games (user_id, version, state_json, record, seen_at) VALUES (@userId, @version, @json, @record, @seenAt)
       ON CONFLICT(user_id) DO UPDATE SET version = @version, state_json = @json, record = @record, seen_at = @seenAt, updated_at = datetime('now')`
  ).run({ userId, version: state.version, json: JSON.stringify(state), record: state.record, seenAt: Math.floor(state.seenAt) });
}
function transact(work) {
  try {
    return getDb().transaction(work).immediate();
  } catch (err) {
    if (err instanceof RuleError) throw new HttpError(400, err.message, { code: err.code });
    throw err;
  }
}
function remember(state, requestId) {
  state.requests = [...state.requests, requestId].slice(-REMEMBERED_REQUESTS);
}
function readGame(userId) {
  return transact(() => {
    const now = clock();
    const state = load(userId);
    if (!state) return { ok: true, now, game: null };
    const report = advance(state, now);
    save(userId, state);
    return { ok: true, now, game: toView(state), report };
  });
}
function startGame(userId, requestId, cls) {
  return transact(() => {
    const now = clock();
    const existing = load(userId);
    if (existing && !existing.requests.includes(requestId)) throw new RuleError("started", "Voc\xEA j\xE1 come\xE7ou o seu jogo.");
    const state = existing ?? newGame(cls, now, randomInt(MAX_SEED));
    if (!existing) {
      remember(state, requestId);
      save(userId, state);
    }
    return { ok: true, now, game: toView(state) };
  });
}
function withGame(userId, requestId, action) {
  return transact(() => {
    const now = clock();
    const state = load(userId);
    if (!state) throw new RuleError("start", "Escolha seu primeiro her\xF3i.");
    const report = advance(state, now);
    let result;
    if (!state.requests.includes(requestId)) {
      result = action(state, now);
      remember(state, requestId);
    }
    save(userId, state);
    return { ok: true, now, game: toView(state), result, report };
  });
}

// server/src/routes/game.ts
var actions = {
  unlock: (state, { cls }) => unlockHero(state, cls),
  team: (state, { team }, now) => setTeam(state, team, now),
  hunt: (state, { id, floor, locked }, now) => setHunt(state, id, floor, locked, now),
  equip: (state, { best, cls, kind, tier }) => best === true ? equipBest(state) : equip(state, cls, kind, tier),
  sell: confirmed((state, { kind, tier, count }) => sell(state, kind, tier, count)),
  melt: confirmed((state, { kind, tier, count }) => melt(state, kind, tier, count)),
  fuse: confirmed((state, { kind, tier, boost, all }) => fuse(state, kind, tier, boost, all === true)),
  chest: (state) => {
    state.chest = null;
  }
};
function confirmed(action) {
  return (state, body, now) => {
    if (body.tier >= CONFIRM_TIER && body.confirm !== true) {
      throw new HttpError(409, "Esta pe\xE7a \xE9 valiosa. Confirme para continuar.", { code: "confirm" });
    }
    return action(state, body, now);
  };
}
function requestIdOf(req) {
  const id = req.body?.requestId;
  if (typeof id !== "string" || id.length < 8 || id.length > 64) throw new HttpError(400, "Pedido inv\xE1lido.");
  return id;
}
var router5 = Router5();
router5.use(requireAuth);
router5.get("/", asyncHandler(async (req, res) => {
  res.json(readGame(req.user.id));
}));
router5.post("/start", asyncHandler(async (req, res) => {
  res.json(startGame(req.user.id, requestIdOf(req), req.body.cls));
}));
for (const [name, action] of Object.entries(actions)) {
  router5.post(`/${name}`, asyncHandler(async (req, res) => {
    res.json(withGame(req.user.id, requestIdOf(req), (state, now) => action(state, req.body, now)));
  }));
}
var game_default = router5;

// server/src/app.ts
function injectLiveReload(html) {
  if (!config.isDev) return html;
  const port = Number(process.env.LIVERELOAD_PORT) || 35729;
  const snip = `
<script>
(function(){
  if (location.protocol === 'https:') return;
  var s = document.createElement('script');
  s.src = 'http://' + (location.hostname || 'localhost') + ':${port}/livereload.js?snipver=1';
  s.async = true;
  s.onerror = function(){ /* live reload offline \u2014 ok */ };
  document.head.appendChild(s);
})();
</script>`;
  if (html.includes("</body>")) return html.replace("</body>", `${snip}
</body>`);
  return html + snip;
}
function sendPage(name, res, next) {
  const file = path3.join(config.publicDir, name);
  if (!config.isDev) return res.sendFile(file);
  fs2.readFile(file, "utf8", (err, data) => {
    if (err) return next(err);
    res.type("html").send(injectLiveReload(data));
  });
}
function createApp() {
  const app2 = express();
  app2.use(
    helmet({
      contentSecurityPolicy: false
    })
  );
  app2.use(
    cors({
      origin: config.isDev ? true : false,
      credentials: true
    })
  );
  app2.use(express.json({ limit: "256kb" }));
  if (config.nodeEnv !== "test") app2.use(morgan(config.isDev ? "dev" : "combined"));
  const skip = () => config.nodeEnv === "test";
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1e3,
    max: 40,
    standardHeaders: true,
    legacyHeaders: false,
    skip,
    message: { ok: false, error: "Muitas tentativas. Aguarde um pouco." }
  });
  const apiLimiter = rateLimit({
    windowMs: 60 * 1e3,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    skip
  });
  app2.use("/api", apiLimiter);
  app2.use("/api/health", health_default);
  app2.use("/api/auth", authLimiter, auth_default);
  app2.use("/api/characters", characters_default);
  app2.use("/api/friends", friends_default);
  app2.use("/api/game", game_default);
  if (config.isDev) {
    app2.use((req, res, next) => {
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
      next();
    });
  }
  app2.use(
    express.static(config.publicDir, {
      etag: !config.isDev,
      lastModified: !config.isDev,
      maxAge: config.isDev ? 0 : "1d"
    })
  );
  app2.get("/novo", (_req, res, next) => sendPage("novo.html", res, next));
  app2.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) return next();
    sendPage("index.html", res, next);
  });
  app2.use((err, _req, res, _next) => {
    const isHttp = err instanceof HttpError;
    const status = isHttp ? err.status : 500;
    const message = isHttp ? err.message : config.isDev && err instanceof Error ? err.message : "Erro interno";
    if (status >= 500) console.error(err);
    res.status(status).json({
      ok: false,
      error: message,
      details: isHttp ? err.details || void 0 : void 0
    });
  });
  return app2;
}

// server/src/index.ts
initDatabase();
var app = createApp();
app.listen(config.port, () => {
  console.log(`
  \u2694\uFE0F  Ashoria API + Game (TypeScript)`);
  console.log(`  \u2192 http://localhost:${config.port}`);
  console.log(`  \u2192 health: http://localhost:${config.port}/api/health
`);
});
