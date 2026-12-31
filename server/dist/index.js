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
import path4 from "path";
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

// server/src/middleware/gzipAssets.ts
import { readFile, stat } from "fs/promises";
import path2 from "path";
import { gzipSync } from "zlib";
var TYPES = {
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8"
};
function gzipAssets(root, cacheControl) {
  const packed = /* @__PURE__ */ new Map();
  return async (req, res, next) => {
    const type = TYPES[path2.extname(req.path)];
    const file = path2.join(root, req.path);
    const asks = req.method === "GET" || req.method === "HEAD";
    if (!type || !asks || !file.startsWith(root + path2.sep) || !req.acceptsEncodings("gzip")) return next();
    try {
      const info = await stat(file);
      const stamp = `${info.size}-${Math.trunc(info.mtimeMs)}`;
      let hit = packed.get(file);
      if (hit?.stamp !== stamp) {
        hit = { stamp, body: gzipSync(await readFile(file)) };
        packed.set(file, hit);
      }
      res.set({ "Content-Type": type, "Content-Encoding": "gzip", "Cache-Control": cacheControl, ETag: `W/"gz-${stamp}"`, Vary: "Accept-Encoding" });
      res.send(hit.body);
    } catch {
      next();
    }
  };
}

// server/src/routes/health.ts
import { Router } from "express";

// server/src/db/database.ts
import fs from "fs";
import path3 from "path";
import Database from "better-sqlite3";
var db = null;
function getDb() {
  if (!db) throw new Error("Database n\xE3o inicializado. Chame initDatabase().");
  return db;
}
function initDatabase() {
  const dir = path3.dirname(config.databasePath);
  fs.mkdirSync(dir, { recursive: true });
  db = new Database(config.databasePath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  const schema = fs.readFileSync(path3.join(config.rootDir, "server/src/db/schema.sql"), "utf8");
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
var LEGS = 6;
var BOOTS = 7;
var RING = 8;
var CHARM = 9;
var ORB = 10;
var TIERS = [
  { name: "Comum", color: "#a9a196", power: 1, sell: 1, melt: 1, fuse: 80, fuseGold: 40, fuseScales: 0, guarantee: 5 },
  { name: "Incomum", color: "#57c878", power: 1.2, sell: 3, melt: 1, fuse: 60, fuseGold: 150, fuseScales: 0, guarantee: 10 },
  { name: "Raro", color: "#6ea6ff", power: 1.45, sell: 12, melt: 3, fuse: 35, fuseGold: 650, fuseScales: 0, guarantee: 15 },
  { name: "Lend\xE1rio", color: "#ffb02e", power: 1.75, sell: 50, melt: 8, fuse: 15, fuseGold: 3500, fuseScales: 20, guarantee: 20 },
  { name: "M\xEDtico", color: "#ff6b7d", power: 2.1, sell: 280, melt: 24, fuse: 5, fuseGold: 26e3, fuseScales: 80, guarantee: 20 },
  { name: "Divino", color: "#fff0c0", power: 2.55, sell: 2e3, melt: 72, fuse: 2, fuseGold: 22e4, fuseScales: 320, guarantee: 25 },
  { name: "Celestial", color: "#8fe9ff", power: 3.1, sell: 16e3, melt: 216, fuse: 0, fuseGold: 0, fuseScales: 0, guarantee: 0 }
];
var HUNT_DROPS = [80, 18, 1.6, 0.34, 0.056, 4e-3];
var BOSS_DROPS = [0, 0, 80, 17, 2.8, 0.2];
var CONFIRM_TIER = 3;
var ELEMENTS = {
  fisico: { name: "F\xEDsico", color: "#d8dee8" },
  fogo: { name: "Fogo", color: "#ff9a2b" },
  gelo: { name: "Gelo", color: "#8fe9ff" },
  raio: { name: "Raio", color: "#ffe45c" },
  terra: { name: "Terra", color: "#c79a5a" },
  luz: { name: "Luz", color: "#fff3b0" },
  trevas: { name: "Trevas", color: "#c07aff" }
};
var ELEMENT_RULES = {
  fisico: { opposite: null, guardians: ["warrior"] },
  fogo: { opposite: "gelo", guardians: ["mage"] },
  gelo: { opposite: "fogo", guardians: [] },
  raio: { opposite: "terra", guardians: ["arbalist"] },
  terra: { opposite: "raio", guardians: ["druid"] },
  luz: { opposite: "trevas", guardians: ["priest", "archer"] },
  trevas: { opposite: "luz", guardians: ["warlock"] }
};
var SKILLS = {
  attack: { name: "Ataque", about: "Vale nos golpes e nas habilidades de ataque.", element: "fisico" },
  defense: { name: "Defesa", about: "Reduz os golpes f\xEDsicos que ele recebe.", element: null },
  resistance: { name: "Defesa Elemental", about: "Reduz os golpes de elemento que ele recebe.", element: null },
  healing: { name: "Luz", about: "Aumenta o dano dos golpes e magias de luz e todas as curas de luz do Sacerdote.", element: "luz" },
  blessing: { name: "B\xEAn\xE7\xE3o", about: "Fortalece a passiva B\xEAn\xE7\xE3o e a \xC9gide Sagrada. Cresce com o n\xEDvel e a maestria.", element: null },
  fire: { name: "Fogo", about: "Vale s\xF3 nos golpes e magias de fogo.", element: "fogo" },
  lightning: { name: "Raio", about: "Vale s\xF3 nos golpes e magias de raio.", element: "raio" },
  ice: { name: "Gelo", about: "Vale s\xF3 nos golpes e magias de gelo.", element: "gelo" },
  earth: { name: "Terra", about: "Vale s\xF3 nos golpes e magias de terra.", element: "terra" },
  dark: { name: "Escurid\xE3o", about: "Vale s\xF3 nos golpes e magias das trevas.", element: "trevas" },
  lifesteal: { name: "Roubo de Vida", about: "Fortalece a passiva Toque Vamp\xEDrico e o Dreno Sombrio.", element: null },
  bow: { name: "Arco", about: "Vale s\xF3 nos golpes e habilidades de flecha.", element: "fisico" },
  holy: { name: "Luz", about: "Magia dos elfos. Vale s\xF3 nos golpes e habilidades de luz.", element: "luz" },
  crossbow: { name: "Besta", about: "Vale nos golpes e habilidades de virote.", element: "fisico" },
  penetration: { name: "Penetra\xE7\xE3o", about: "Os virotes ignoram parte da defesa e da resist\xEAncia f\xEDsica dos monstros.", element: null }
};
var SKILL_IDS = Object.keys(SKILLS);
var WAND_IDS = SKILL_IDS.filter((id) => id !== "defense");
var ITEM_LEVELS = [1, 10, 25, 40, 55, 70, 100, 150, 250];
var FIRST_CRAFT_RANK = 1;
var LEVEL_GOLD = [1, 1.5, 2.5, 4, 6, 8, 12, 14, 18];
var SLOTS = [
  { name: "Espada", cls: "warrior", part: SWORD, items: ["Espada Curta", "Espada Longa", "L\xE2mina do Cavaleiro", "Espada do Le\xE3o", "Dente de Drag\xE3o", "L\xE2mina Alada", "Juramento do Rei", "Espada da Hidra", "Espada do Tit\xE3"] },
  { name: "Escudo", cls: "warrior", part: SHIELD, items: ["Broquel", "Escudo de Ferro", "Escudo do Bras\xE3o", "Escudo de Torre", "Escudo da Caveira", "\xC9gide Solar", "Muralha de Cristal", "Escudo da Hidra", "Escudo do Tit\xE3"] },
  { name: "Elmo", cls: "warrior", part: HELMET, items: ["Elmo Aberto", "Elmo Fechado", "Elmo de Penacho", "Elmo do Touro", "Elmo Espinhado", "Elmo Alado", "Coroa de Guerra", "Elmo da Hidra", "Elmo do Tit\xE3"] },
  { name: "Armadura", cls: "warrior", part: ARMOR, items: ["Peitoral Gasto", "Armadura de Ferro", "Armadura de Placas", "Armadura do Le\xE3o", "Coura\xE7a Espinhada", "Coura\xE7a Alada", "Coura\xE7a Eterna", "Coura\xE7a da Hidra", "Coura\xE7a do Tit\xE3"] },
  { name: "Cetro", cls: "priest", part: STAFF, items: ["Cruz de Madeira", "Cetro de Prata", "Cetro do Capel\xE3o", "Cetro do Sol", "Cetro do M\xE1rtir", "Cetro Ser\xE1fico", "Voz dos C\xE9us", "Cetro de Vitral", "Cetro da Alvorada"] },
  { name: "Mitra", cls: "priest", part: HELMET, items: ["Mitra Simples", "Mitra Bordada", "Mitra do Bispo", "Mitra Solar", "Mitra do Ju\xEDzo", "Mitra Ser\xE1fica", "Aur\xE9ola Viva", "Mitra de Vitral", "Mitra da Alvorada"] },
  { name: "Vestes", cls: "priest", part: ARMOR, items: ["H\xE1bito", "Vestes do Novi\xE7o", "Vestes do Capel\xE3o", "Vestes do Sol", "Vestes do Ju\xEDzo", "Vestes Ser\xE1ficas", "Manto da Gra\xE7a", "Vestes de Vitral", "Vestes da Alvorada"] },
  { name: "Cajado", cls: "mage", part: STAFF, items: ["Vara Chamuscada", "Cajado de Brasa", "Cajado de Fogo", "Cajado do Inc\xEAndio", "F\xFAria Rubra", "Cajado do Sol", "Chama Azul", "Cajado da Cratera", "Cajado do Rel\xE2mpago"] },
  { name: "Chap\xE9u", cls: "mage", part: HELMET, items: ["Chap\xE9u Surrado", "Chap\xE9u do Aprendiz", "Chap\xE9u Estrelado", "Chap\xE9u do Mestre", "Chap\xE9u da Coroa Rubra", "Chap\xE9u Alado", "Chap\xE9u do Cosmos", "Chap\xE9u da Cratera", "Chap\xE9u do Rel\xE2mpago"] },
  { name: "Manto", cls: "mage", part: ARMOR, items: ["Manto Pu\xEDdo", "Manto do Aprendiz", "Manto Arcano", "Manto do Mestre", "Manto de Sangue", "Manto Alado", "Manto do Cosmos", "Manto da Cratera", "Manto do Rel\xE2mpago"] },
  { name: "Galho", cls: "druid", part: STAFF, items: ["Galho Torto", "Galho Verde", "Galho do Riacho", "Galho de \xC2mbar", "Galho Sangrento", "Galho Sagrado", "Raiz do Mundo", "Galho do Jardim Perdido", "Galho do Inverno"] },
  { name: "Coroa", cls: "druid", part: HELMET, items: ["Coroa de Galhos", "Coroa do Cervo", "Coroa do Bosque", "Coroa do Outono", "Coroa Selvagem", "Coroa do Alce Branco", "Coroa da Aurora", "Coroa do Jardim Perdido", "Coroa do Inverno"] },
  { name: "Manto", cls: "druid", part: ARMOR, items: ["Manto Seco", "Manto de Folhas", "Manto do Bosque", "Manto do Outono", "Manto Selvagem", "Manto da Primavera", "Manto da Aurora", "Manto do Jardim Perdido", "Manto do Inverno"] },
  { name: "Cajado", cls: "warlock", part: STAFF, items: ["Cajado de Osso", "Cajado Chifrudo", "Foice Menor", "Foice Sombria", "Ceifadora", "Foice do Ju\xEDzo", "Fim dos Tempos", "Foice da Lua Negra", "Foice do Kraken"] },
  { name: "Capuz", cls: "warlock", part: HELMET, items: ["Capuz Rasgado", "Capuz do Ocultista", "Capuz Sombrio", "Capuz Chifrudo", "Capuz do Carrasco", "Capuz P\xE1lido", "Olhar do Abismo", "Capuz da Lua Negra", "Capuz do Kraken"] },
  { name: "T\xFAnica", cls: "warlock", part: ARMOR, items: ["Trapos", "T\xFAnica do Ocultista", "T\xFAnica das Caveiras", "T\xFAnica Maldita", "T\xFAnica do Carrasco", "T\xFAnica P\xE1lida", "V\xE9u do Abismo", "T\xFAnica da Lua Negra", "T\xFAnica do Kraken"] },
  { name: "Arco", cls: "archer", part: BOW, items: ["Arco Simples", "Arco Longo", "Arco do Patrulheiro", "Arco do Falc\xE3o", "Arco de Espinhos", "Arco Alado", "Vento do Norte", "Arco da F\xEAnix", "Arco da Tormenta"] },
  { name: "Gorro", cls: "archer", part: HELMET, items: ["Gorro Velho", "Gorro de Ca\xE7ador", "Gorro do Patrulheiro", "Gorro do Falc\xE3o", "Gorro de Espinhos", "Gorro Alado", "Gorro do Vento", "Gorro da F\xEAnix", "Gorro da Tormenta"] },
  { name: "Gib\xE3o", cls: "archer", part: ARMOR, items: ["Colete Gasto", "Gib\xE3o de Couro", "Gib\xE3o do Patrulheiro", "Gib\xE3o do Falc\xE3o", "Gib\xE3o de Espinhos", "Gib\xE3o Alado", "Gib\xE3o do Vento", "Gib\xE3o da F\xEAnix", "Gib\xE3o da Tormenta"] },
  { name: "Besta", cls: "arbalist", part: BOW, items: ["Besta de Madeira", "Besta de A\xE7o", "Besta de Luneta", "Besta Pesada", "Besta do Cerco", "Besta Alada", "Trov\xE3o de Cristal", "Besta do Escavador", "Besta do Colosso"] },
  { name: "Touca", cls: "arbalist", part: HELMET, items: ["Touca de Couro", "Touca de Vidro", "Touca de Mira", "Touca do Relojoeiro", "Touca do Cerco", "Touca Alada", "Olho de Cristal", "Touca do Escavador", "Touca do Colosso"] },
  { name: "Casaco", cls: "arbalist", part: ARMOR, items: ["Casaco Velho", "Casaco de Virotes", "Casaco do Batedor", "Casaco do Relojoeiro", "Casaco do Cerco", "Casaco Alado", "Casaco da Tempestade", "Casaco do Escavador", "Casaco do Colosso"] },
  { name: "Perneiras", cls: "warrior", part: LEGS, items: ["Perneiras Gastas", "Perneiras de Ferro", "Perneiras de Placas", "Perneiras do Le\xE3o", "Perneiras Espinhadas", "Perneiras Aladas", "Perneiras Eternas", "Perneiras da Hidra", "Perneiras do Tit\xE3"] },
  { name: "Grevas", cls: "warrior", part: BOOTS, items: ["Grevas Amassadas", "Grevas de Ferro", "Grevas do Cavaleiro", "Grevas do Le\xE3o", "Grevas Espinhadas", "Grevas Aladas", "Passo do Rei", "Grevas da Hidra", "Grevas do Tit\xE3"] },
  { name: "Sinete", cls: "warrior", part: RING, items: ["Sinete de Cobre", "Sinete do Soldado", "Sinete do Bras\xE3o", "Sinete do Le\xE3o", "Sinete da Caveira", "Sinete Solar", "Selo Real", "Sinete da Hidra", "Sinete do Tit\xE3"] },
  { name: "Medalha", cls: "warrior", part: CHARM, items: ["Medalha Riscada", "Medalha de Bravura", "Medalha do Cavaleiro", "Medalha do Le\xE3o", "Medalha do Drag\xE3o", "Medalha Alada", "Honra Eterna", "Medalha da Hidra", "Medalha do Tit\xE3"] },
  { name: "Saiote", cls: "priest", part: LEGS, items: ["Saiote de Linho", "Saiote do Novi\xE7o", "Saiote do Capel\xE3o", "Saiote do Sol", "Saiote do Ju\xEDzo", "Saiote Ser\xE1fico", "V\xE9u da Gra\xE7a", "Saiote de Vitral", "Saiote da Alvorada"] },
  { name: "Sand\xE1lias", cls: "priest", part: BOOTS, items: ["Sand\xE1lias de Corda", "Sand\xE1lias do Novi\xE7o", "Sand\xE1lias do Peregrino", "Sand\xE1lias do Sol", "Sand\xE1lias do M\xE1rtir", "Sand\xE1lias Ser\xE1ficas", "Passos no C\xE9u", "Sand\xE1lias de Vitral", "Sand\xE1lias da Alvorada"] },
  { name: "Alian\xE7a", cls: "priest", part: RING, items: ["Alian\xE7a de Lat\xE3o", "Alian\xE7a de Prata", "Alian\xE7a do Capel\xE3o", "Alian\xE7a do Sol", "Alian\xE7a do M\xE1rtir", "Alian\xE7a Ser\xE1fica", "Voto Eterno", "Alian\xE7a de Vitral", "Alian\xE7a da Alvorada"] },
  { name: "Ter\xE7o", cls: "priest", part: CHARM, items: ["Ter\xE7o de Madeira", "Ter\xE7o de Prata", "Ter\xE7o do Capel\xE3o", "Ter\xE7o do Sol", "Ter\xE7o do Ju\xEDzo", "Ter\xE7o Ser\xE1fico", "Prece Viva", "Ter\xE7o de Vitral", "Ter\xE7o da Alvorada"] },
  { name: "Relic\xE1rio", cls: "priest", part: ORB, items: ["Relic\xE1rio Trincado", "Relic\xE1rio de Prata", "Relic\xE1rio do Capel\xE3o", "Relic\xE1rio do Sol", "Relic\xE1rio do M\xE1rtir", "Relic\xE1rio Ser\xE1fico", "L\xE1grima dos C\xE9us", "Relic\xE1rio de Vitral", "Relic\xE1rio da Alvorada"] },
  { name: "Bombachas", cls: "mage", part: LEGS, items: ["Bombachas Pu\xEDdas", "Bombachas do Aprendiz", "Bombachas Estreladas", "Bombachas do Mestre", "Bombachas Rubras", "Bombachas Aladas", "Bombachas do Cosmos", "Bombachas da Cratera", "Bombachas do Rel\xE2mpago"] },
  { name: "Sapatos", cls: "mage", part: BOOTS, items: ["Sapatos Furados", "Sapatos do Aprendiz", "Sapatos Estrelados", "Sapatos do Mestre", "Sapatos em Brasa", "Sapatos Alados", "Sapatos do Cosmos", "Sapatos da Cratera", "Sapatos do Rel\xE2mpago"] },
  { name: "Anel", cls: "mage", part: RING, items: ["Anel de Cinzas", "Anel do Aprendiz", "Anel Arcano", "Anel do Mestre", "Anel de Sangue", "Anel do Sol", "Anel do Cosmos", "Anel da Cratera", "Anel do Rel\xE2mpago"] },
  { name: "Amuleto", cls: "mage", part: CHARM, items: ["Amuleto Rachado", "Amuleto do Aprendiz", "Amuleto Estrelado", "Amuleto do Mestre", "Amuleto Rubro", "Amuleto do Eclipse", "Amuleto do Cosmos", "Amuleto da Cratera", "Amuleto do Rel\xE2mpago"] },
  { name: "Orbe", cls: "mage", part: ORB, items: ["Orbe Fosco", "Orbe de Brasa", "Orbe de Fogo", "Orbe do Inc\xEAndio", "Orbe da F\xFAria", "Orbe do Sol", "Orbe da Chama Azul", "Orbe da Cratera", "Orbe do Rel\xE2mpago"] },
  { name: "Cal\xE7as", cls: "druid", part: LEGS, items: ["Cal\xE7as de Palha", "Cal\xE7as de Folhas", "Cal\xE7as do Bosque", "Cal\xE7as do Outono", "Cal\xE7as Selvagens", "Cal\xE7as da Primavera", "Cal\xE7as da Aurora", "Cal\xE7as do Jardim Perdido", "Cal\xE7as do Inverno"] },
  { name: "Ra\xEDzes", cls: "druid", part: BOOTS, items: ["Botas de Casca", "Botas de Musgo", "Botas do Bosque", "Botas do Outono", "Botas Selvagens", "Botas da Primavera", "Botas da Aurora", "Botas do Jardim Perdido", "Botas do Inverno"] },
  { name: "Broto", cls: "druid", part: RING, items: ["Broto Seco", "Broto Verde", "Broto do Riacho", "Broto de \xC2mbar", "Broto Sangrento", "Broto Sagrado", "Broto da Aurora", "Broto do Jardim Perdido", "Broto do Inverno"] },
  { name: "Colar", cls: "druid", part: CHARM, items: ["Colar de Sementes", "Colar de Folhas", "Colar do Riacho", "Colar de \xC2mbar", "Colar Selvagem", "Colar Sagrado", "Colar da Aurora", "Colar do Jardim Perdido", "Colar do Inverno"] },
  { name: "Semente", cls: "druid", part: ORB, items: ["Semente Seca", "Semente Verde", "Semente do Riacho", "Semente de \xC2mbar", "Semente Sangrenta", "Semente Sagrada", "Cora\xE7\xE3o do Mundo", "Semente do Jardim Perdido", "Semente do Inverno"] },
  { name: "Farrapos", cls: "warlock", part: LEGS, items: ["Farrapos Sujos", "Farrapos do Ocultista", "Farrapos das Caveiras", "Farrapos Malditos", "Farrapos do Carrasco", "Farrapos P\xE1lidos", "Farrapos do Abismo", "Farrapos da Lua Negra", "Farrapos do Kraken"] },
  { name: "Garras", cls: "warlock", part: BOOTS, items: ["Garras Lascadas", "Garras do Ocultista", "Garras Sombrias", "Garras Malditas", "Garras do Carrasco", "Garras P\xE1lidas", "Garras do Abismo", "Garras da Lua Negra", "Garras do Kraken"] },
  { name: "Maldi\xE7\xE3o", cls: "warlock", part: RING, items: ["Anel de Osso", "Anel do Ocultista", "Anel Sombrio", "Anel Chifrudo", "Anel do Carrasco", "Anel P\xE1lido", "Olho do Abismo", "Anel da Lua Negra", "Anel do Kraken"] },
  { name: "Talism\xE3", cls: "warlock", part: CHARM, items: ["Talism\xE3 de Dentes", "Talism\xE3 do Ocultista", "Talism\xE3 Sombrio", "Talism\xE3 Chifrudo", "Talism\xE3 do Carrasco", "Talism\xE3 P\xE1lido", "Talism\xE3 do Abismo", "Talism\xE3 da Lua Negra", "Talism\xE3 do Kraken"] },
  { name: "Cr\xE2nio", cls: "warlock", part: ORB, items: ["Cr\xE2nio Rachado", "Cr\xE2nio do Ocultista", "Cr\xE2nio Sombrio", "Cr\xE2nio Chifrudo", "Cr\xE2nio do Carrasco", "Cr\xE2nio P\xE1lido", "Cr\xE2nio do Abismo", "Cr\xE2nio da Lua Negra", "Cr\xE2nio do Kraken"] },
  { name: "Cal\xE7\xF5es", cls: "archer", part: LEGS, items: ["Cal\xE7\xF5es Remendados", "Cal\xE7\xF5es de Ca\xE7ador", "Cal\xE7\xF5es do Patrulheiro", "Cal\xE7\xF5es do Falc\xE3o", "Cal\xE7\xF5es de Espinhos", "Cal\xE7\xF5es Alados", "Cal\xE7\xF5es do Vento", "Cal\xE7\xF5es da F\xEAnix", "Cal\xE7\xF5es da Tormenta"] },
  { name: "Botas", cls: "archer", part: BOOTS, items: ["Botas Velhas", "Botas de Ca\xE7ador", "Botas do Patrulheiro", "Botas do Falc\xE3o", "Botas de Espinhos", "Botas Aladas", "Botas do Vento", "Botas da F\xEAnix", "Botas da Tormenta"] },
  { name: "Dedeira", cls: "archer", part: RING, items: ["Dedeira Gasta", "Dedeira de Ca\xE7ador", "Dedeira do Patrulheiro", "Dedeira do Falc\xE3o", "Dedeira de Espinhos", "Dedeira Alada", "Dedeira do Vento", "Dedeira da F\xEAnix", "Dedeira da Tormenta"] },
  { name: "Pingente", cls: "archer", part: CHARM, items: ["Pingente de Osso", "Pingente de Presa", "Pingente do Patrulheiro", "Pingente do Falc\xE3o", "Pingente de Espinhos", "Pingente Alado", "Pingente do Vento", "Pingente da F\xEAnix", "Pingente da Tormenta"] },
  { name: "Jardineira", cls: "arbalist", part: LEGS, items: ["Jardineira Velha", "Jardineira de Couro", "Jardineira do Batedor", "Jardineira do Relojoeiro", "Jardineira do Cerco", "Jardineira Alada", "Jardineira da Tempestade", "Jardineira do Escavador", "Jardineira do Colosso"] },
  { name: "Coturnos", cls: "arbalist", part: BOOTS, items: ["Coturnos Velhos", "Coturnos de A\xE7o", "Coturnos do Batedor", "Coturnos do Relojoeiro", "Coturnos do Cerco", "Coturnos Alados", "Coturnos da Tempestade", "Coturnos do Escavador", "Coturnos do Colosso"] },
  { name: "Engrenagem", cls: "arbalist", part: RING, items: ["Engrenagem Enferrujada", "Engrenagem de A\xE7o", "Engrenagem do Batedor", "Engrenagem do Relojoeiro", "Engrenagem do Cerco", "Engrenagem Alada", "Engrenagem de Cristal", "Engrenagem do Escavador", "Engrenagem do Colosso"] },
  { name: "Rel\xF3gio", cls: "arbalist", part: CHARM, items: ["Rel\xF3gio Parado", "Rel\xF3gio de Bolso", "Rel\xF3gio do Batedor", "Rel\xF3gio do Relojoeiro", "Rel\xF3gio do Cerco", "Rel\xF3gio Alado", "Hora da Tempestade", "Rel\xF3gio do Escavador", "Rel\xF3gio do Colosso"] }
];
var FIRST_RANKS = 7;
var FIRST_KINDS = SLOTS.length * FIRST_RANKS;
var kindOf = (slot, rank) => rank < FIRST_RANKS ? slot * FIRST_RANKS + rank : FIRST_KINDS + (rank - FIRST_RANKS) * SLOTS.length + slot;
var slotOf = (kind) => kind < FIRST_KINDS ? Math.floor(kind / FIRST_RANKS) : (kind - FIRST_KINDS) % SLOTS.length;
var rankOf = (kind) => kind < FIRST_KINDS ? kind % FIRST_RANKS : FIRST_RANKS + Math.floor((kind - FIRST_KINDS) / SLOTS.length);
var PIECES = Array.from({ length: SLOTS.length * ITEM_LEVELS.length }, (_, kind) => {
  const slot = slotOf(kind), rank = rankOf(kind);
  return { name: SLOTS[slot].items[rank], cls: SLOTS[slot].cls, slot, level: ITEM_LEVELS[rank] };
});
var isWeapon = (slot) => SLOTS[slot].part <= STAFF;
var CLASS_SLOTS = /* @__PURE__ */ new Map();
SLOTS.forEach(({ cls }, slot) => CLASS_SLOTS.set(cls, [...CLASS_SLOTS.get(cls) ?? [], slot]));
var slotsOf = (cls) => CLASS_SLOTS.get(cls);
var PLACE_IDS = ["weapon", "off", "helmet", "armor", "legs", "boots", "ring", "charm"];
var PART_PLACES = ["weapon", "weapon", "weapon", "off", "helmet", "armor", "legs", "boots", "ring", "charm", "off"];
var placeOf = (slot) => PART_PLACES[SLOTS[slot].part];
var slotAt = (cls, place) => slotsOf(cls).find((slot) => placeOf(slot) === place) ?? null;
var HAND_SHARE = 0.25;
var DAMAGE_SHARES = SLOTS.map(({ cls, part }, slot) => {
  if (part === ORB || part === RING) return HAND_SHARE;
  if (!isWeapon(slot)) return 0;
  return slotsOf(cls).some((other) => SLOTS[other].part === ORB) ? 1 - 2 * HAND_SHARE : 1 - HAND_SHARE;
});
var damageShare = (slot) => DAMAGE_SHARES[slot];
var LIFE_SHARES = SLOTS.map(({ cls }, slot) => damageShare(slot) > 0 ? 0 : 1 / slotsOf(cls).filter((other) => damageShare(other) === 0).length);
var lifeShare = (slot) => LIFE_SHARES[slot];
var SET_ATTACK = 6;
var SET_LIFE = { base: 40, perLevel: 6 };
var levelOf = (kind) => ITEM_LEVELS[rankOf(kind)];
var attackOf = (kind, tier) => damageShare(slotOf(kind)) * SET_ATTACK * Math.sqrt(levelOf(kind)) * TIERS[tier].power;
var healthOf = (kind, tier) => lifeShare(slotOf(kind)) * (SET_LIFE.base + SET_LIFE.perLevel * levelOf(kind)) * TIERS[tier].power;
var WEAPON_MASTERY = [0, 0, 0, 1, 3, 4, 6];
var HAND_MASTERY = [0, 0, 0, 1, 1, 2, 3];
function masteryOf(kind, tier) {
  const slot = slotOf(kind);
  if (!isWeapon(slot)) return damageShare(slot) ? HAND_MASTERY[tier] : 0;
  return WEAPON_MASTERY[tier] + (damageShare(slot) > 0.5 ? HAND_MASTERY[tier] : 0);
}
var CLASSES = {
  warrior: { name: "Guerreiro", damage: 1.05, life: 1.12, speed: 0.8, pace: 1, hits: 0.75, skills: ["attack", "defense", "resistance"] },
  priest: { name: "Sacerdote", damage: 0.99, life: 0.95, speed: 0.6, pace: 0.9, hits: 0.76, skills: ["healing", "blessing"] },
  mage: { name: "Mago", damage: 1.02, life: 0.98, speed: 0.5, pace: 0.9, hits: 0.45, skills: ["fire", "lightning"] },
  druid: { name: "Druida", damage: 0.99, life: 1.1, speed: 0.6, pace: 0.95, hits: 0.55, skills: ["ice", "earth"] },
  warlock: { name: "Mago das Trevas", damage: 1.12, life: 0.9, speed: 0.6, pace: 0.95, hits: 0.45, skills: ["dark", "lifesteal"] },
  archer: { name: "Arqueiro", damage: 0.82, life: 1.1, speed: 1.6, pace: 1.15, hits: 0.65, skills: ["bow", "holy"] },
  arbalist: { name: "Besteiro", damage: 1.18, life: 1.05, speed: 0.5, pace: 0.95, hits: 0.55, skills: ["crossbow", "penetration"] }
};
var GUARD_SKILLS = ["defense", "resistance"];
var CLASS_IDS = ["warrior", "priest", "mage", "druid", "warlock", "archer", "arbalist"];
var FRONT_ORDER = ["warrior", "archer", "arbalist", "druid", "priest", "mage", "warlock"];
var MAX_TEAM = 3;

// shared/materials.ts
var NAMES = {
  metal: ["Sucata de Cobre", "Min\xE9rio de Ferro", "Barra de A\xE7o", "A\xE7o Orc", "A\xE7o da Tempestade", "A\xE7o de Drag\xE3o", "A\xE7o do Abismo", "A\xE7o Soterrado", "Bronze Tit\xE2nico"],
  wood: ["Raiz Seca", "Madeira de Carvalho", "Teixo do P\xE2ntano", "Pinho Gelado", "\xC9bano", "Madeira de Brasa", "Galho Eterno", "Lenho Vulc\xE2nico", "Cerne Congelado"],
  leather: ["Pele de Rato", "Couro Curtido", "Couro de Troll", "Couro de Orc", "Couro de Minotauro", "Couro de Drag\xE3o", "Couro de Dem\xF4nio", "Couro de Hidra", "Couro Abissal"],
  cloth: ["Trapo", "Linho", "L\xE3 Grossa", "Veludo", "Seda", "Seda Sagrada", "Fio Celeste", "Fio de Vitral", "Seda Solar"],
  bone: ["Osso Ro\xEDdo", "Osso de Esqueleto", "Presa de Troll", "Presa de Orc", "Chifre de Minotauro", "Garra de Drag\xE3o", "Chifre de Dem\xF4nio", "Presa de Hidra", "Osso de Tit\xE3"],
  gem: ["Quartzo", "\xC2mbar", "Ametista", "Top\xE1zio", "Safira", "Rubi", "Diamante", "Opala", "Gema Glacial"]
};
var FAMILIES = Object.keys(NAMES);
var materialOf = (family, rank) => `${family}${rank}`;
var usedBy = (rank) => `Pe\xE7as de n\xEDvel ${ITEM_LEVELS.slice(Math.max(FIRST_CRAFT_RANK, rank), rank + 2).join(" e ")}`;
var ALL_ELEMENTS = Object.keys(ELEMENTS);
var extractOf = (element) => `extract_${element}`;
var MATERIALS = {
  ...Object.fromEntries(FAMILIES.flatMap((family) => NAMES[family].map((name, rank) => [materialOf(family, rank), { name, use: usedBy(rank) }]))),
  slime: { name: "Muco", use: "Elixir at\xE9 o grau 8, po\xE7\xF5es Menores e M\xE9dias" },
  horn: { name: "P\xF3 de chifre", use: "Elixir do grau 9 em diante, po\xE7\xF5es Fortes" },
  scale: { name: "Escama", use: "Fundir de Lend\xE1rio para cima" },
  heart: { name: "Cora\xE7\xE3o Elemental", use: "Po\xE7\xE3o de XP. S\xF3 os chefes da aba Chefes soltam" },
  ...Object.fromEntries(ALL_ELEMENTS.map((element) => [extractOf(element), { name: `Extrato de ${ELEMENTS[element].name}`, use: `Po\xE7\xF5es de ${ELEMENTS[element].name}` }]))
};
var MATERIAL_IDS = Object.keys(MATERIALS);
var CRAFT = {
  warrior: {
    weapon: "metal leather bone gem wood cloth",
    off: "metal wood leather bone gem cloth",
    helmet: "metal cloth bone gem leather wood",
    armor: "metal leather cloth bone gem wood",
    legs: "metal leather cloth bone wood gem",
    boots: "metal leather bone cloth wood gem",
    ring: "metal gem bone leather cloth wood",
    charm: "metal cloth gem bone leather wood"
  },
  priest: {
    weapon: "wood metal gem cloth bone leather",
    off: "metal gem wood bone cloth leather",
    helmet: "cloth gem metal leather bone wood",
    armor: "cloth leather gem metal wood bone",
    legs: "cloth leather metal gem wood bone",
    boots: "leather cloth wood gem metal bone",
    ring: "metal gem cloth wood bone leather",
    charm: "wood gem metal bone cloth leather"
  },
  mage: {
    weapon: "wood gem metal bone cloth leather",
    off: "gem wood metal bone cloth leather",
    helmet: "cloth leather gem bone metal wood",
    armor: "cloth gem leather bone metal wood",
    legs: "cloth leather gem metal bone wood",
    boots: "leather cloth gem wood metal bone",
    ring: "metal gem bone wood cloth leather",
    charm: "gem metal leather bone wood cloth"
  },
  druid: {
    weapon: "wood gem leather bone cloth metal",
    off: "wood gem bone cloth leather metal",
    helmet: "wood bone gem leather cloth metal",
    armor: "leather wood cloth bone gem metal",
    legs: "cloth leather wood bone gem metal",
    boots: "wood leather cloth bone gem metal",
    ring: "wood gem bone cloth leather metal",
    charm: "wood bone gem leather cloth metal"
  },
  warlock: {
    weapon: "bone wood metal gem cloth leather",
    off: "bone gem cloth metal wood leather",
    helmet: "cloth bone leather gem metal wood",
    armor: "cloth leather bone gem metal wood",
    legs: "cloth leather bone gem wood metal",
    boots: "bone leather cloth metal gem wood",
    ring: "bone gem metal cloth leather wood",
    charm: "bone leather gem cloth wood metal"
  },
  archer: {
    weapon: "wood leather bone gem metal cloth",
    helmet: "leather cloth bone gem metal wood",
    armor: "leather cloth metal bone gem wood",
    legs: "leather cloth bone metal gem wood",
    boots: "leather cloth wood bone metal gem",
    ring: "leather bone metal gem cloth wood",
    charm: "bone leather gem metal cloth wood"
  },
  arbalist: {
    weapon: "wood metal leather bone gem cloth",
    helmet: "leather metal gem cloth bone wood",
    armor: "leather cloth metal bone gem wood",
    legs: "cloth leather metal bone gem wood",
    boots: "leather metal cloth wood bone gem",
    ring: "metal wood gem bone leather cloth",
    charm: "metal gem wood bone leather cloth"
  }
};
var familiesOf = (cls, place) => CRAFT[cls][place]?.split(" ") ?? [];
function materialsOf(cls, place, rank, count) {
  return familiesOf(cls, place).slice(0, count).map((family, i) => materialOf(family, i % 2 ? Math.max(0, rank - 1) : rank));
}

// shared/passives.ts
var PASSIVES = {
  lastStand: { name: "\xDAltima Defesa", about: "Ferido, ele aguenta mais.", cls: "warrior", skills: ["defense"], lastStand: { below: 0.5, guard: 0.4 } },
  blessing: { name: "B\xEAn\xE7\xE3o", about: "Fortalece o time inteiro, um pouco.", cls: "priest", skills: ["blessing"], blessing: { damage: 0.2, guard: 0.2 } },
  manaShield: { name: "Escudo de Mana", about: "Enquanto ele est\xE1 bem, a mana segura boa parte dos golpes.", cls: "mage", skills: ["fire", "lightning"], manaShield: { above: 0.5, guard: 0.65 } },
  livingBark: { name: "Casca Viva", about: "Recupera a pr\xF3pria vida sem parar.", cls: "druid", skills: ["earth"], regen: 67e-4 },
  vampiricTouch: { name: "Toque Vamp\xEDrico", about: "Rouba vida dos monstros para o mais ferido.", cls: "warlock", skills: ["lifesteal"], drain: 0.015 },
  barbedTips: { name: "Pontas Farpadas", about: "As flechas deixam os monstros lentos e rasgam a armadura.", cls: "archer", skills: ["bow"], slow: 0.13, armorBreak: 0.105 },
  bossHunt: { name: "Ca\xE7a ao Chefe", about: "Bate muito mais forte em chefes e no boss.", cls: "arbalist", skills: ["crossbow"], bossDamage: 0.53 }
};

// shared/abilities.ts
var TRIGGER_LIFE = { hurt: 0.5, wounded: 0.7, healthy: 0.5 };
var ABILITIES = {
  whirl: { name: "Corte Girat\xF3rio", about: "Gira a espada e corta todos os monstros.", cls: "warrior", skill: "attack", cooldown: 8, cast: 0, hit: 1.75, splash: 0.95 },
  ironAura: { name: "Aura de Ferro", about: "Ele recebe muito menos dano.", cls: "warrior", skill: "defense", cooldown: 22, cast: 0, ownGuard: { part: 0.45, seconds: 8 } },
  warAura: { name: "Aura de Guerra", about: "Ele causa muito mais dano.", cls: "warrior", skill: "attack", cooldown: 21, cast: 0, ownDamage: { part: 0.9, seconds: 8 } },
  bulwark: { name: "Muralha Viva", about: "Com menos de metade da vida, fica imune a tudo.", cls: "warrior", skill: "resistance", cooldown: 52, cast: 0, trigger: "hurt", immune: 5.6 },
  judgment: { name: "Julgamento", about: "Uma coluna de luz cai sobre o alvo.", cls: "priest", skill: "healing", cooldown: 9, cast: 1, hit: 4 },
  mending: { name: "Luz Curativa", about: "Cura o time inteiro quando algu\xE9m est\xE1 ferido.", cls: "priest", skill: "healing", cooldown: 18, cast: 0, trigger: "wounded", healAll: 0.35 },
  aegis: { name: "\xC9gide Sagrada", about: "Um escudo de luz protege o time inteiro.", cls: "priest", skill: "blessing", cooldown: 27, cast: 0.5, teamGuard: { part: 0.6, seconds: 6 } },
  resurrection: { name: "Ressurrei\xE7\xE3o", about: "Levanta um her\xF3i que caiu.", cls: "priest", skill: "healing", cooldown: 115, cast: 2, trigger: "fallen", revive: 1.5 },
  meteor: { name: "Meteoro", about: "Demora a lan\xE7ar, mas come\xE7a de longe. Esmaga e queima a onda toda.", cls: "mage", skill: "fire", cooldown: 18, cast: 3, far: true, hit: 7.4, splash: 4.7 },
  thunderbolt: { name: "Rel\xE2mpago", about: "Um raio forte em um alvo s\xF3.", cls: "mage", skill: "lightning", cooldown: 8, cast: 1.2, hit: 4.6, splash: 0.5 },
  combustion: { name: "Combust\xE3o", about: "Bate pouco, mas deixa todos queimando.", cls: "mage", skill: "fire", cooldown: 12, cast: 1, hit: 0.8, splash: 0.4, burn: { hit: 1, splash: 0.6, seconds: 6 } },
  chain: { name: "Corrente de Raios", about: "O raio salta de um monstro para o outro.", cls: "mage", skill: "lightning", cooldown: 10, cast: 0.8, hit: 2.95, splash: 1.95 },
  iceLances: { name: "Lan\xE7as de Gelo", about: "Estacas de gelo atravessam o alvo.", cls: "druid", skill: "ice", cooldown: 8, cast: 1.2, hit: 3.8, splash: 0.5 },
  spikes: { name: "Espinhos de Pedra", about: "O ch\xE3o se abre sob todos os monstros.", cls: "druid", skill: "earth", cooldown: 13, cast: 2, hit: 4.5, splash: 3 },
  blizzard: { name: "Nevasca", about: "Fere todos e deixa os monstros lentos.", cls: "druid", skill: "ice", cooldown: 16, cast: 1.5, hit: 2.1, splash: 1.55, slow: { part: 0.4, seconds: 6 } },
  quake: { name: "Terremoto", about: "Atordoa a onda inteira. Atordoado n\xE3o ataca.", cls: "druid", skill: "earth", cooldown: 20, cast: 1.5, hit: 1.8, splash: 1.3, stun: { seconds: 4.6, all: true } },
  siphon: { name: "Dreno Sombrio", about: "Fere todos e devolve vida a quem est\xE1 mais ferido.", cls: "warlock", skill: "dark", cooldown: 12, cast: 1.5, hit: 2.6, splash: 1.3, drain: 0.065 },
  plague: { name: "Praga", about: "Uma doen\xE7a consome todos os monstros aos poucos.", cls: "warlock", skill: "dark", cooldown: 14, cast: 1.2, hit: 0.4, splash: 0.4, burn: { hit: 0.72, splash: 0.5, seconds: 8 } },
  weakness: { name: "Maldi\xE7\xE3o da Fraqueza", about: "Os monstros amaldi\xE7oados batem mais fraco.", cls: "warlock", skill: "dark", cooldown: 17, cast: 1, hit: 1.8, splash: 1, slow: { part: 0.4, seconds: 7 } },
  bloodPact: { name: "Pacto de Sangue", about: "Paga com a pr\xF3pria vida para causar muito mais dano.", cls: "warlock", skill: "dark", cooldown: 21, cast: 0, trigger: "healthy", cost: 0.04, ownDamage: { part: 1.7, seconds: 8 } },
  arrowRain: { name: "Chuva de Flechas", about: "Flechas caem sobre todos os monstros.", cls: "archer", skill: "bow", cooldown: 13, cast: 0.8, hit: 3.3, splash: 2.55 },
  lightArrow: { name: "Flecha de Luz", about: "Magia dos elfos: um tiro de luz em um alvo.", cls: "archer", skill: "holy", cooldown: 9, cast: 0.8, hit: 3.8, splash: 0.5 },
  hunterMark: { name: "Marca do Ca\xE7ador", about: "O alvo marcado recebe mais dano das flechas dele.", cls: "archer", skill: "bow", cooldown: 12, cast: 0.4, hit: 1.05, mark: { part: 0.9, seconds: 8 } },
  rapidFire: { name: "Rajada \xC9lfica", about: "Atira muito mais r\xE1pido por um tempo.", cls: "archer", skill: "bow", cooldown: 17, cast: 0, ownHaste: { part: 1.8, seconds: 7 } },
  piercing: { name: "Tiro Perfurante", about: "Um virote pesado em um alvo s\xF3.", cls: "arbalist", skill: "crossbow", cooldown: 10, cast: 1.2, hit: 4.5 },
  explosive: { name: "Virote Explosivo", about: "Estoura no alvo e fere quem est\xE1 em volta.", cls: "arbalist", skill: "crossbow", cooldown: 13, cast: 1, hit: 3.05, splash: 2.05 },
  finisher: { name: "Tiro de Miseric\xF3rdia", about: "Fere muito mais quem est\xE1 com pouca vida.", cls: "arbalist", skill: "crossbow", cooldown: 9, cast: 0.8, hit: 2.5, execute: { below: 0.4, times: 2.5 } },
  stunBolt: { name: "Virote Atordoante", about: "Fere e atordoa o alvo. Atordoado n\xE3o ataca.", cls: "arbalist", skill: "crossbow", cooldown: 14, cast: 0.8, hit: 2.45, stun: { seconds: 4.4, all: false } },
  // No fim, para as duas iniciais da Sacerdote não mudarem.
  lightTouch: { name: "Toque de Luz", about: "Cura na hora quem apanhou, primeiro o da frente.", cls: "priest", skill: "healing", cooldown: 5, cast: 0, trigger: "scratched", instant: true, healOne: 0.15 }
};
var isPassive = (id) => Object.hasOwn(PASSIVES, id);
var ABILITY_SLOTS = 2;
var ALL = Object.keys(ABILITIES);
var OF_CLASS = Object.fromEntries(CLASS_IDS.map((cls) => [cls, ALL.filter((id) => ABILITIES[id].cls === cls)]));
var CHOICES = Object.fromEntries(CLASS_IDS.map((cls) => [cls, [...OF_CLASS[cls], ...Object.keys(PASSIVES).filter((id) => PASSIVES[id].cls === cls)]]));
var choicesOf = (cls) => CHOICES[cls];
var STARTING = Object.fromEntries(CLASS_IDS.map((cls) => [cls, OF_CLASS[cls].slice(0, ABILITY_SLOTS)]));
var startingAbilities = (cls) => STARTING[cls];

// shared/boss-skills.ts
var BOSS_SKILLS = {
  stun: { name: "Rugido Atordoante", about: "O time inteiro fica atordoado", seconds: [3, 5] },
  silence: { name: "Voz do Sil\xEAncio", about: "O time s\xF3 usa golpes comuns", seconds: [10, 20] },
  push: { name: "Impacto Colossal", about: "Joga o time para tr\xE1s", seconds: [2.2, 2.2] },
  summon: { name: "Chamado da Horda", about: "Traz monstros para a luta", seconds: [0, 0] }
};
var SKILL_FIRST = 8;
var SKILL_EVERY = 13;
var SUMMONED = 3;
var MAX_SUMMONS = 4;
var FURY = { after: 300, every: 20 };
var furyAt = (seconds) => 1 + Math.max(0, seconds - FURY.after) / FURY.every;
var secondsOf = (id, might) => {
  const [least, most] = BOSS_SKILLS[id].seconds;
  return least + (most - least) * might;
};
var ELEMENT_SKILLS = {
  fisico: ["stun", "push"],
  fogo: ["summon", "push"],
  gelo: ["stun", "silence"],
  raio: ["push", "silence"],
  terra: ["summon", "stun"],
  luz: ["silence", "push"],
  trevas: ["summon", "silence"]
};

// shared/rng.ts
function step(seed) {
  const next = seed + 1831565813 | 0;
  let t = Math.imul(next ^ next >>> 15, 1 | next);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return { value: ((t ^ t >>> 14) >>> 0) / 4294967296, seed: next };
}

// shared/waves.ts
var isChief = (role) => role === "captain" || role === "boss";
var ROLES = {
  common: { name: "Comum", about: "Bate em quem est\xE1 na frente.", hp: 1, atk: 1, worth: 1 },
  small: { name: "Filhote", about: "Fraco sozinho, mas vem em bando.", hp: 0.5, atk: 0.5, worth: 0.5 },
  brute: { name: "Bruto", about: "Aguenta mais e bate mais forte em quem est\xE1 na frente.", hp: 2.2, atk: 1.4, worth: 1.5 },
  shooter: { name: "Atirador", about: "Fica atr\xE1s e atira em quem est\xE1 na retaguarda.", hp: 0.8, atk: 1, worth: 1 },
  caster: { name: "Conjurador", about: "Enquanto vive, a onda ataca o time inteiro em \xE1rea.", hp: 1, atk: 1, worth: 1 },
  captain: { name: "Chefe", about: "Espera sozinho no fim de cada andar.", hp: 6, atk: 4, worth: 6 },
  boss: { name: "Boss", about: "Espera no fim da masmorra, e s\xF3 se abre com a chave dela.", hp: 20, atk: 1.6, worth: 0 }
};
var BOSS_STAGE = 100;
var CAPTAIN_FIGHT = ["captain"];
var BOSS_FIGHT = ["boss"];
var C = "common";
var S = "small";
var B = "brute";
var T = "shooter";
var M = "caster";
var FORMATIONS = {
  "2.5": [[C, C, S], [B, S, S], [C, S, S, S], [S, S, S, S, S], [C, S, T], [S, S, S, T], [C, S, M], [S, S, S, M]],
  "3": [[C, C, C], [C, C, S, S], [B, S, S, S], [S, S, S, S, S, S], [C, C, T], [B, S, T], [C, T, T], [S, S, S, S, T], [C, C, M], [B, S, M], [C, T, M]],
  "3.5": [[B, C, C], [B, C, S, S], [C, S, S, S, S, S], [B, C, T], [C, C, S, T], [S, S, S, T, T], [B, C, M], [C, S, S, S, M], [C, S, T, M]],
  "4": [[B, B, C], [B, C, C, S], [C, C, T, T], [B, S, S, S, T], [C, C, C, M], [B, S, S, S, M], [S, S, S, S, T, M]]
};
var PLANS = [
  [3, 3.5, 3.5, 4],
  [2.5, 3, 3, 3, 3.5],
  [2.5, 2.5, 2.5, 2.5, 3, 3]
];
var CALM_FLOORS = 8;
var CALM_PLANS = PLANS.slice(1);
var isCalm = (wave) => !wave.includes(B) && wave.filter((role) => role === T).length < 2;
var seedOf = (floor, pattern) => Math.imul(floor * 131 + pattern, 2654435761) >>> 0;
var plans = /* @__PURE__ */ new Map();
function wavesOf(floor, pattern = 0, casters = true, calm = floor <= CALM_FLOORS) {
  const key = ((floor * 64 + pattern) * 2 + Number(casters)) * 2 + Number(calm);
  let plan = plans.get(key);
  if (!plan) plans.set(key, plan = draw(floor, pattern, casters, calm));
  return plan;
}
function draw(floor, pattern, casters, calm) {
  let { seed } = step(seedOf(floor, pattern));
  const pick2 = (options) => {
    const next = step(seed);
    seed = next.seed;
    return options[Math.floor(next.value * options.length)];
  };
  const worths = pick2(calm ? CALM_PLANS : PLANS);
  const shooterAt = pick2(worths.map((_, i) => i));
  const casterAt = casters ? pick2(worths.map((_, i) => i).filter((i) => i !== shooterAt)) : -1;
  const waves = [];
  const order2 = [shooterAt, casterAt, ...worths.map((_, i) => i).filter((i) => i !== shooterAt && i !== casterAt)].filter((i) => i >= 0);
  for (const i of order2) {
    waves[i] = pick2(FORMATIONS[worths[i]].filter((wave) => !waves.includes(wave) && (casters || !wave.includes(M)) && (!calm || isCalm(wave)) && (i !== shooterAt || wave.includes(T)) && (i !== casterAt || wave.includes(M))));
  }
  return waves;
}
var waveAt = (floor, stage, pattern, casters, calm) => stage === BOSS_STAGE ? BOSS_FIGHT : wavesOf(floor, pattern, casters, calm)[stage] ?? CAPTAIN_FIGHT;
var worthOf = (wave) => wave.reduce((sum, role) => sum + ROLES[role].worth, 0);

// shared/stats.ts
var STATS = {
  attackSpeed: { name: "Velocidade de ataque", about: "Mais golpes por segundo." },
  cooldown: { name: "Recarga", about: "Encurta a espera entre magias." },
  cast: { name: "Lan\xE7amento", about: "Encurta o tempo parado lan\xE7ando." },
  crit: { name: "Cr\xEDtico", about: "Chance de o golpe valer mais." },
  critDamage: { name: "Dano cr\xEDtico", about: "Aumenta o golpe cr\xEDtico." },
  pierce: { name: "Penetra\xE7\xE3o", about: "Ignora parte da defesa do monstro." },
  heal: { name: "Cura", about: "Mais vida devolvida." },
  drain: { name: "Dreno", about: "Mais vida roubada." },
  armor: { name: "Armadura", about: "Reduz golpes f\xEDsicos." },
  all: { name: "Defesa Elemental", about: "Reduz golpes dos seis elementos. \xC9 rara." },
  fogo: { name: "Defesa contra fogo", about: "Reduz golpes de fogo." },
  gelo: { name: "Defesa contra gelo", about: "Reduz golpes de gelo." },
  raio: { name: "Defesa contra raio", about: "Reduz golpes de raio." },
  terra: { name: "Defesa contra terra", about: "Reduz golpes de terra." },
  luz: { name: "Defesa contra luz", about: "Reduz golpes de luz." },
  trevas: { name: "Defesa contra trevas", about: "Reduz golpes das trevas." },
  speed: { name: "Velocidade", about: "O her\xF3i anda mais r\xE1pido e chega antes na luta." }
};
var STAT_IDS = Object.keys(STATS);
var ARMOR_LIMIT = 0.6;
var ELEMENTAL_LIMIT = 0.7;
var STAT_LIMITS = {
  attackSpeed: 0.7,
  cooldown: 0.5,
  cast: 0.5,
  crit: 0.3,
  critDamage: 0.5,
  pierce: 0.6,
  heal: 0.5,
  drain: 0.5,
  speed: 0.5,
  armor: ARMOR_LIMIT,
  all: ELEMENTAL_LIMIT,
  fogo: ELEMENTAL_LIMIT,
  gelo: ELEMENTAL_LIMIT,
  raio: ELEMENTAL_LIMIT,
  terra: ELEMENTAL_LIMIT,
  luz: ELEMENTAL_LIMIT,
  trevas: ELEMENTAL_LIMIT
};
var DAMAGE_BONUS_LIMIT = 0.5;
var SLOT_STATS = [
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
  { critDamage: 16, all: 8 }
];
var GUARD_CYCLE = ["trevas", "gelo", "terra", "fogo", "raio", "luz"];
var ELEMENT_GUARDS = {
  armor: { points: 24, ahead: 0 },
  off: { points: 20, ahead: 1 },
  legs: { points: 16, ahead: 3 }
};
var elementGuard = (kind) => {
  const place = placeOf(slotOf(kind));
  return place === "off" && SLOTS[slotOf(kind)].cls !== "warrior" ? void 0 : ELEMENT_GUARDS[place];
};
function guardedBy(kind) {
  const guard = elementGuard(kind);
  return guard ? GUARD_CYCLE[(rankOf(kind) + guard.ahead) % GUARD_CYCLE.length] : null;
}
var QUALITY = [0.2, 0.3, 0.42, 0.56, 0.7, 0.85, 1];
var quality = (tier) => QUALITY[tier];
function statsOf(kind, tier) {
  return KNOWN_STATS[kind * TIERS.length + tier] ??= countStats(kind, tier);
}
var KNOWN_STATS = [];
function countStats(kind, tier) {
  const part = quality(tier);
  const element = guardedBy(kind);
  const full = { ...SLOT_STATS[slotOf(kind)], ...element && { [element]: elementGuard(kind).points } };
  return Object.fromEntries(Object.entries(full).map(([id, most]) => [id, most * part]));
}
var REFINE_BONUS = 0.01;
var refined = (plus = 0) => 1 + plus * REFINE_BONUS;
var wornStats = ({ kind, tier, plus }) => plus ? Object.fromEntries(Object.entries(statsOf(kind, tier)).map(([id, points]) => [id, points * refined(plus)])) : statsOf(kind, tier);
var HALF_EFFECT_POINTS = 60;
var effectOf = (id, points) => STAT_LIMITS[id] * points / (points + HALF_EFFECT_POINTS);
function effectsOf(sources) {
  const sum = {};
  for (const points of sources) for (const [id, value] of Object.entries(points)) sum[id] = (sum[id] ?? 0) + value;
  return Object.fromEntries(Object.entries(sum).map(([id, points]) => [id, effectOf(id, points + (id in ELEMENTS ? sum.all ?? 0 : 0))]));
}
var guardAgainst = (stats, attack) => attack === null || attack === "fisico" ? Math.min(ARMOR_LIMIT, stats.armor ?? 0) : Math.min(ELEMENTAL_LIMIT, stats[attack] ?? stats.all ?? 0);

// shared/balance.ts
var REST_SECONDS = 3;
var STARTING_SKILL = 10;
var KNEE = 100;
var MOB = {
  hp: { first: 565, rate: 1.034, beyond: 0.35 },
  atk: { first: 1.4, rate: 1.0445, beyond: 1 },
  xp: { first: 2.7, rate: 1.053, beyond: 1.25 },
  gold: { first: 1, rate: 1.04, beyond: 1.5 }
};
var grown = ({ first, rate, beyond }, strength) => first * rate ** (Math.min(strength, KNEE) - 1) * Math.max(1, strength / KNEE) ** beyond;
var NOVICE = { hp: { part: 0.4, until: 20 }, atk: { part: 0.65, until: 20 }, xp: { part: 0.4, until: 20 } };
var eased = ({ part, until }, strength) => Math.min(1, part + (1 - part) * (strength - 1) / (until - 1));
var XP_BONUS_PER_EXTRA_HERO = 0.2;
var NEUTRAL = { attack: null, takes: {}, defense: 0, area: 0 };
var GUARD = { without: 1.5, with: 0.7 };
var HEAVY_AIR = 0.8;
var MENDING_PER_SECOND = 0.035;
var HEAL_CAPS = { second: 0.02, one: 0.075, all: 0.17, revive: 0.8 };
var PENETRATION_LIMIT = 0.5;
var BASE_DAMAGE = 27;
var SKILL_WEIGHT = 1 / 16;
var LEVEL_WEIGHT = 15;
var GUARD_SCALE = 7e3;
var ELEMENTAL_SCALE = 2e4;
var CRIT = { chance: 0.05, bonus: 0.5 };
var BASE_CRIT = 1 + CRIT.chance * CRIT.bonus;
var matchup = (element, { takes }, pierced = 0) => {
  const part = takes[element] ?? 1;
  return element === "fisico" && part > 0 && part < 1 ? 1 - (1 - part) * (1 - pierced) : part;
};
var skillOf = (f, id) => f.skills[id] ?? 0;
var statOf = (f, id) => Math.min(STAT_LIMITS[id], f.stats?.[id] ?? 0);
var penetrationAt = (level, skill) => PENETRATION_LIMIT * effectAt(level, skill);
var penetrationOf = (f) => CLASSES[f.cls].skills.includes("penetration") ? penetrationAt(f.level, skillOf(f, "penetration")) : 0;
var throughDefense = (f, foe) => 1 - foe.defense * (1 - Math.min(STAT_LIMITS.pierce, statOf(f, "pierce") + penetrationOf(f)));
var powerAt = (level, skill) => BASE_DAMAGE + LEVEL_WEIGHT * Math.sqrt(level) + skill ** 2 * SKILL_WEIGHT;
var forceIn = (f, id) => (powerAt(f.level, skillOf(f, id)) + f.attack) * CLASSES[f.cls].damage;
var throughGuard = (skill) => 1 / (1 + skill ** 2 / GUARD_SCALE);
var throughResistance = (skill) => 1 / (1 + skill ** 2 / ELEMENTAL_SCALE);
var wardOf = ({ potions }, attack) => potions?.guard?.element === attack ? potions.guard.part : 0;
var dressed = (f, attack, limit) => Math.min(limit, 1 - (1 - guardAgainst(f.stats ?? {}, attack)) * (1 - wardOf(f, attack)));
var throughArmor = (f, attack) => throughGuard(skillOf(f, "defense")) * (1 - (attack ? dressed(f, attack, ARMOR_LIMIT) : guardAgainst(f.stats ?? {}, attack)));
var elementalDefense = (f, attack) => Math.min(ELEMENTAL_LIMIT, 1 - throughResistance(skillOf(f, "resistance")) * (1 - guardAgainst(f.stats ?? {}, attack)) * (1 - wardOf(f, attack)));
var baseDamage = (f, id, foe) => {
  const { element } = SKILLS[id];
  return element ? forceIn(f, id) * matchup(element, foe, penetrationOf(f)) * throughDefense(f, foe) / BASE_CRIT : 0;
};
var HEAL_PER_HIGH_LEVEL = 2;
var HIGH_LEVEL = 100;
var highHealing = (level) => HEAL_PER_HIGH_LEVEL * Math.max(0, level - HIGH_LEVEL);
var healPower = (f) => CLASSES[f.cls].skills.includes("healing") ? forceIn(f, "healing") + highHealing(f.level) : 0;
var HALF_EFFECT = 320;
var effectAt = (level, skill) => powerAt(level, skill) / (powerAt(level, skill) + HALF_EFFECT);
var steadyEffectAt = (level, skill) => 0.5 + effectAt(level, skill) / 2;
function passiveAt(id, level, skill) {
  const { lastStand, blessing, manaShield, regen, drain, slow, armorBreak, bossDamage } = PASSIVES[id];
  const slight = effectAt(level, skill), strong = steadyEffectAt(level, skill);
  return {
    ...lastStand && { lastStand: { ...lastStand, guard: lastStand.guard * strong } },
    ...manaShield && { manaShield: { ...manaShield, guard: manaShield.guard * strong } },
    ...blessing && { blessing: { damage: blessing.damage * slight, guard: blessing.guard * slight } },
    ...drain && { drain: drain * slight },
    ...regen && { regen: regen * strong },
    ...slow && { slow: slow * strong },
    ...armorBreak && { armorBreak: armorBreak * strong },
    ...bossDamage && { bossDamage: bossDamage * strong }
  };
}
function powerIn(f, id, foe = NEUTRAL) {
  const def = ABILITIES[id];
  const { hit = 0, splash = 0, burn } = def;
  const base = baseDamage(f, def.skill, foe);
  const healing = healPower(f);
  const strength = steadyEffectAt(f.level, skillOf(f, def.drain ? "lifesteal" : def.skill));
  return {
    id,
    def,
    useless: hit > 0 && base === 0,
    cooldown: def.cooldown * (1 - statOf(f, "cooldown")),
    cast: def.cast * (1 - statOf(f, "cast")),
    hit: base * hit,
    splash: base * splash,
    burn: base * (burn?.hit ?? 0),
    burnSplash: base * (burn?.splash ?? 0),
    strength,
    stun: (def.stun?.seconds ?? 0) * strength,
    immune: (def.immune ?? 0) * strength,
    healOne: healing * (def.healOne ?? 0),
    healAll: healing * (def.healAll ?? 0),
    revive: healing * (def.revive ?? 0)
  };
}
var loadoutOf = (f) => f.abilities ?? startingAbilities(f.cls);
var powersOf = (f, foe = NEUTRAL) => loadoutOf(f).flatMap((id) => isPassive(id) ? [] : [powerIn(f, id, foe)]);
var NO_PASSIVE = {};
var passiveOf = (f) => {
  const id = loadoutOf(f).find(isPassive);
  return id ? passiveAt(id, f.level, Math.max(...PASSIVES[id].skills.map((skill) => skillOf(f, skill)))) : NO_PASSIVE;
};
var bestSkill = (f, foe = NEUTRAL) => CLASSES[f.cls].skills.reduce((best, id) => baseDamage(f, id, foe) > baseDamage(f, best, foe) ? id : best);
function rhythmOf(f, id, foe = NEUTRAL) {
  const { speed, hits } = CLASSES[f.cls];
  return {
    hit: baseDamage(f, id, foe) * hits / speed,
    every: 1 / (speed * (1 + statOf(f, "attackSpeed"))),
    crit: CRIT.chance + statOf(f, "crit"),
    critPower: 1 + CRIT.bonus + statOf(f, "critDamage")
  };
}
var life = (f) => (150 + f.level * 15 + f.health) * CLASSES[f.cls].life;
var byFrontOrder = (team) => [...team].sort((a, b) => FRONT_ORDER.indexOf(a.cls) - FRONT_ORDER.indexOf(b.cls));
var guardOf = (attack, has) => attack === null ? 1 : ELEMENT_RULES[attack].guardians.some(has) ? GUARD.with : GUARD.without;
var healingOf = (f) => (passiveOf(f).drain ?? 0) * (1 + statOf(f, "drain"));
function groupPassives(team) {
  let bonus = 0, taken = 1;
  for (const f of team) {
    const { blessing, slow = 0, armorBreak = 0 } = passiveOf(f);
    bonus += (blessing?.damage ?? 0) + armorBreak;
    taken *= (1 - (blessing?.guard ?? 0)) * (1 - slow);
  }
  return { bonus: Math.min(DAMAGE_BONUS_LIMIT, bonus), taken };
}
function forceOf(team, foe = NEUTRAL, weakened = false) {
  const has = (cls) => team.some((f) => f.cls === cls);
  const { bonus, taken } = groupPassives(team);
  const boostOf = ({ potions }, id) => {
    const own = potions?.attack && potions.attack.element === SKILLS[id].element ? potions.attack.part : 0;
    return (1 + Math.min(DAMAGE_BONUS_LIMIT, bonus + own)) * (weakened ? HEAVY_AIR : 1);
  };
  const shared = guardOf(foe.attack, has) * taken;
  const { attack } = foe;
  const strikers = team.map((f) => {
    const skill = bestSkill(f, foe);
    const rhythm = rhythmOf(f, skill, foe);
    const stride = (1 - statOf(f, "speed")) / CLASSES[f.cls].pace;
    return {
      ...rhythm,
      hit: rhythm.hit * boostOf(f, skill),
      stride,
      walk: REST_SECONDS * stride,
      cls: f.cls,
      skill,
      passive: passiveOf(f),
      maxLife: life(f),
      healing: healingOf(f),
      mending: MENDING_PER_SECOND * healPower(f) * (1 + statOf(f, "heal")),
      care: 1 + statOf(f, f.cls === "warlock" ? "drain" : "heal"),
      powers: powersOf(f, foe).map((power) => {
        const boost = boostOf(f, power.def.skill);
        return { ...power, hit: power.hit * boost, splash: power.splash * boost, burn: power.burn * boost, burnSplash: power.burnSplash * boost };
      }),
      taken: shared * (attack === null || attack === "fisico" ? throughArmor(f, attack) : 1 - elementalDefense(f, attack))
    };
  });
  return { strikers, foeArea: foe.area, empty: MAX_TEAM - team.length, foeDefense: foe.defense, pattern: foe.pattern ?? 0, curve: foe.curve ?? PLAIN, boss: foe.boss };
}
function mob(strength, defense = 0) {
  return {
    hp: grown(MOB.hp, strength) * eased(NOVICE.hp, strength) * (1 - defense),
    atk: grown(MOB.atk, strength) * eased(NOVICE.atk, strength),
    xp: grown(MOB.xp, strength) * eased(NOVICE.xp, strength),
    gold: grown(MOB.gold, strength)
  };
}
var PAY_BY_EMPTY = [1, 0.75, 0.5];
var teamPay = (size) => PAY_BY_EMPTY[MAX_TEAM - size];
var xpShare = (heroes) => (1 + XP_BONUS_PER_EXTRA_HERO * (heroes - 1)) / heroes;
var xpToNext = (level) => 50 * level ** 2 - 150 * level + 200;
var skillCost = (skill) => 50 * 1.1 ** (Math.min(skill, SKILL_KNEE) - STARTING_SKILL) * 1.15 ** Math.max(0, skill - SKILL_KNEE);
var SKILL_KNEE = 40;
var EARLY_LEVELS = 16;
var earlyXp = (level) => Math.max(1, 4.5 - (level - 1) * 3.5 / (EARLY_LEVELS - 1));
var PLAIN = { start: 1, step: 1 };
var strengthAt = ({ start, step: step2 }, floor) => start + step2 * (floor - 1);
var calmAt = ({ start }, floor) => start === PLAIN.start && floor <= CALM_FLOORS;
function foesAt(floor, stage, { foeDefense, foeArea, pattern, curve, boss }) {
  const { hp, atk } = mob(strengthAt(curve, floor), foeDefense);
  return waveAt(floor, stage, pattern, foeArea > 0, calmAt(curve, floor)).map((role) => {
    const kit = role === "boss" ? boss : void 0;
    return { role, hp: hp * ROLES[role].hp * (kit?.hp ?? 1), atk: atk * ROLES[role].atk * (kit?.atk ?? 1) };
  });
}
function summonedAt(floor, { foeDefense, curve }) {
  const { hp, atk } = mob(strengthAt(curve, floor), foeDefense);
  return Array.from({ length: SUMMONED }, () => ({ role: "small", hp: hp * ROLES.small.hp, atk: atk * ROLES.small.atk }));
}

// shared/combat.ts
var MOB_EVERY = 2;
var MOB_FIRST = 1;
var AREA_EVERY = 3;
var SHOT_FIRST = 2;
var SHOT = { back: 0.65, alone: 1.2 };
var CASTER_AREA = 1.9;
var EMPTY_WEIGHT = 0.5;
var HEAL_EVERY = 2;
var APPROACH = { first: 1, next: 0.3 };
var SCRATCH = 1e-9;
var OPENING_GAP = 0.15;
var FAR_WALK = 0.6;
var BURN_EVERY = 1;
var BOSS_STUN = 0.5;
var GUARD_LIMIT = 0.7;
var none = () => ({ part: 0, until: 0 });
var newActor = (is, id, vital) => ({
  id,
  is,
  hp: is.maxLife * (vital?.life ?? 1),
  nextHit: id * OPENING_GAP,
  ready: is.powers.map((power, slot) => vital?.ready[slot] ?? 0),
  casting: -1,
  castEnd: 0,
  arriveAt: 0,
  busyUntil: 0,
  power: none(),
  mark: { ...none(), mob: -1 },
  haste: none(),
  guard: none(),
  immuneUntil: 0,
  heldUntil: 0,
  silencedUntil: 0
});
function fight(force, floor, stage = 0, { luck = 1, roll, vitals = [], on } = {}) {
  const foes = foesAt(floor, stage, force);
  const mobs = foes.map(({ hp }) => hp);
  const actors = force.strikers.map((striker, i) => newActor(striker, i, vitals[i]));
  const stunned = foes.map(() => 0);
  const slowed = foes.map(none);
  const teamGuard = none();
  const dealt = force.strikers.map(() => 0);
  let burns = [];
  let target = 0;
  let now = 0;
  let mobAt = MOB_FIRST;
  let shotAt = foes.some(({ role }) => role === "shooter") ? SHOT_FIRST : Infinity;
  const isBoss2 = foes[0].role === "boss";
  const kit = isBoss2 ? force.boss : void 0;
  let skillAt = kit?.skills.length ? SKILL_FIRST : Infinity;
  let used = 0;
  let calls = 0;
  let volleys = 0;
  let beats = 0;
  let healedAt = 0;
  let sought = -1;
  let walks = 0;
  const lead = () => actors.find(({ hp }) => hp > 0) ?? actors[0];
  const present = () => actors.filter(({ hp, arriveAt }) => hp > 0 && arriveAt <= now);
  function closeIn() {
    const tank = actors.find(({ is, hp }) => is.cls === "warrior" && hp > 0);
    if (!tank || target >= mobs.length || target === sought) return;
    const { role } = foes[target];
    if (role !== "shooter" && role !== "caster") return;
    sought = target;
    const seconds = (walks++ ? APPROACH.next : APPROACH.first) * tank.is.stride;
    tank.busyUntil = Math.max(now, tank.busyUntil) + seconds;
    tank.nextHit = Math.max(tank.nextHit, tank.busyUntil);
    on?.({ at: now, type: "approach", hero: tank.id, mob: target, seconds });
  }
  const active = ({ part, until }) => until > now ? part : 0;
  const start = (effect, part, seconds) => {
    if (active(effect) > part) return;
    effect.part = part;
    effect.until = now + seconds;
  };
  const critOf = ({ crit, critPower }) => (roll ? roll() < crit ? critPower : 1 : 1 + crit * (critPower - 1)) * luck;
  const isCrit = ({ critPower }, power) => roll !== void 0 && power >= critPower * luck;
  const boostOf = ({ power, mark, is: { passive } }, mob2) => 1 + active(power) + (mark.mob === mob2 ? active(mark) : 0) + (isChief(foes[mob2].role) ? passive.bossDamage ?? 0 : 0);
  function wound(hero, mob2, amount) {
    const before = mobs[mob2];
    const left = before - amount;
    mobs[mob2] = left <= foes[mob2].hp * 1e-9 ? 0 : left;
    dealt[hero] += before - mobs[mob2];
    return mobs[mob2];
  }
  function buryDead(wounded) {
    for (const { mob: mob2, hp } of wounded) if (hp === 0) on?.({ at: now, type: "kill", mob: mob2 });
    if (isBoss2) aimAtBoss();
    else while (target < mobs.length && mobs[target] === 0) target++;
    closeIn();
  }
  function aimAtBoss() {
    const next = mobs.findIndex((hp, mob2) => mob2 > 0 && hp > 0);
    if (mobs[0] > 0) {
      target = Math.max(0, next);
      return;
    }
    for (const mob2 of aliveMobs()) {
      mobs[mob2] = 0;
      on?.({ at: now, type: "kill", mob: mob2 });
    }
    target = mobs.length;
  }
  function strike(actor) {
    const { is } = actor;
    const power = critOf(is);
    const mob2 = target;
    const amount = is.hit * power * boostOf(actor, mob2);
    actor.nextHit = now + is.every / (1 + active(actor.haste));
    const hp = wound(actor.id, mob2, amount);
    on?.({ at: now, type: "hit", hero: actor.id, mob: mob2, amount, crit: isCrit(is, power), hp });
    if (hp === 0) buryDead([{ mob: mob2, hp }]);
  }
  function isWanted({ hp, is }, { useless, def: { trigger } }) {
    if (useless) return false;
    if (trigger === void 0) return true;
    if (trigger === "hurt") return hp < is.maxLife * TRIGGER_LIFE.hurt;
    if (trigger === "healthy") return hp > is.maxLife * TRIGGER_LIFE.healthy;
    if (trigger === "fallen") return actors.some((one) => one.hp <= 0);
    if (trigger === "scratched") return present().some((one) => one.hp < one.is.maxLife * (1 - SCRATCH));
    return actors.some((one) => one.hp > 0 && one.hp < one.is.maxLife * TRIGGER_LIFE.wounded);
  }
  function nextAct(actor) {
    if (actor.casting >= 0) return actor.castEnd;
    const free = Math.max(now, actor.busyUntil);
    let at = Math.max(free, actor.nextHit);
    for (let slot = 0; slot < actor.ready.length; slot++) {
      const ready = Math.max(free, actor.ready[slot], actor.silencedUntil);
      if (ready <= at && !actor.is.powers[slot].def.instant && isWanted(actor, actor.is.powers[slot])) at = ready;
    }
    return at;
  }
  function act(actor) {
    if (actor.casting >= 0) return release(actor);
    const slot = actor.silencedUntil > now ? -1 : actor.ready.findIndex((ready, i) => ready <= now && !actor.is.powers[i].def.instant && isWanted(actor, actor.is.powers[i]));
    if (slot < 0) return strike(actor);
    startCast(actor, slot, now);
    if (actor.castEnd <= now) release(actor);
  }
  function touch(actor, slot) {
    const { id: ability, cooldown, healOne } = actor.is.powers[slot];
    actor.ready[slot] = now + cooldown;
    on?.({ at: now, type: "recharge", hero: actor.id, slot, seconds: cooldown });
    const front = present()[0];
    restore(actor, front.hp < front.is.maxLife * (1 - SCRATCH) ? front : mostWounded(), healOne, HEAL_CAPS.one, ability);
  }
  function startCast(actor, slot, from) {
    const { id: ability, cast } = actor.is.powers[slot];
    actor.casting = slot;
    actor.castEnd = from + cast;
    if (cast) on?.({ at: from, type: "cast", hero: actor.id, ability, lasts: cast });
  }
  function release(actor) {
    const power = actor.is.powers[actor.casting];
    actor.ready[actor.casting] = now + power.cooldown;
    on?.({ at: now, type: "recharge", hero: actor.id, slot: actor.casting, seconds: power.cooldown });
    actor.nextHit = Math.max(actor.nextHit + power.cast, now);
    actor.casting = -1;
    help(actor, power);
    if (power.hit) harm(actor, power);
  }
  function harm(actor, power) {
    const { id: ability, def, hit, splash, burn, burnSplash, strength } = power;
    const { is } = actor;
    const crit = critOf(is);
    const main = target;
    const hits = [], amounts = [];
    for (const mob2 of [main, ...aliveMobs().filter((other) => other !== main)]) {
      const boost = crit * boostOf(actor, mob2);
      const finishing = def.execute && mobs[mob2] < foes[mob2].hp * def.execute.below ? def.execute.times : 1;
      const amount = (mob2 === main ? hit : splash) * boost * finishing;
      amounts[mob2] = (mob2 === main ? burn : burnSplash) * boost;
      if (amount > 0) hits.push({ mob: mob2, amount, hp: wound(actor.id, mob2, amount) });
    }
    on?.({ at: now, type: "spell", hero: actor.id, ability, mob: main, crit: isCrit(is, crit), hits });
    if (def.burn) burns.push({ hero: actor.id, ability, next: now + BURN_EVERY, left: def.burn.seconds, amounts });
    curse(actor, power, main);
    buryDead(hits);
    if (def.drain) {
      const to = mostWounded();
      restore(actor, to, def.drain * strength * to.is.maxLife, 1, ability);
    }
  }
  function curse(actor, { id: ability, def: { stun, slow, mark }, strength, stun: stunSeconds }, main) {
    if (!stun && !slow && !mark) return;
    const alive = aliveMobs();
    const tell = (effect, mobs2) => {
      if (mobs2.length) on?.({ at: now, type: "curse", hero: actor.id, ability, effect, mobs: mobs2 });
    };
    if (stun) {
      const struck = alive.filter((mob2) => stun.all || mob2 === main).map((mob2) => ({ mob: mob2, lasts: stunSeconds * (isChief(foes[mob2].role) ? BOSS_STUN : 1) }));
      for (const { mob: mob2, lasts } of struck) stunned[mob2] = Math.max(stunned[mob2], now + lasts);
      tell("stun", struck);
    }
    if (slow) {
      for (const mob2 of alive) start(slowed[mob2], slow.part * strength, slow.seconds);
      tell("slow", alive.map((mob2) => ({ mob: mob2, lasts: slow.seconds })));
    }
    if (mark && mobs[main] > 0) {
      actor.mark = { mob: main, part: mark.part * strength, until: now + mark.seconds };
      tell("mark", [{ mob: main, lasts: mark.seconds }]);
    }
  }
  function help(actor, { id: ability, def, strength, healAll, revive, immune }) {
    const { cost, teamGuard: shield, ownGuard, ownDamage, ownHaste } = def;
    const standing = present();
    const tell = (effect, heroes, lasts) => on?.({ at: now, type: "aura", hero: actor.id, ability, effect, heroes: heroes.map(({ id }) => id), lasts });
    if (cost) {
      const amount = actor.is.maxLife * cost;
      actor.hp -= amount;
      on?.({ at: now, type: "pay", hero: actor.id, amount, life: actor.hp / actor.is.maxLife });
    }
    if (shield) {
      start(teamGuard, shield.part * strength, shield.seconds);
      tell("guard", standing, shield.seconds);
    }
    if (ownGuard) {
      start(actor.guard, ownGuard.part * strength, ownGuard.seconds);
      tell("guard", [actor], ownGuard.seconds);
    }
    if (ownDamage) {
      start(actor.power, ownDamage.part * strength, ownDamage.seconds);
      tell("power", [actor], ownDamage.seconds);
    }
    if (ownHaste) {
      start(actor.haste, ownHaste.part * strength, ownHaste.seconds);
      actor.nextHit = now;
      tell("haste", [actor], ownHaste.seconds);
    }
    if (immune) {
      actor.immuneUntil = now + immune;
      tell("immune", [actor], immune);
    }
    if (healAll) for (const one of standing) restore(actor, one, healAll, HEAL_CAPS.all, ability);
    if (revive) raise(actor, revive);
  }
  function raise(actor, life2) {
    const fallen = actors.find(({ hp }) => hp <= 0);
    if (!fallen) return;
    fallen.hp = Math.min(HEAL_CAPS.revive * fallen.is.maxLife, life2 * actor.is.care);
    fallen.nextHit = now + fallen.is.every;
    fallen.casting = -1;
    on?.({ at: now, type: "revive", hero: actor.id, target: fallen.id, life: fallen.hp / fallen.is.maxLife });
  }
  function restore(from, to, life2, cap, ability) {
    const amount = Math.min(to.is.maxLife - to.hp, life2 * from.is.care, cap * to.is.maxLife);
    if (amount <= 0) return;
    to.hp += amount;
    on?.({ at: now, type: "heal", hero: from.id, target: to.id, amount, life: to.hp / to.is.maxLife, ability });
  }
  function burnOn(burn) {
    burn.next = now + BURN_EVERY;
    if (--burn.left <= 0) burns = burns.filter((other) => other !== burn);
    const hits = [];
    burn.amounts.forEach((amount, mob2) => {
      if (amount > 0 && mobs[mob2] > 0) hits.push({ mob: mob2, amount, hp: wound(burn.hero, mob2, amount) });
    });
    if (!hits.length) return;
    on?.({ at: now, type: "burn", hero: burn.hero, ability: burn.ability, hits });
    buryDead(hits);
  }
  const aliveMobs = () => foes.flatMap((_, mob2) => mobs[mob2] > 0 ? [mob2] : []);
  const awake = (mob2) => stunned[mob2] < now;
  const attackOf2 = (group) => group.reduce((sum, mob2) => sum + foes[mob2].atk * (1 - active(slowed[mob2])), 0) * MOB_EVERY * (isBoss2 ? furyAt(now) : 1);
  function hurt(actor, blow) {
    const { lastStand, manaShield } = actor.is.passive;
    const life2 = actor.hp / actor.is.maxLife;
    const own = (lastStand && life2 < lastStand.below ? lastStand.guard : 0) + (manaShield && life2 > manaShield.above ? manaShield.guard : 0);
    const guard = Math.min(GUARD_LIMIT, active(teamGuard) + active(actor.guard) + own);
    const amount = actor.immuneUntil > now ? 0 : blow * actor.is.taken * (1 - guard);
    actor.hp = Math.max(0, actor.hp - amount);
    return { hero: actor.id, amount, life: actor.hp / actor.is.maxLife };
  }
  function countFallen(standing) {
    for (const { id, hp } of standing) if (hp === 0) on?.({ at: now, type: "fall", hero: id });
  }
  function mobsAttack() {
    mobAt = now + MOB_EVERY;
    const alive = aliveMobs().filter(awake);
    const boss = isChief(foes[0].role);
    const area = ++beats % AREA_EVERY === 0 && force.foeArea > 0 && (boss ? alive.includes(0) : alive.some((mob2) => foes[mob2].role === "caster"));
    const close = alive.filter((mob2) => foes[mob2].role !== "shooter");
    if (!close.length) return;
    const blow = attackOf2(close);
    const swept = area ? attackOf2(alive) * AREA_EVERY * force.foeArea * (boss ? 1 : CASTER_AREA) : 0;
    const standing = present();
    if (!standing.length) return;
    const hits = standing.slice(0, area ? void 0 : 1).map((actor, i) => hurt(actor, i === 0 ? blow + swept * EMPTY_WEIGHT * force.empty : swept));
    on?.({ at: now, type: "mobs", mobs: close, area, hits });
    countFallen(standing);
  }
  function shoot() {
    shotAt = now + MOB_EVERY;
    const alive = aliveMobs().filter((mob2) => foes[mob2].role === "shooter");
    if (!alive.length) {
      shotAt = Infinity;
      return;
    }
    const shooters = alive.filter(awake);
    if (!shooters.length) return;
    const standing = present();
    if (!standing.length) return;
    const back = standing.slice(1);
    const shots = shooters.map((mob2, i) => ({ mob: mob2, ...hurt(back[(volleys + i) % back.length] ?? standing[0], attackOf2([mob2]) * (back.length ? SHOT.back : SHOT.alone)) }));
    volleys++;
    on?.({ at: now, type: "shots", shots });
    countFallen(standing);
  }
  function useSkill({ skills, might }) {
    if (!awake(0)) {
      skillAt = stunned[0] + SCRATCH;
      return;
    }
    skillAt = now + SKILL_EVERY;
    const skill = skills[used++ % skills.length];
    if (skill === "summon") return call();
    const seconds = secondsOf(skill, might);
    const caught = present().filter(({ immuneUntil }) => immuneUntil <= now);
    const front = seconds * (caught[0]?.is.stride ?? 1);
    const heroes = caught.map((actor) => {
      const lasts = skill === "push" ? Math.max(front, seconds * actor.is.stride) : seconds;
      actor.casting = -1;
      if (skill === "silence") actor.silencedUntil = now + lasts;
      else hold(actor, lasts);
      if (skill === "push") actor.arriveAt = now + lasts;
      return { hero: actor.id, lasts };
    });
    on?.({ at: now, type: "boss", skill, heroes, called: [] });
  }
  function hold(actor, seconds) {
    actor.heldUntil = now + seconds;
    actor.busyUntil = Math.max(actor.busyUntil, actor.heldUntil);
    actor.nextHit = Math.max(actor.nextHit, actor.busyUntil);
  }
  function call() {
    if (calls >= MAX_SUMMONS || aliveMobs().length > 1) return;
    calls++;
    const called = summonedAt(floor, force).map((unit) => {
      foes.push(unit);
      stunned.push(0);
      slowed.push(none());
      return { mob: mobs.push(unit.hp) - 1, hp: unit.hp };
    });
    aimAtBoss();
    on?.({ at: now, type: "boss", skill: "summon", heroes: [], called });
  }
  function mostWounded() {
    let worst = null;
    for (const actor of present()) if (!worst || actor.hp / actor.is.maxLife < worst.hp / worst.is.maxLife) worst = actor;
    return worst;
  }
  function mend(from, to, life2) {
    const amount = Math.min(to.is.maxLife - to.hp, life2);
    if (amount <= 0) return;
    to.hp += amount;
    on?.({ at: now, type: "heal", hero: from.id, target: to.id, amount, life: to.hp / to.is.maxLife });
  }
  function healWounded() {
    const span = now - healedAt;
    healedAt = now;
    for (const actor of present()) {
      if (actor.heldUntil > now) continue;
      const { healing, mending, passive: { regen } } = actor.is;
      if (regen) mend(actor, actor, regen * actor.is.maxLife * span);
      if (healing) {
        const to = mostWounded();
        mend(actor, to, healing * to.is.maxLife * span);
      }
      if (mending) {
        const to = mostWounded();
        mend(actor, to, Math.min(mending, HEAL_CAPS.second * to.is.maxLife) * span);
      }
    }
  }
  const hopeless = () => !actors.some(({ hp, is }) => hp > 0 && is.hit > 0);
  const readyNext = ({ is, ready, casting }) => ready.map((at, slot) => {
    const { def, cast } = is.powers[slot];
    const { walk } = lead().is;
    const head = def.far ? Math.min(cast, walk * FAR_WALK) : 0;
    return casting === slot ? -head : Math.max(-head, at - now - walk);
  });
  const finish = (win) => ({
    win,
    seconds: now + lead().is.walk,
    rest: lead().is.walk,
    damage: dealt,
    vitals: actors.map((actor) => ({ life: actor.hp / actor.is.maxLife, ready: readyNext(actor) }))
  });
  for (const { id: hero, ready } of actors) ready.forEach((at, slot) => on?.({ at: 0, type: "recharge", hero, slot, seconds: Math.max(0, at) }));
  const ahead = lead().is.walk;
  for (const actor of actors) {
    const late = Math.max(0, actor.is.walk - ahead);
    if (!late) continue;
    actor.arriveAt = actor.busyUntil = late;
    actor.nextHit += late;
    if (actor.hp > 0) on?.({ at: 0, type: "late", hero: actor.id, seconds: late });
  }
  closeIn();
  for (const actor of actors) {
    const slot = actor.ready.findIndex((ready, i) => ready < 0 && isWanted(actor, actor.is.powers[i]));
    if (slot >= 0 && actor.hp > 0) startCast(actor, slot, actor.arriveAt + actor.ready[slot]);
  }
  while (true) {
    let at = Math.min(mobAt, shotAt, skillAt, healedAt + HEAL_EVERY);
    let actor = null;
    let burn = null;
    let instant = -1;
    for (const one of actors) {
      if (one.hp <= 0) continue;
      const next = nextAct(one);
      if (next < at) [at, actor, instant] = [next, one, -1];
      for (let slot = 0; slot < one.ready.length; slot++) {
        const power = one.is.powers[slot];
        if (!power.def.instant || !isWanted(one, power)) continue;
        const ready = Math.max(now, one.ready[slot], one.arriveAt, one.heldUntil, one.silencedUntil);
        if (ready <= at) [at, actor, instant] = [ready, one, slot];
      }
    }
    for (const one of burns) if (one.next < at) [at, burn] = [one.next, one];
    now = at;
    if (burn || actor) {
      if (burn) burnOn(burn);
      else if (instant >= 0) touch(actor, instant);
      else act(actor);
      if (target < mobs.length) continue;
      healWounded();
      return finish(true);
    }
    if (now === skillAt) useSkill(kit);
    else if (now === mobAt) mobsAttack();
    else if (now === shotAt) shoot();
    else healWounded();
    if (hopeless()) return finish(false);
  }
}

// shared/defenses.ts
var LEAST_TAKEN = 85;
var MOST_TAKEN = 120;
var LIGHT_ON_DARK = 125;
var BY_ELEMENT = {
  fisico: { fisico: 90, fogo: 105, gelo: 95, raio: 115, terra: 95, luz: 95, trevas: 105 },
  fogo: { fisico: 95, fogo: 0, gelo: 120, raio: 95, terra: 90, luz: 95, trevas: 105 },
  gelo: { fisico: 100, fogo: 120, gelo: 0, raio: 105, terra: 95, luz: 95, trevas: 90 },
  raio: { fisico: 95, fogo: 95, gelo: 90, raio: 0, terra: 120, luz: 95, trevas: 105 },
  terra: { fisico: 95, fogo: 105, gelo: 95, raio: 115, terra: 0, luz: 95, trevas: 90 },
  luz: { fisico: 95, fogo: 90, gelo: 105, raio: 95, terra: 100, luz: 0, trevas: 120 },
  trevas: { fisico: 95, fogo: 105, gelo: 90, raio: 100, terra: 90, luz: LIGHT_ON_DARK, trevas: 0 }
};
var GLACIER = { raio: 5, luz: 5, trevas: -5 };
var ROOTS = { fogo: 5, gelo: 5, terra: -5 };
var BURROW = { fisico: -5, fogo: 5, gelo: 5 };
var CELLAR = { fisico: 5, fogo: 5, terra: -5 };
var CRYPT = { fogo: 5, terra: 5 };
var SEWER = { fisico: 5, fogo: 5, luz: -5 };
var NEST = { raio: 5, terra: 5, trevas: -5 };
var OSSUARY = { fisico: -5, luz: 5, gelo: -5, trevas: -5 };
var MINE = { fisico: -5, gelo: 5 };
var SWAMP = { fisico: 5, fogo: 5, gelo: 5, trevas: -5 };
var CAVE = { fisico: 5, fogo: 5, gelo: -5 };
var CHAPEL = { fisico: -5, terra: 5, gelo: -5 };
var QUARRY = { fisico: -5, fogo: -5, trevas: 5 };
var CAMP = { raio: 5, terra: -5, luz: 5 };
var PASS = { fisico: -5, terra: 5, trevas: 5 };
var CATACOMBS = { fisico: 5, fogo: -5, raio: 5 };
var MAZE = { fisico: -5, gelo: 5, terra: 5, luz: -5 };
var FORGE = { fisico: -5, raio: 5, trevas: -5 };
var ARENA = { fisico: -5, raio: 5, terra: -5, trevas: 5 };
var TOWER = { fisico: -5, fogo: 5, gelo: 5 };
var HOARD = { fisico: -5, raio: 5, trevas: 5 };
var RAVINE = { fisico: -5, raio: -5, trevas: 5 };
var LAIR = { fisico: -5, fogo: -5, gelo: 5, terra: -5 };
var SHRINE = { fisico: -5, fogo: -5, gelo: 5 };
var VAULT = { fisico: -5, fogo: 5, gelo: -5 };
var ABYSS = { fogo: -10, gelo: 5, luz: 5, trevas: -5 };
var PEAK = { raio: -5, gelo: -5, terra: 5 };
var THRONE = { fisico: -5, luz: 5, trevas: -5 };
var CITY = { fisico: -5, fogo: -5, gelo: 5 };
var CRATER = { fisico: -5, terra: -5, luz: -5, trevas: 5 };
var TEMPLE = { fogo: 5, raio: 5, gelo: -5, terra: -5 };
var CATHEDRAL = { fisico: 5, gelo: -5, raio: -5 };
var TITANS = { fisico: -5, trevas: 5, luz: -5, fogo: -5 };
var SEA = { fisico: -10, terra: -10, trevas: -5 };
var GROVE = { fisico: -5, fogo: 5, terra: -5 };
var PALACE = { fisico: -5, fogo: -5, raio: 5 };
var BY_MONSTER = {
  rat: CELLAR,
  bug: BURROW,
  rotworm: ROOTS,
  skeleton: OSSUARY,
  troll: CAVE,
  orc: CAMP,
  centipede: ROOTS,
  giantMole: ROOTS,
  firefly: BURROW,
  lunaMoth: BURROW,
  cockroach: CELLAR,
  thief: CELLAR,
  zombie: CRYPT,
  bat: CRYPT,
  wraith: CRYPT,
  sparkToad: SEWER,
  electricSlime: SEWER,
  electricEel: SEWER,
  fireAnt: NEST,
  emberWasp: NEST,
  salamander: NEST,
  boneHound: OSSUARY,
  boneArcher: OSSUARY,
  blindCrawler: MINE,
  cursedMiner: MINE,
  shadowSpider: MINE,
  cobra: SWAMP,
  crocodile: SWAMP,
  swampWitch: SWAMP,
  caveBear: CAVE,
  spearTroll: CAVE,
  acolyte: CHAPEL,
  wisp: CHAPEL,
  livingStatue: CHAPEL,
  thunderRam: QUARRY,
  thunderHarpy: QUARRY,
  quartzGolem: QUARRY,
  hellhound: CAMP,
  orcShaman: CAMP,
  iceBarbarian: PASS,
  yeti: PASS,
  mammoth: PASS,
  ghoul: CATACOMBS,
  necromancer: CATACOMBS,
  vampire: CATACOMBS,
  wolf: GLACIER,
  lynx: GLACIER,
  iceSpirit: GLACIER,
  minotaur: MAZE,
  cyclops: ARENA,
  dragon: LAIR,
  demon: ABYSS,
  hydra: TEMPLE,
  titan: TITANS,
  carnivorousPlant: MAZE,
  gorgon: MAZE,
  forgeDwarf: FORGE,
  lightElemental: FORGE,
  goldenGolem: FORGE,
  lion: ARENA,
  gladiator: ARENA,
  griffin: TOWER,
  gargoyle: TOWER,
  stormMage: TOWER,
  drownedPirate: HOARD,
  triton: HOARD,
  abyssCrab: HOARD,
  drake: RAVINE,
  magmaScorpion: RAVINE,
  ifrit: RAVINE,
  wyvern: LAIR,
  basilisk: LAIR,
  fallenAngel: SHRINE,
  nightmare: SHRINE,
  corruptPaladin: SHRINE,
  deathKnight: VAULT,
  livingArmor: VAULT,
  royalMummy: VAULT,
  beholder: ABYSS,
  soulDevourer: ABYSS,
  solarEagle: PEAK,
  cloudGiant: PEAK,
  goldenDragon: PEAK,
  lightningGuard: THRONE,
  chimera: THRONE,
  royalSorcerer: THRONE,
  giantScarab: CITY,
  sandGolem: CITY,
  sphinx: CITY,
  phoenix: CRATER,
  ashLord: CRATER,
  magmaDragon: CRATER,
  nagaWarrior: TEMPLE,
  ancientTurtle: TEMPLE,
  crystalKnight: CATHEDRAL,
  stainedGolem: CATHEDRAL,
  glassSeraph: CATHEDRAL,
  bronzeColossus: TITANS,
  behemoth: TITANS,
  stormElemental: SEA,
  kraken: SEA,
  leviathan: SEA,
  wendigo: GROVE,
  darkEnt: GROVE,
  shadowWorm: GROVE,
  sunLion: PALACE,
  sunHerald: PALACE,
  sunGuardian: PALACE
};
var LIST = Object.keys(BY_ELEMENT);
function defensesOf(monster, element) {
  const base = BY_ELEMENT[element], shift = BY_MONSTER[monster] ?? {};
  const part = (attack) => {
    if (base[attack] === 0 || base[attack] === LIGHT_ON_DARK) return base[attack] / 100;
    return Math.min(MOST_TAKEN, Math.max(LEAST_TAKEN, base[attack] + (shift[attack] ?? 0))) / 100;
  };
  return Object.fromEntries(LIST.map((attack) => [attack, part(attack)]));
}

// shared/dungeons.ts
var MONSTERS = {
  brakkar: "Brakkar",
  ignivar: "Ignivar",
  skadryn: "Skadryn",
  voltharion: "Voltharion",
  morgrum: "Morgrum",
  serapheon: "Serapheon",
  nyxara: "Nyxara",
  ashkaryn: "Ashkaryn",
  rat: "Rato",
  bug: "Besouro-Lanterna",
  rotworm: "Verme",
  skeleton: "Esqueleto",
  troll: "Troll",
  orc: "Orc Incendi\xE1rio",
  cyclops: "Ciclope",
  minotaur: "Minotauro",
  dragon: "Drag\xE3o Verde",
  demon: "Dem\xF4nio",
  hydra: "Hidra",
  titan: "Tit\xE3",
  wolf: "Lobo Branco",
  lynx: "Lince das Neves",
  iceSpirit: "Esp\xEDrito de Gelo",
  centipede: "Centopeia",
  giantMole: "Toupeira Gigante",
  firefly: "Vagalume",
  lunaMoth: "Mariposa Lunar",
  cockroach: "Barata Gigante",
  thief: "Ladr\xE3o",
  zombie: "Zumbi",
  bat: "Morcego",
  wraith: "Apari\xE7\xE3o",
  sparkToad: "Sapo-Fa\xEDsca",
  electricSlime: "Gosma El\xE9trica",
  electricEel: "Enguia El\xE9trica",
  fireAnt: "Formiga de Fogo",
  emberWasp: "Vespa de Brasa",
  salamander: "Salamandra",
  boneHound: "C\xE3o de Ossos",
  boneArcher: "Esqueleto Arqueiro",
  blindCrawler: "Rastejador Cego",
  cursedMiner: "Mineiro Amaldi\xE7oado",
  shadowSpider: "Aranha das Sombras",
  cobra: "Cobra",
  crocodile: "Crocodilo",
  swampWitch: "Bruxa do P\xE2ntano",
  caveBear: "Urso das Cavernas",
  spearTroll: "Troll Lanceiro",
  acolyte: "Ac\xF3lito Ca\xEDdo",
  wisp: "Fogo-F\xE1tuo",
  livingStatue: "Est\xE1tua Viva",
  thunderRam: "Carneiro-Trov\xE3o",
  thunderHarpy: "Harpia do Trov\xE3o",
  quartzGolem: "Golem de Quartzo",
  hellhound: "C\xE3o Infernal",
  orcShaman: "Xam\xE3 Orc",
  iceBarbarian: "B\xE1rbaro do Gelo",
  yeti: "Yeti",
  mammoth: "Mamute",
  ghoul: "Carni\xE7al",
  necromancer: "Necromante",
  vampire: "Vampiro",
  carnivorousPlant: "Planta Carn\xEDvora",
  gorgon: "G\xF3rgona",
  forgeDwarf: "An\xE3o da Forja",
  lightElemental: "Elemental de Luz",
  goldenGolem: "Golem Dourado",
  lion: "Le\xE3o",
  gladiator: "Gladiador",
  griffin: "Grifo",
  gargoyle: "G\xE1rgula",
  stormMage: "Mago da Tempestade",
  drownedPirate: "Pirata Afogado",
  triton: "Trit\xE3o",
  abyssCrab: "Caranguejo Abissal",
  drake: "Dragonete",
  magmaScorpion: "Escorpi\xE3o de Magma",
  ifrit: "Ifrit",
  wyvern: "Serpe",
  basilisk: "Basilisco",
  fallenAngel: "Anjo Ca\xEDdo",
  nightmare: "Pesadelo",
  corruptPaladin: "Paladino Corrompido",
  deathKnight: "Cavaleiro Morto",
  livingArmor: "Armadura Viva",
  royalMummy: "M\xFAmia Real",
  beholder: "Observador",
  soulDevourer: "Devorador de Almas",
  solarEagle: "\xC1guia Solar",
  cloudGiant: "Gigante das Nuvens",
  goldenDragon: "Drag\xE3o Dourado",
  lightningGuard: "Guarda Rel\xE2mpago",
  chimera: "Quimera",
  royalSorcerer: "Feiticeiro Real",
  giantScarab: "Escaravelho Gigante",
  sandGolem: "Golem de Areia",
  sphinx: "Esfinge",
  phoenix: "F\xEAnix",
  ashLord: "Senhor das Cinzas",
  magmaDragon: "Drag\xE3o de Magma",
  nagaWarrior: "Naga Guerreira",
  ancientTurtle: "Tartaruga Ancestral",
  crystalKnight: "Cavaleiro de Cristal",
  stainedGolem: "Golem de Vitral",
  glassSeraph: "Serafim de Vidro",
  bronzeColossus: "Colosso de Bronze",
  behemoth: "Beemote",
  stormElemental: "Elemental da Tempestade",
  kraken: "Kraken",
  leviathan: "Leviat\xE3",
  wendigo: "Wendigo",
  darkEnt: "Ent Sombrio",
  shadowWorm: "Verme das Sombras",
  sunLion: "Le\xE3o Solar",
  sunGuardian: "Guardi\xE3o do Sol",
  sunHerald: "Arauto do Sol"
};
var SPECIES = {
  terra: [
    "centipede",
    "giantMole",
    "cobra",
    "crocodile",
    "swampWitch",
    "carnivorousPlant",
    "gorgon",
    "wyvern",
    "basilisk",
    "giantScarab",
    "sandGolem",
    "sphinx"
  ],
  luz: [
    "firefly",
    "lunaMoth",
    "acolyte",
    "wisp",
    "livingStatue",
    "forgeDwarf",
    "lightElemental",
    "goldenGolem",
    "solarEagle",
    "cloudGiant",
    "goldenDragon",
    "crystalKnight",
    "stainedGolem",
    "glassSeraph",
    "sunLion",
    "sunHerald",
    "sunGuardian"
  ],
  fisico: [
    "cockroach",
    "thief",
    "boneHound",
    "boneArcher",
    "caveBear",
    "spearTroll",
    "lion",
    "gladiator",
    "deathKnight",
    "livingArmor",
    "royalMummy",
    "bronzeColossus",
    "behemoth"
  ],
  trevas: [
    "zombie",
    "bat",
    "wraith",
    "blindCrawler",
    "cursedMiner",
    "shadowSpider",
    "ghoul",
    "necromancer",
    "vampire",
    "fallenAngel",
    "nightmare",
    "corruptPaladin",
    "beholder",
    "soulDevourer",
    "wendigo",
    "darkEnt",
    "shadowWorm"
  ],
  raio: [
    "sparkToad",
    "electricSlime",
    "electricEel",
    "thunderRam",
    "thunderHarpy",
    "quartzGolem",
    "griffin",
    "gargoyle",
    "stormMage",
    "lightningGuard",
    "chimera",
    "royalSorcerer",
    "stormElemental",
    "kraken",
    "leviathan"
  ],
  fogo: [
    "fireAnt",
    "emberWasp",
    "salamander",
    "hellhound",
    "orcShaman",
    "drake",
    "magmaScorpion",
    "ifrit",
    "phoenix",
    "ashLord",
    "magmaDragon"
  ],
  gelo: [
    "iceBarbarian",
    "yeti",
    "mammoth",
    "wolf",
    "lynx",
    "iceSpirit",
    "drownedPirate",
    "triton",
    "abyssCrab",
    "nagaWarrior",
    "ancientTurtle"
  ]
};
var NATIVES = Object.fromEntries(Object.entries(SPECIES).flatMap(([element, list]) => list.map((monster) => [monster, element])));
var AREA = { small: 0.2, medium: 0.35, large: 0.5 };
var SMALL = [
  "rat",
  "bug",
  "rotworm",
  "troll",
  "wolf",
  "lynx",
  "giantMole",
  "centipede",
  "cockroach",
  "firefly",
  "lunaMoth",
  "bat",
  "sparkToad",
  "electricSlime",
  "electricEel",
  "fireAnt",
  "emberWasp",
  "salamander",
  "boneHound",
  "blindCrawler",
  "shadowSpider",
  "cobra",
  "crocodile",
  "caveBear",
  "thunderHarpy",
  "hellhound"
];
var LIGHT_REACH = ["thief", "spearTroll", "swampWitch", "yeti"];
var LARGE = [
  "brakkar",
  "ignivar",
  "skadryn",
  "voltharion",
  "morgrum",
  "serapheon",
  "nyxara",
  "ashkaryn",
  "dragon",
  "demon",
  "hydra",
  "titan",
  "drake",
  "wyvern",
  "abyssCrab",
  "fallenAngel",
  "nightmare",
  "deathKnight",
  "livingArmor",
  "royalMummy",
  "beholder",
  "soulDevourer",
  "solarEagle",
  "cloudGiant",
  "goldenDragon",
  "lightningGuard",
  "chimera",
  "royalSorcerer",
  "giantScarab",
  "sandGolem",
  "sphinx",
  "phoenix",
  "ashLord",
  "magmaDragon",
  "nagaWarrior",
  "ancientTurtle",
  "crystalKnight",
  "stainedGolem",
  "glassSeraph",
  "bronzeColossus",
  "behemoth",
  "stormElemental",
  "kraken",
  "leviathan",
  "wendigo",
  "darkEnt",
  "shadowWorm",
  "sunLion",
  "sunHerald",
  "sunGuardian"
];
var areaOf = (monster, element) => LARGE.includes(monster) ? AREA.large : LIGHT_REACH.includes(monster) ? AREA.small : !SMALL.includes(monster) ? AREA.medium : element === "fisico" ? 0 : AREA.small;
var HUNT_TYPES = {
  gold: { name: "Ouro", about: "Muito ouro, pouca XP e nenhuma pe\xE7a rara.", xp: 0.4, gold: 3, maxTier: 1, heavyAir: false, materialBoost: 1, pieceBoost: 1 },
  xp: { name: "XP", about: "Muita XP e pouco ouro. O ar \xE9 pesado: sem elixir, o time causa 20% menos dano.", xp: 1.8, gold: 0.2, maxTier: 6, heavyAir: true, materialBoost: 1, pieceBoost: 1 },
  items: { name: "Itens", about: "XP normal, pouco ouro e muito mais pe\xE7as e materiais.", xp: 1, gold: 0.5, maxTier: 6, heavyAir: false, materialBoost: 1.5, pieceBoost: 2 }
};
var GOLDEN_RATE = 1 / 2e3;
var FLOORS = 10;
var CURVES = [
  { start: 1, step: 1.7 },
  { start: 13, step: 2.2 },
  { start: 32, step: 2.2 },
  { start: 48, step: 1.5 },
  { start: 59, step: 1.3 },
  { start: 67, step: 1.3 },
  { start: 74, step: 1.6 },
  { start: 77, step: 2.6 },
  { start: 90, step: 3.2 }
];
var BOSS_ESSENCE = [20, 30, 45, 60, 80, 100, 120, 140, 160];
var HUNTS = [
  { id: "rotworms", name: "Ra\xEDzes", type: "gold", level: 1, defense: 0.1, materials: ["slime"], wings: [["rotworm", "terra"], ["centipede", "terra"], ["giantMole", "terra"]], pack: { small: "centipede", brute: "giantMole", ranged: "rotworm" } },
  { id: "bugs", name: "Toca", type: "xp", level: 1, defense: 0.1, materials: ["wood0", "gem0"], wings: [["firefly", "luz"], ["lunaMoth", "luz"], ["bug", "luz"]], pack: { small: "firefly", brute: "bug", ranged: "lunaMoth" } },
  { id: "rats", name: "Por\xE3o", type: "items", level: 1, defense: 0.1, materials: ["leather0", "cloth0"], wings: [["rat", "fisico"], ["cockroach", "fisico"], ["thief", "fisico"]], pack: { small: "rat", brute: "cockroach", ranged: "thief" } },
  { id: "crypt", name: "Cripta Rasa", type: "items", level: 1, defense: 0.1, materials: ["metal0", "bone0"], wings: [["zombie", "trevas"], ["bat", "trevas"], ["wraith", "trevas"]], pack: { small: "bat", brute: "zombie", ranged: "wraith" } },
  { id: "sewer", name: "Esgoto", type: "gold", level: 8, defense: 0.15, materials: ["slime"], wings: [["sparkToad", "raio"], ["electricSlime", "raio"], ["electricEel", "raio"]], pack: { small: "sparkToad", brute: "electricSlime", ranged: "electricEel" } },
  { id: "emberNest", name: "Ninho de Brasas", type: "xp", level: 8, defense: 0.15, materials: ["wood1", "leather1"], wings: [["fireAnt", "fogo"], ["emberWasp", "fogo"], ["salamander", "fogo"]], pack: { small: "fireAnt", brute: "salamander", ranged: "emberWasp" } },
  { id: "glacier", name: "Geleira Menor", type: "items", level: 8, defense: 0.15, materials: ["cloth1", "gem1"], wings: [["wolf", "gelo"], ["lynx", "gelo"], ["iceSpirit", "gelo"]], pack: { small: "wolf", brute: "lynx", ranged: "iceSpirit" } },
  { id: "ossuary", name: "Oss\xE1rio", type: "items", level: 8, defense: 0.15, materials: ["metal1", "bone1"], wings: [["skeleton", "fisico"], ["boneHound", "fisico"], ["boneArcher", "fisico"]], pack: { small: "boneHound", brute: "skeleton", ranged: "boneArcher" } },
  { id: "mine", name: "Mina Abandonada", type: "gold", level: 20, defense: 0.2, materials: ["slime"], wings: [["blindCrawler", "trevas"], ["cursedMiner", "trevas"], ["shadowSpider", "trevas"]], pack: { small: "blindCrawler", brute: "cursedMiner", ranged: "shadowSpider" } },
  { id: "swamp", name: "P\xE2ntano", type: "xp", level: 20, defense: 0.2, materials: ["wood2", "leather2"], wings: [["cobra", "terra"], ["crocodile", "terra"], ["swampWitch", "terra"]], pack: { small: "cobra", brute: "crocodile", ranged: "swampWitch" } },
  { id: "trolls", name: "Caverna", type: "items", level: 20, defense: 0.2, materials: ["metal2", "bone2"], wings: [["troll", "fisico"], ["caveBear", "fisico"], ["spearTroll", "fisico"]], pack: { small: "troll", brute: "caveBear", ranged: "spearTroll" } },
  { id: "chapel", name: "Capela Ca\xEDda", type: "items", level: 20, defense: 0.2, materials: ["cloth2", "gem2"], wings: [["acolyte", "luz"], ["wisp", "luz"], ["livingStatue", "luz"]], pack: { small: "acolyte", brute: "livingStatue", ranged: "wisp" } },
  { id: "quarry", name: "Pedreira", type: "gold", level: 35, defense: 0.25, materials: ["slime"], wings: [["thunderRam", "raio"], ["thunderHarpy", "raio"], ["quartzGolem", "raio"]], pack: { small: "thunderRam", brute: "quartzGolem", ranged: "thunderHarpy" } },
  { id: "orcs", name: "Acampamento", type: "xp", level: 35, defense: 0.25, materials: ["metal3", "leather3"], wings: [["orc", "fogo"], ["hellhound", "fogo"], ["orcShaman", "fogo"]], pack: { small: "hellhound", brute: "orc", ranged: "orcShaman" } },
  { id: "frozenPass", name: "Passo Gelado", type: "items", level: 35, defense: 0.25, materials: ["wood3", "gem3"], wings: [["iceBarbarian", "gelo"], ["yeti", "gelo"], ["mammoth", "gelo"]], pack: { small: "iceBarbarian", brute: "mammoth", ranged: "yeti" } },
  { id: "catacombs", name: "Catacumbas", type: "items", level: 35, defense: 0.25, materials: ["cloth3", "bone3"], wings: [["ghoul", "trevas"], ["necromancer", "trevas"], ["vampire", "trevas"]], pack: { small: "ghoul", brute: "vampire", ranged: "necromancer" } },
  { id: "minotaurs", name: "Labirinto", type: "gold", level: 50, defense: 0.3, materials: ["horn"], wings: [["carnivorousPlant", "terra"], ["gorgon", "terra"], ["minotaur", "terra"]], pack: { small: "carnivorousPlant", brute: "minotaur", ranged: "gorgon" } },
  { id: "lostForge", name: "Forja Perdida", type: "xp", level: 50, defense: 0.3, materials: ["metal4", "gem4"], wings: [["forgeDwarf", "luz"], ["lightElemental", "luz"], ["goldenGolem", "luz"]], pack: { small: "forgeDwarf", brute: "goldenGolem", ranged: "lightElemental" } },
  { id: "arena", name: "Arena", type: "items", level: 50, defense: 0.3, materials: ["leather4", "bone4"], wings: [["lion", "fisico"], ["gladiator", "fisico"], ["cyclops", "fisico"]], pack: { small: "lion", brute: "cyclops", ranged: "gladiator" } },
  { id: "stormTower", name: "Torre da Tempestade", type: "items", level: 50, defense: 0.3, materials: ["wood4", "cloth4", "scale"], wings: [["griffin", "raio"], ["gargoyle", "raio"], ["stormMage", "raio"]], pack: { small: "gargoyle", brute: "griffin", ranged: "stormMage" } },
  { id: "sunkenHoard", name: "Tesouro Afundado", type: "gold", level: 65, defense: 0.35, materials: ["horn"], wings: [["drownedPirate", "gelo"], ["triton", "gelo"], ["abyssCrab", "gelo"]], pack: { small: "drownedPirate", brute: "abyssCrab", ranged: "triton" } },
  { id: "ravine", name: "Ravina Ardente", type: "xp", level: 65, defense: 0.35, materials: ["wood5", "metal5"], wings: [["drake", "fogo"], ["magmaScorpion", "fogo"], ["ifrit", "fogo"]], pack: { small: "magmaScorpion", brute: "drake", ranged: "ifrit" } },
  { id: "dragons", name: "Covil", type: "items", level: 65, defense: 0.35, materials: ["leather5", "bone5", "scale"], wings: [["dragon", "terra"], ["wyvern", "terra"], ["basilisk", "terra"]], pack: { small: "wyvern", brute: "dragon", ranged: "basilisk" } },
  { id: "shrine", name: "Santu\xE1rio Profanado", type: "items", level: 65, defense: 0.35, materials: ["cloth5", "gem5"], wings: [["fallenAngel", "trevas"], ["nightmare", "trevas"], ["corruptPaladin", "trevas"]], pack: { small: "nightmare", brute: "corruptPaladin", ranged: "fallenAngel" } },
  { id: "deadKingVault", name: "Cofre do Rei Morto", type: "gold", level: 80, defense: 0.4, materials: ["horn"], wings: [["deathKnight", "fisico"], ["livingArmor", "fisico"], ["royalMummy", "fisico"]], pack: { small: "livingArmor", brute: "deathKnight", ranged: "royalMummy" } },
  { id: "abyss", name: "Abismo", type: "xp", level: 80, defense: 0.4, materials: ["leather6", "bone6"], wings: [["beholder", "trevas"], ["soulDevourer", "trevas"], ["demon", "trevas"]], pack: { small: "beholder", brute: "demon", ranged: "soulDevourer" } },
  { id: "eternalPeak", name: "Pico Eterno", type: "items", level: 80, defense: 0.4, materials: ["wood6", "gem6", "scale"], wings: [["solarEagle", "luz"], ["cloudGiant", "luz"], ["goldenDragon", "luz"]], pack: { small: "solarEagle", brute: "goldenDragon", ranged: "cloudGiant" } },
  { id: "brokenThrone", name: "Trono Partido", type: "items", level: 80, defense: 0.4, materials: ["metal6", "cloth6"], wings: [["lightningGuard", "raio"], ["chimera", "raio"], ["royalSorcerer", "raio"]], pack: { small: "lightningGuard", brute: "chimera", ranged: "royalSorcerer" } },
  { id: "buriedCity", name: "Cidade Soterrada", type: "gold", level: 120, defense: 0.45, materials: ["horn"], wings: [["giantScarab", "terra"], ["sandGolem", "terra"], ["sphinx", "terra"]], pack: { small: "giantScarab", brute: "sandGolem", ranged: "sphinx" } },
  { id: "livingCrater", name: "Cratera Viva", type: "xp", level: 120, defense: 0.45, materials: ["wood7", "metal7"], wings: [["phoenix", "fogo"], ["ashLord", "fogo"], ["magmaDragon", "fogo"]], pack: { small: "phoenix", brute: "magmaDragon", ranged: "ashLord" } },
  { id: "hydraTemple", name: "Templo da Hidra", type: "items", level: 120, defense: 0.45, materials: ["leather7", "bone7", "scale"], wings: [["nagaWarrior", "gelo"], ["ancientTurtle", "gelo"], ["hydra", "gelo"]], pack: { small: "nagaWarrior", brute: "ancientTurtle", ranged: "hydra" } },
  { id: "glassCathedral", name: "Catedral de Vidro", type: "items", level: 120, defense: 0.45, materials: ["cloth7", "gem7"], wings: [["crystalKnight", "luz"], ["stainedGolem", "luz"], ["glassSeraph", "luz"]], pack: { small: "crystalKnight", brute: "stainedGolem", ranged: "glassSeraph" } },
  { id: "titanVault", name: "Cofre dos Tit\xE3s", type: "gold", level: 200, defense: 0.5, materials: ["horn"], wings: [["bronzeColossus", "fisico"], ["behemoth", "fisico"], ["titan", "fisico"]], pack: { small: "behemoth", brute: "titan", ranged: "bronzeColossus" } },
  { id: "stormSea", name: "Mar de Tempestades", type: "xp", level: 200, defense: 0.5, materials: ["leather8", "bone8"], wings: [["stormElemental", "raio"], ["kraken", "raio"], ["leviathan", "raio"]], pack: { small: "stormElemental", brute: "leviathan", ranged: "kraken" } },
  { id: "frozenRoot", name: "Raiz Sombria", type: "items", level: 200, defense: 0.5, materials: ["wood8", "gem8", "scale"], wings: [["wendigo", "trevas"], ["darkEnt", "trevas"], ["shadowWorm", "trevas"]], pack: { small: "wendigo", brute: "darkEnt", ranged: "shadowWorm" } },
  { id: "sunPalace", name: "Pal\xE1cio do Sol", type: "items", level: 200, defense: 0.5, materials: ["metal8", "cloth8"], wings: [["sunLion", "luz"], ["sunHerald", "luz"], ["sunGuardian", "luz"]], pack: { small: "sunLion", brute: "sunGuardian", ranged: "sunHerald" } }
];
var HUNT_LEVELS = [...new Set(HUNTS.map(({ level }) => level))];
var huntById = (id) => HUNTS.find((h) => h.id === id);
var rankFor = (level) => HUNT_LEVELS.filter((from) => from <= level).length - 1;
var countsForBosses = (hunt, level) => rankIn(hunt) >= rankFor(level) - 1;
var WING_STARTS = [1, 4, 7];
var wingAt = (floor) => WING_STARTS.findLastIndex((first) => floor >= first);
var kitOf = (hunt, element) => ({ skills: ELEMENT_SKILLS[element], might: rankIn(hunt) / (HUNT_LEVELS.length - 1), hp: 1, atk: 1 });
function wingFoe(hunt, wing) {
  const [monster, element] = hunt.wings[wing];
  return { monster, element, name: MONSTERS[monster], attack: element, takes: defensesOf(monster, element), defense: hunt.defense, area: areaOf(monster, element), pattern: HUNTS.indexOf(hunt), curve: curveOf(hunt), pack: hunt.pack, boss: kitOf(hunt, element) };
}
var stagesOn = (hunt, floor) => floorWaves(hunt, floor).length;
var floorWaves = (hunt, floor) => wavesOf(floor, HUNTS.indexOf(hunt), foeOf(hunt, floor).area > 0, calmAt(curveOf(hunt), floor));
var lineupOf = (hunt, floor, stage) => waveAt(floor, stage, HUNTS.indexOf(hunt), foeOf(hunt, floor).area > 0, calmAt(curveOf(hunt), floor));
var rankIn = (hunt) => HUNT_LEVELS.indexOf(hunt.level);
var foeOf = (hunt, floor) => wingFoe(hunt, wingAt(floor));
var curveOf = (hunt) => CURVES[rankIn(hunt)];
var powerOn = (hunt, floor) => strengthAt(curveOf(hunt), floor);
var bossEssence = (hunt) => BOSS_ESSENCE[rankIn(hunt)];

// shared/bosses.ts
var FIRST_WANDS = 3;
var DIFFICULTIES = {
  easy: { name: "F\xE1cil", cost: 2e3, wand: 0, maxItem: 40, star: 3 },
  hard: { name: "Dif\xEDcil", cost: 5e3, wand: 1, maxItem: 100, star: 4 },
  inferno: { name: "Inferno", cost: 1e4, wand: 2, maxItem: 250, star: 5 }
};
var DIFFICULTY_IDS = Object.keys(DIFFICULTIES);
var GUARD2 = 0.3;
var LORD_GUARD = 0.9;
var takesOf = (...parts) => Object.fromEntries(Object.keys(ELEMENTS).map((element, i) => [element, parts[i] / 100]));
var elemental = (element, arena, takes) => ({ element, takes, defense: GUARD2, arena });
var LORD = "ashkaryn";
var BOSSES = {
  brakkar: { ...elemental("fisico", "arena", takesOf(0, 100, 100, 130, 85, 100, 105)), shift: { easy: -2, hard: -1, inferno: -2 } },
  ignivar: elemental("fogo", "livingCrater", takesOf(100, 0, 130, 100, 85, 95, 100)),
  skadryn: { ...elemental("gelo", "frozenPass", takesOf(105, 130, 0, 85, 100, 100, 95)), shift: { inferno: -1 } },
  voltharion: elemental("raio", "stormTower", takesOf(100, 105, 95, 0, 130, 100, 100)),
  morgrum: elemental("terra", "buriedCity", takesOf(105, 130, 100, 85, 0, 100, 95)),
  serapheon: elemental("luz", "glassCathedral", takesOf(100, 95, 105, 100, 100, 0, 130)),
  nyxara: elemental("trevas", "abyss", takesOf(95, 100, 85, 100, 100, 130, 0)),
  ashkaryn: { element: "fogo", takes: takesOf(130, 5, 5, 5, 5, 5, 5), defense: LORD_GUARD, arena: "livingCrater" }
};
var BOSS_IDS = Object.keys(BOSSES);
var ELEMENT_BOSSES = BOSS_IDS.filter((id) => id !== LORD);
var POWER = {
  element: { easy: 38, hard: 68, inferno: 83 },
  lord: { easy: 63, hard: 89, inferno: 115 }
};
var PRIZES = {
  element: { easy: { essence: 100, hearts: 0 }, hard: { essence: 300, hearts: 1 }, inferno: { essence: 800, hearts: 2 } },
  lord: { easy: { essence: 600, hearts: 1 }, hard: { essence: 1800, hearts: 3 }, inferno: { essence: 5e3, hearts: 5 } }
};
var ODDS = {
  element: { easy: [0, 0, 27, 70, 2.8, 0.2], hard: [0, 0, 0, 59, 40, 1], inferno: [0, 0, 0, 0, 75, 25] },
  lord: { easy: [0, 0, 0, 80, 17, 3], hard: [0, 0, 0, 0, 80, 20], inferno: [0, 0, 0, 0, 0, 90, 10] }
};
var rankOfBoss = (id) => id === LORD ? "lord" : "element";
var prizeOf = (id, difficulty) => PRIZES[rankOfBoss(id)][difficulty];
var oddsOf = (id, difficulty) => ODDS[rankOfBoss(id)][difficulty];
var paysInFull = (firstWins, boss, difficulty) => boss === LORD || !firstWins[difficulty]?.includes(boss);
var pieceRank = (level, difficulty) => Math.min(rankFor(level), ITEM_LEVELS.findIndex((one) => one === DIFFICULTIES[difficulty].maxItem));
var isDifficulty = (value) => DIFFICULTY_IDS.includes(value);
var isBoss = (value) => BOSS_IDS.includes(value);
var BODY = {
  element: { hp: 1.5, atk: 0.8 },
  lord: { hp: 5, atk: 0.19 }
};
var MIGHT = { easy: 0, hard: 0.5, inferno: 1 };
var EXTRA = { fisico: "summon", fogo: "stun", gelo: "push", raio: "stun", terra: "push", luz: "summon", trevas: "stun" };
var LORD_SKILLS = ["summon", "push", "stun", "silence"];
function kitOf2(id, difficulty) {
  const { element } = BOSSES[id];
  return { skills: id === LORD ? LORD_SKILLS : [...ELEMENT_SKILLS[element], EXTRA[element]], might: MIGHT[difficulty], ...BODY[rankOfBoss(id)] };
}
function bossFoe(id, difficulty) {
  const { element, takes, defense, arena } = BOSSES[id];
  return {
    monster: id,
    element,
    name: MONSTERS[id],
    attack: element,
    takes,
    defense,
    area: areaOf(id, element),
    pattern: HUNTS.indexOf(huntById(arena)),
    curve: { start: POWER[rankOfBoss(id)][difficulty] + (BOSSES[id].shift?.[difficulty] ?? 0), step: 0 },
    pack: { small: huntById(arena).pack.small, brute: id, ranged: id },
    boss: kitOf2(id, difficulty)
  };
}
var foeNow = ({ id, floor, summon }) => summon ? bossFoe(summon.boss, summon.difficulty) : foeOf(huntById(id), floor);

// shared/potions.ts
var POTION_USES = ["attack", "guard", "xp"];
var POTION_SECONDS = 2 * 3600;
var XP_POTION_WAIT_MS = 24 * 36e5;
var POTION_SIZES = [
  { name: "Menor", attack: 0.05, guard: 0.04, level: 10, gold: 200, extracts: 1, base: "slime", seconds: 60, points: 10 },
  { name: "M\xE9dia", attack: 0.08, guard: 0.06, level: 30, gold: 800, extracts: 2, base: "slime", seconds: 120, points: 30 },
  { name: "Forte", attack: 0.12, guard: 0.08, level: 45, gold: 1700, extracts: 3, base: "horn", seconds: 240, points: 70 }
];
var XP_POTION = { bonus: 0.5, level: 50, gold: 13e3, seconds: 600, points: 300 };
var USE_NAMES = { attack: "Po\xE7\xE3o de", guard: "Po\xE7\xE3o contra" };
var elementPotion = (use, element, size) => {
  const { name, level, gold, extracts, base, seconds, points, ...parts } = POTION_SIZES[size];
  return {
    id: `${use}_${element}_${size}`,
    use,
    element,
    size,
    level,
    gold,
    seconds,
    points,
    part: parts[use],
    name: `${USE_NAMES[use]} ${ELEMENTS[element].name} ${name}`,
    materials: { [`extract_${element}`]: extracts, [base]: 1 }
  };
};
var ALL2 = [
  ...["attack", "guard"].flatMap((use) => POTION_SIZES.flatMap((_, size) => Object.keys(ELEMENTS).map((element) => elementPotion(use, element, size)))),
  // O ingrediente dela só vem dos chefes da aba Chefes.
  { id: "xp", use: "xp", name: "Po\xE7\xE3o de XP", element: null, size: null, part: XP_POTION.bonus, level: XP_POTION.level, gold: XP_POTION.gold, materials: { heart: 1 }, seconds: XP_POTION.seconds, points: XP_POTION.points }
];
var POTIONS = Object.fromEntries(ALL2.map((potion) => [potion.id, potion]));
var POTION_IDS = ALL2.map(({ id }) => id);
var isPotion = (id) => typeof id === "string" && Object.hasOwn(POTIONS, id);
var elementsOf = (cls) => CLASSES[cls].skills.flatMap((id) => SKILLS[id].element ?? []);
var suits = (id, cls) => POTIONS[id].use !== "attack" || elementsOf(cls).includes(POTIONS[id].element);
var strongest = (stock, use, element) => [2, 1, 0].map((size) => `${use}_${element}_${size}`).find((id) => (stock[id] ?? 0) > 0) ?? null;
var xpBoost = (buffs, building = 0) => 1 + building + (buffs.xp ? POTIONS[buffs.xp.id].part : 0);

// shared/state.ts
var STATE_VERSION = 26;
var BOSSES_TO_CLIMB = 1;
var BOSSES_AFTER_RETREAT = 3;
var FALLS_TO_RETREAT = 3;
var LOOKS = ["king", "queen"];
var RuleError = class extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
};
var emptyItems = () => PIECES.map(() => TIERS.map(() => 0));
function nextRandom(state) {
  const { value, seed } = step(state.seed);
  state.seed = seed;
  return value;
}
var noWands = () => Object.fromEntries(WAND_IDS.map((id) => [id, [0, 0, 0]]));
function newHero(cls, level, skill) {
  const gear = Object.fromEntries(slotsOf(cls).map((slot) => [slot, { kind: kindOf(slot, 0), tier: 0 }]));
  const skills = Object.fromEntries(CLASSES[cls].skills.map((id) => [id, { level: skill, points: 0 }]));
  return { cls, level, xp: 0, skills, focus: null, wand: null, charges: {}, gear, abilities: [...startingAbilities(cls)], buffs: {}, autoPotions: false };
}
function assertClass(cls) {
  if (!CLASS_IDS.includes(cls)) throw new RuleError("class", "Classe desconhecida.");
}
var newHunt = (id, floor, locked = false) => ({
  id,
  floor,
  home: floor,
  locked,
  wave: 0,
  vitals: [],
  wins: 0,
  need: BOSSES_TO_CLIMB,
  falls: 0,
  shielded: false,
  challenge: false
});
var noMaterials = () => Object.fromEntries(MATERIAL_IDS.map((id) => [id, 0]));
var newWork = (now) => ({
  queue: [],
  elapsed: 0,
  skills: { forge: { level: 1, points: 0 }, alchemy: { level: 1, points: 0 } },
  clock: now
});
var NAME = /^[\p{L}\d]+( [\p{L}\d]+)*$/u;
var NAME_LENGTH = { min: 2, max: 16 };
function newRuler(look, name) {
  if (!LOOKS.includes(look)) throw new RuleError("look", "Escolha rei ou rainha.");
  const clean = typeof name === "string" ? name.trim() : "";
  if (clean.length < NAME_LENGTH.min || clean.length > NAME_LENGTH.max || !NAME.test(clean)) {
    throw new RuleError("name", `O nome precisa ter de ${NAME_LENGTH.min} a ${NAME_LENGTH.max} letras ou n\xFAmeros.`);
  }
  return { look, name: clean };
}
function crown(state, look, name) {
  if (state.ruler) throw new RuleError("ruler", "Seu reino j\xE1 tem quem o governe.");
  state.ruler = newRuler(look, name);
}
var FIRST_TEAM = ["warrior", "priest", "mage"];
var brewSeedOf = (seed) => step(seed ^ 1540483477).seed;
function newGame(cls, now, seed, ruler = null) {
  assertClass(cls);
  return {
    version: STATE_VERSION,
    seed,
    brewSeed: brewSeedOf(seed),
    ruler,
    heroes: [newHero(cls, 1, STARTING_SKILL)],
    team: [cls],
    activity: "dungeon",
    hunt: newHunt("rats", 1),
    record: 1,
    cleared: {},
    keys: {},
    slain: {},
    souls: {},
    beaten: {},
    lordCalls: {},
    firstWins: {},
    kills: 0,
    gold: 0,
    essence: 0,
    bag: emptyItems(),
    refined: [],
    bossChests: [],
    materials: noMaterials(),
    elixirs: {},
    autoElixir: true,
    potions: {},
    wands: noWands(),
    work: newWork(now),
    buildings: newBuildings(),
    pity: ITEM_LEVELS.map(() => TIERS.map(() => 0)),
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
var bestLevel = (state) => Math.max(...state.heroes.map((h) => h.level));
var payOf = (state) => teamPay(state.team.length);
function addHero(state, cls) {
  assertClass(cls);
  if (state.heroes.some((h) => h.cls === cls)) throw new RuleError("hero", "Esse her\xF3i j\xE1 est\xE1 com voc\xEA.");
  const lowest = Math.min(...state.heroes.flatMap((h) => CLASSES[h.cls].skills.filter((id) => !GUARD_SKILLS.includes(id)).map((id) => h.skills[id].level)));
  state.heroes.push(newHero(cls, 1, lowest));
}
function newKingdom(now, seed, ruler = null) {
  const state = newGame(FIRST_TEAM[0], now, seed, ruler);
  for (const cls of CLASS_IDS) if (cls !== FIRST_TEAM[0]) addHero(state, cls);
  state.team = [...FIRST_TEAM];
  state.activity = "idle";
  return state;
}
var trainedSkills = ({ cls, focus }) => focus ? [focus] : CLASSES[cls].skills;
var POINTS_PER_SKILL = 17.5;
function trainingRate(hero, skill) {
  const trained = trainedSkills(hero);
  return trained.includes(skill) ? POINTS_PER_SKILL * CLASSES[hero.cls].skills.length / trained.length : 0;
}
function setFocus(state, cls, skill) {
  const hero = heroOf(state, cls);
  if (skill !== null && !CLASSES[hero.cls].skills.includes(skill)) throw new RuleError("skill", `${CLASSES[hero.cls].name} n\xE3o treina essa maestria.`);
  hero.focus = skill;
}
var isInDungeon = ({ team, activity }, cls) => activity === "dungeon" && team.includes(cls);
function setAbility(state, cls, slot, ability) {
  const hero = heroOf(state, cls);
  if (!Number.isInteger(slot) || slot < 0 || slot >= ABILITY_SLOTS) throw new RuleError("slot", `Cada her\xF3i leva ${ABILITY_SLOTS} habilidades.`);
  if (!choicesOf(cls).includes(ability)) throw new RuleError("ability", `${CLASSES[hero.cls].name} n\xE3o tem essa habilidade.`);
  if (isInDungeon(state, cls)) throw new RuleError("activity", "Saia da masmorra para trocar as habilidades.");
  const other = hero.abilities.indexOf(ability);
  if (other === slot) return;
  if (other >= 0) hero.abilities[other] = hero.abilities[slot];
  hero.abilities[slot] = ability;
}
function elixirFor(elixirs, power) {
  const grades = Object.keys(elixirs).map(Number).filter((grade) => grade * 10 >= power && elixirs[grade] > 0);
  return grades.length ? Math.min(...grades) : null;
}
function drinkElixir(state) {
  const { hunt, elixirs } = state;
  if (!state.autoElixir || hunt.shielded || state.activity !== "dungeon" || !HUNT_TYPES[huntById(hunt.id).type].heavyAir) return;
  const grade = elixirFor(elixirs, powerOn(huntById(hunt.id), hunt.floor));
  if (grade === null) return;
  if (--elixirs[grade] === 0) delete elixirs[grade];
  hunt.shielded = true;
}
function takePotion(state, hero, id) {
  if (--state.potions[id] === 0) delete state.potions[id];
  const { use } = POTIONS[id];
  hero.buffs[use] = { id, left: POTION_SECONDS };
  if (use === "xp") hero.xpPotionAt = state.clock;
}
var xpPotionReady = (hero, now) => hero.xpPotionAt === void 0 || now - hero.xpPotionAt >= XP_POTION_WAIT_MS;
function drinkPotion(state, cls, id) {
  const hero = heroOf(state, cls);
  if (!isPotion(id)) throw new RuleError("potion", "Po\xE7\xE3o desconhecida.");
  if (!state.potions[id]) throw new RuleError("potion", "Voc\xEA n\xE3o tem essa po\xE7\xE3o.");
  const { use, element, name } = POTIONS[id];
  if (!suits(id, cls)) throw new RuleError("potion", `${CLASSES[cls].name} n\xE3o usa golpes de ${ELEMENTS[element].name}.`);
  if (hero.buffs[use]?.id === id) throw new RuleError("potion", `${CLASSES[cls].name} j\xE1 est\xE1 com a ${name}.`);
  if (use === "xp" && !xpPotionReady(hero, state.clock)) throw new RuleError("potion", "Cada her\xF3i bebe uma Po\xE7\xE3o de XP por dia.");
  takePotion(state, hero, id);
}
function refillPotions(state) {
  if (state.activity !== "dungeon") return;
  const thirsty = state.team.map((cls) => heroOf(state, cls)).filter(({ autoPotions }) => autoPotions);
  if (!thirsty.length || !Object.keys(state.potions).length) return;
  const foe = foeNow(state.hunt);
  for (const hero of thirsty) {
    const wanted = {
      attack: () => strongest(state.potions, "attack", SKILLS[bestSkill(toFighter(hero), foe)].element),
      guard: () => strongest(state.potions, "guard", foe.element),
      xp: () => state.potions.xp && xpPotionReady(hero, state.clock) ? "xp" : null
    };
    for (const use of POTION_USES) {
      const id = hero.buffs[use] ? null : wanted[use]();
      if (id) takePotion(state, hero, id);
    }
  }
}
function wearPotions(state, seconds) {
  for (const cls of state.team) {
    const { buffs } = heroOf(state, cls);
    for (const use of POTION_USES) {
      const buff = buffs[use];
      if (buff && (buff.left -= seconds) <= 0) delete buffs[use];
    }
  }
}
function setAutoPotions(state, cls, on) {
  heroOf(state, cls).autoPotions = on === true;
  refillPotions(state);
}
function setAutoElixir(state, on) {
  state.autoElixir = on === true;
  drinkElixir(state);
}
function drinkAll(state) {
  drinkElixir(state);
  refillPotions(state);
}
function restartFloor(state, now) {
  state.clock = now;
  delete state.tally;
  state.hunt = state.hunt.summon?.back ?? state.hunt;
  state.hunt = { ...state.hunt, wave: 0, vitals: [], wins: 0, need: BOSSES_TO_CLIMB, falls: 0, challenge: false };
  drinkAll(state);
}
function nextHunt(hunt, win, vitals) {
  if (hunt.summon) return { ...hunt.summon.back, wave: 0, vitals: [] };
  if (hunt.challenge) return { ...hunt, challenge: false, wave: 0, vitals: [], shielded: false, wins: 0, falls: 0 };
  if (win && hunt.wave < stagesOn(huntById(hunt.id), hunt.floor)) return { ...hunt, wave: hunt.wave + 1, vitals };
  return { ...hunt, wave: 0, vitals: [], shielded: false, ...win ? afterBoss(hunt) : afterFall(hunt) };
}
function afterBoss({ floor, home, locked, wins, need }) {
  if (locked && floor >= home) return { wins: 0, falls: 0 };
  if (wins + 1 < need) return { wins: wins + 1, falls: 0 };
  return { floor: Math.min(FLOORS, floor + 1), wins: 0, need: BOSSES_TO_CLIMB, falls: 0 };
}
function afterFall({ floor, falls }) {
  if (floor === 1) return { falls: 0 };
  if (falls + 1 < FALLS_TO_RETREAT) return { falls: falls + 1 };
  return { floor: floor - 1, wins: 0, need: BOSSES_AFTER_RETREAT, falls: 0 };
}
function setTeam(state, team, now) {
  if (!Array.isArray(team) || team.length < 1 || team.length > MAX_TEAM) throw new RuleError("team", "Leve de 1 a 3 her\xF3is.");
  if (new Set(team).size !== team.length) throw new RuleError("team", "Cada her\xF3i s\xF3 pode ir uma vez.");
  const heroes = team.map((cls) => heroOf(state, cls));
  const order2 = state.team.filter((cls) => team.includes(cls));
  for (const { cls } of byFrontOrder(heroes)) {
    if (order2.includes(cls)) continue;
    const behind = order2.findIndex((other) => FRONT_ORDER.indexOf(other) > FRONT_ORDER.indexOf(cls));
    order2.splice(behind < 0 ? order2.length : behind, 0, cls);
  }
  state.team = order2;
  restartFloor(state, now);
}
var ORDER_WAIT_MS = 6e4;
var orderWait = ({ orderedAt }, now) => Math.max(0, (orderedAt ?? -ORDER_WAIT_MS) + ORDER_WAIT_MS - now);
function setOrder(state, order2, now) {
  const same = Array.isArray(order2) && order2.length === state.team.length && state.team.every((cls) => order2.includes(cls));
  if (!same) throw new RuleError("team", "A ordem precisa ter os mesmos her\xF3is do time.");
  if (order2.every((cls, i) => state.team[i] === cls)) return;
  const wait = orderWait(state, now);
  if (wait > 0) throw new RuleError("order", `Troque a ordem de novo em ${Math.ceil(wait / 1e3)} s.`);
  const { vitals } = state.hunt;
  if (vitals.length) state.hunt = { ...state.hunt, vitals: order2.map((cls) => vitals[state.team.indexOf(cls)]) };
  state.team = [...order2];
  state.orderedAt = now;
  if (state.activity === "dungeon") state.clock = now;
}
function startTraining(state, now) {
  if (state.activity === "training") throw new RuleError("activity", "O grupo j\xE1 est\xE1 treinando.");
  state.activity = "training";
  restartFloor(state, now);
}
var openFloor = ({ cleared }, id) => Math.min(FLOORS, (cleared[id] ?? 0) + 1);
function setHunt(state, id, floor, locked, now) {
  const hunt = HUNTS.find((h) => h.id === id);
  if (!hunt) throw new RuleError("hunt", "Masmorra desconhecida.");
  if (id !== state.hunt.id && hunt.level > bestLevel(state)) throw new RuleError("hunt", `${hunt.name} exige n\xEDvel ${hunt.level}.`);
  const open = openFloor(state, id);
  if (!Number.isInteger(floor) || floor < 1 || floor > open) throw new RuleError("floor", `Escolha um andar de 1 a ${open}.`);
  const { hunt: last } = state;
  const samePlace = last.id === id && last.floor === floor;
  if (state.activity === "training" || last.id !== id) delete state.tally;
  state.activity = "dungeon";
  state.hunt = { ...newHunt(id, floor, locked === true), shielded: samePlace && last.shielded };
  state.clock = now;
  drinkAll(state);
}
function challengeBoss(state, id, now) {
  const hunt = HUNTS.find((h) => h.id === id);
  if (!hunt) throw new RuleError("hunt", "Masmorra desconhecida.");
  if (id !== state.hunt.id && hunt.level > bestLevel(state)) throw new RuleError("hunt", `${hunt.name} exige n\xEDvel ${hunt.level}.`);
  if (state.activity === "dungeon" && state.hunt.challenge && state.hunt.id === id) throw new RuleError("boss", "O grupo j\xE1 est\xE1 enfrentando o boss.");
  if ((state.cleared[id] ?? 0) < FLOORS) throw new RuleError("floor", `Ven\xE7a o andar ${FLOORS} antes do boss.`);
  if (!state.keys[id]) throw new RuleError("key", "Falta a chave desta masmorra.");
  if (--state.keys[id] === 0) delete state.keys[id];
  const { hunt: last } = state;
  const samePlace = last.id === id && last.floor === FLOORS;
  if (state.activity === "training" || last.id !== id) delete state.tally;
  state.activity = "dungeon";
  state.hunt = { ...newHunt(id, FLOORS, samePlace && last.locked), shielded: samePlace && last.shielded, challenge: true };
  state.clock = now;
  drinkAll(state);
}
function summonBoss(state, id, difficulty, now) {
  if (!isBoss(id) || !isDifficulty(difficulty)) throw new RuleError("boss", "Chefe desconhecido.");
  if (state.activity === "dungeon" && state.hunt.summon) throw new RuleError("boss", "O grupo j\xE1 est\xE1 enfrentando um chefe.");
  if (state.activity === "dungeon" && state.hunt.challenge) throw new RuleError("boss", "O grupo est\xE1 enfrentando o boss da masmorra.");
  spendCall(state, id, difficulty);
  const training = state.activity === "training";
  const { arena } = BOSSES[id];
  const back = state.hunt.summon?.back ?? { ...state.hunt, wave: 0, vitals: [], challenge: false };
  delete state.tally;
  state.activity = "dungeon";
  state.hunt = { ...newHunt(arena, FLOORS), challenge: true, shielded: true, summon: { boss: id, difficulty, back, ...training && { training } } };
  state.clock = now;
  refillPotions(state);
}
function spendCall(state, id, difficulty) {
  if (id === LORD) {
    if (!state.lordCalls[difficulty]) throw new RuleError("key", "Ven\xE7a os 7 chefes nesta dificuldade para invocar o Lord.");
    state.lordCalls[difficulty]--;
    return;
  }
  const { element } = BOSSES[id], { cost } = DIFFICULTIES[difficulty];
  if ((state.souls[element] ?? 0) < cost) throw new RuleError("key", `Faltam abates de ${ELEMENTS[element].name} para invocar.`);
  state.souls[element] -= cost;
}
var wornBy = (hero) => Object.values(hero.gear).filter((worn) => worn !== void 0);
var sumOf = (worn, part) => worn.reduce((sum, one) => sum + part(one), 0);
var wornAttack = ({ kind, tier, plus }) => attackOf(kind, tier) * refined(plus);
var wornHealth = ({ kind, tier, plus }) => healthOf(kind, tier) * refined(plus);
var extraMastery = (hero, id) => SKILLS[id].element ? sumOf(wornBy(hero), ({ kind, tier }) => masteryOf(kind, tier)) : 0;
function doseOf({ buffs }, use) {
  const buff = buffs[use];
  return buff && { element: POTIONS[buff.id].element, part: POTIONS[buff.id].part };
}
function toFighter(hero) {
  const worn = wornBy(hero);
  return {
    cls: hero.cls,
    level: hero.level,
    skills: Object.fromEntries(Object.entries(hero.skills).map(([id, { level }]) => [id, level + extraMastery(hero, id)])),
    attack: sumOf(worn, wornAttack),
    health: sumOf(worn, wornHealth),
    abilities: hero.abilities,
    ...hero.buffs.attack || hero.buffs.guard ? { potions: { attack: doseOf(hero, "attack"), guard: doseOf(hero, "guard") } } : {},
    stats: effectsOf(worn.map(wornStats))
  };
}
var fighters = (state) => state.team.map((cls) => toFighter(state.heroes.find((h) => h.cls === cls)));

// shared/buildings.ts
var BUILDING_IDS = ["gate", "temple", "forge", "training", "alchemy", "depot"];
var CONFIRM_BUILDING = 5;
var BUILDINGS = {
  gate: { percent: 1, family: "bone" },
  // XP, material, extrato e peça do capitão
  temple: { percent: 1, family: "cloth" },
  // abates que invocam os chefes
  forge: { percent: 1, family: "metal" },
  // chance de fusão
  training: { percent: 2, family: "leather" },
  // pontos de maestria
  alchemy: { percent: 2, family: "gem" },
  // chance de sair uma unidade a mais
  depot: { percent: 2, family: "wood" }
  // essência ao desmontar
};
var STEPS = [
  { gold: 3e3, material: 100, essence: 0 },
  { gold: 1e4, material: 150, essence: 0 },
  { gold: 3e4, material: 300, essence: 0 },
  { gold: 8e4, material: 500, essence: 0 },
  { gold: 2e5, material: 700, essence: 200 },
  { gold: 5e5, material: 1e3, essence: 0 },
  { gold: 12e5, material: 1500, essence: 0 },
  { gold: 3e6, material: 2500, essence: 1e3 },
  { gold: 7e6, material: 3500, essence: 0 },
  { gold: 15e6, material: 5e3, essence: 6e3 }
];
var FAMILY_NAMES = { metal: "Metal", wood: "Madeira", leather: "Couro", cloth: "Tecido", bone: "Osso", gem: "Gema" };
var newBuildings = () => Object.fromEntries(BUILDING_IDS.map((id) => [id, 0]));
var bonusAt = (id, level) => BUILDINGS[id].percent * level / 100;
var bonusOf = ({ buildings }, id) => bonusAt(id, buildings[id]);
function buildCost(id, level) {
  const step2 = STEPS[level];
  if (!step2) return null;
  const rank = Math.max(0, level - 1);
  return { level: ITEM_LEVELS[rank], gold: step2.gold, family: BUILDINGS[id].family, rank, material: step2.material, essence: step2.essence };
}
var materialsFor = ({ family, rank }) => ITEM_LEVELS.slice(rank).map((_, i) => materialOf(family, rank + i));
var stockFor = (materials, cost) => materialsFor(cost).reduce((sum, id) => sum + materials[id], 0);
function missingToBuild(state, id) {
  const cost = buildCost(id, state.buildings[id]);
  if (!cost) return null;
  if (bestLevel(state) < cost.level) return `Precisa de um her\xF3i no n\xEDvel ${cost.level}.`;
  if (state.gold < cost.gold) return "Falta ouro.";
  if (stockFor(state.materials, cost) < cost.material) return `Falta ${FAMILY_NAMES[cost.family].toLowerCase()}.`;
  return state.essence < cost.essence ? "Falta ess\xEAncia." : null;
}
function build(state, id, from) {
  if (!BUILDING_IDS.includes(id)) throw new RuleError("building", "Pr\xE9dio desconhecido.");
  if (state.buildings[id] !== from) throw new RuleError("building", "Esse pr\xE9dio j\xE1 mudou de n\xEDvel.");
  const cost = buildCost(id, from);
  if (!cost) throw new RuleError("building", "Esse pr\xE9dio j\xE1 est\xE1 no n\xEDvel m\xE1ximo.");
  const missing = missingToBuild(state, id);
  if (missing) throw new RuleError("cost", missing);
  state.gold -= cost.gold;
  state.essence -= cost.essence;
  let left = cost.material;
  for (const material of materialsFor(cost)) {
    const used = Math.min(left, state.materials[material]);
    state.materials[material] -= used;
    left -= used;
  }
  state.buildings[id]++;
}
var cents = (value) => Math.round(value * 100) / 100;

// shared/work.ts
var MAX_ORDERS = 10;
var MAX_COUNT = 999;
var LOT_DOSES = 10;
var FLOORS_PER_GRADE = 10;
var HORN_FROM_GRADE = 9;
var LOT_MATERIAL = 5;
var LOT_POINTS = 10;
var LOT_SECONDS = 300;
var DOSE_IN_MOBS = 12;
var FUSION_BONUS = { from: 30, perLevel: 1, max: 20 };
var PIECE_RECIPES = [
  { amounts: [4], gold: 20, level: 1, points: 4 },
  { amounts: [6, 4], gold: 100, level: 5, points: 10 },
  { amounts: [13, 10, 9], gold: 600, level: 10, points: 32 },
  { amounts: [42, 32, 26, 20], gold: 4e3, level: 18, points: 120 },
  { amounts: [730, 570, 480, 400, 330], gold: 105e3, level: 28, points: 2500 },
  { amounts: [17e3, 13500, 11400, 9800, 8200, 7200], gold: 3e6, level: 55, points: 65e3 }
];
var CRAFT_CAP = [0, 2, 3, 3, 4, 4, 5, 5, 5];
var canCraft = (kind, tier) => rankOf(kind) >= FIRST_CRAFT_RANK && tier <= CRAFT_CAP[rankOf(kind)];
function pieceRecipe(kind, tier) {
  const { amounts, gold, ...rest } = PIECE_RECIPES[tier];
  const { cls, slot } = PIECES[kind];
  const rank = rankOf(kind);
  const ids = materialsOf(cls, placeOf(slot), rank, amounts.length);
  return { ...rest, gold: gold * LEVEL_GOLD[rank], materials: Object.fromEntries(amounts.map((need, i) => [ids[i], need])) };
}
var elixirRecipe = (grade) => ({
  materials: { [grade < HORN_FROM_GRADE ? "slime" : "horn"]: LOT_MATERIAL },
  gold: Math.round(LOT_DOSES * DOSE_IN_MOBS * mob(grade * FLOORS_PER_GRADE).gold),
  seconds: LOT_SECONDS,
  level: grade * 2 - 1,
  points: LOT_POINTS * grade
});
var recipeOf = (order2) => "potion" in order2 ? POTIONS[order2.potion] : elixirRecipe(order2.grade);
var workCost = (level) => 90 * 1.1 ** (level - 1);
var fusionBonus = (level) => Math.min(FUSION_BONUS.max, Math.max(0, level - FUSION_BONUS.from) * FUSION_BONUS.perLevel);
var isCount = (value, max) => Number.isInteger(value) && value >= 1 && value <= max;
function assertMakes(known, count) {
  if (!known) throw new RuleError("recipe", "O rei n\xE3o sabe fazer isso.");
  if (!isCount(count, MAX_COUNT)) throw new RuleError("count", `Escolha de 1 a ${MAX_COUNT}.`);
}
function missingFor({ gold, materials }, recipe, count) {
  for (const [id, need] of Object.entries(recipe.materials)) {
    if (materials[id] < need * count) return `Falta ${MATERIALS[id].name.toLowerCase()}.`;
  }
  return gold < recipe.gold * count ? "Falta ouro." : null;
}
function pay(state, recipe, count, sign) {
  state.gold += sign * recipe.gold * count;
  for (const [id, need] of Object.entries(recipe.materials)) state.materials[id] += sign * need * count;
}
function forge(state, { kind, tier, count }) {
  assertMakes(Number.isInteger(kind) && PIECES[kind] && Number.isInteger(tier) && PIECE_RECIPES[tier], count);
  if (rankOf(kind) < FIRST_CRAFT_RANK) throw new RuleError("recipe", `Pe\xE7a de n\xEDvel ${PIECES[kind].level} n\xE3o se cria na forja.`);
  if (!canCraft(kind, tier)) throw new RuleError("recipe", `Pe\xE7a de n\xEDvel ${PIECES[kind].level} s\xF3 se cria at\xE9 ${TIERS[CRAFT_CAP[rankOf(kind)]].name}.`);
  const recipe = pieceRecipe(kind, tier);
  if (state.work.skills.forge.level < recipe.level) throw new RuleError("level", `Precisa de n\xEDvel ${recipe.level} na forja.`);
  if (PIECES[kind].level > bestLevel(state)) throw new RuleError("level", `${PIECES[kind].name} exige um her\xF3i no n\xEDvel ${PIECES[kind].level}.`);
  const missing = missingFor(state, recipe, count);
  if (missing) throw new RuleError("cost", missing);
  pay(state, recipe, count, -1);
  state.bag[kind][tier] += count;
  learn(state.work.skills.forge, recipe.points * count);
}
var sameItem = (a, b) => "potion" in a ? "potion" in b && a.potion === b.potion : "grade" in b && a.grade === b.grade;
function order(state, wanted) {
  assertMakes("potion" in wanted ? isPotion(wanted.potion) : isCount(wanted.grade, MAX_COUNT), wanted.count);
  if ("potion" in wanted && POTIONS[wanted.potion].closed) throw new RuleError("closed", POTIONS[wanted.potion].closed);
  const recipe = recipeOf(wanted);
  const { queue, skills } = state.work;
  const last = queue.at(-1);
  const joins = last !== void 0 && last.paidGold === void 0 && sameItem(last, wanted);
  if (skills.alchemy.level < recipe.level) throw new RuleError("level", `Precisa de n\xEDvel ${recipe.level} na alquimia.`);
  if (!joins && queue.length >= MAX_ORDERS) throw new RuleError("queue", "A fila est\xE1 cheia.");
  const missing = missingFor(state, recipe, wanted.count);
  if (missing) throw new RuleError("cost", missing);
  pay(state, recipe, wanted.count, -1);
  if (joins) last.count += wanted.count;
  else queue.push(wanted);
}
function cancelOrder(state, index, expected) {
  const { queue } = state.work;
  if (!Number.isInteger(index) || !queue[index] || !sameItem(queue[index], expected)) throw new RuleError("queue", "Esse pedido j\xE1 saiu da fila.");
  const [gone] = queue.splice(index, 1);
  const recipe = recipeOf(gone);
  pay(state, { ...recipe, gold: gone.paidGold ?? recipe.gold }, gone.count, 1);
  if (index === 0) state.work.elapsed = 0;
}
function advanceWork(state, until, report) {
  const { work } = state;
  while (work.clock < until && work.queue.length) {
    const left = recipeOf(work.queue[0]).seconds * 1e3 - work.elapsed;
    if (work.clock + left > until) {
      work.elapsed += until - work.clock;
      break;
    }
    work.clock += left;
    work.elapsed = 0;
    finishOne(state, work.queue[0], report);
  }
  work.clock = Math.max(work.clock, until);
}
function extra(state) {
  const { value, seed } = step(state.brewSeed);
  state.brewSeed = seed;
  return value < bonusOf(state, "alchemy") ? 1 : 0;
}
function finishOne(state, current, report) {
  const made = 1 + extra(state);
  if ("potion" in current) {
    state.potions[current.potion] = (state.potions[current.potion] ?? 0) + made;
    report.potions += made;
  } else {
    state.elixirs[current.grade] = (state.elixirs[current.grade] ?? 0) + LOT_DOSES * made;
    report.elixirs += LOT_DOSES * made;
  }
  if (--current.count === 0) state.work.queue.shift();
  const levels = learn(state.work.skills.alchemy, recipeOf(current).points);
  if (levels) report.work.alchemy = (report.work.alchemy ?? 0) + levels;
}
function learn(skill, points) {
  const before = skill.level;
  skill.points += points;
  while (skill.points >= workCost(skill.level)) skill.points -= workCost(skill.level++);
  return skill.level - before;
}

// shared/items.ts
var FUSE_PIECES = { early: 3, full: 5 };
var EARLY_RANK = 1;
var piecesToFuse = (kind) => rankOf(kind) <= EARLY_RANK ? FUSE_PIECES.early : FUSE_PIECES.full;
var MAX_BOOST = 4;
var COMMON_BOOST = [0, 8, 13, 20];
var BOOST_SHARE = 0.1;
var PITY_POINTS = 5;
var PITY_CAP = 95;
var isIndex = (value, length) => Number.isInteger(value) && value >= 0 && value < length;
function assertItem(kind, tier) {
  if (!isIndex(kind, PIECES.length) || !isIndex(tier, TIERS.length)) throw new RuleError("item", "Pe\xE7a desconhecida.");
}
var isSame = (a, b) => a.kind === b.kind && a.tier === b.tier && (a.plus ?? 0) === (b.plus ?? 0);
var ownedOf = ({ bag, refined: refined2 }, piece) => piece.plus ? refined2.filter((one) => isSame(one, piece)).length : bag[piece.kind][piece.tier];
function assertAvailable(state, piece, count) {
  assertItem(piece.kind, piece.tier);
  if (!Number.isInteger(count) || count < 1) throw new RuleError("count", "Escolha uma quantidade v\xE1lida.");
  if (ownedOf(state, piece) < count) throw new RuleError("count", "Voc\xEA n\xE3o tem tantas pe\xE7as assim.");
}
function store(state, { kind, tier, plus }) {
  if (plus) state.refined.push({ kind, tier, plus });
  else state.bag[kind][tier]++;
}
function take(state, piece, count) {
  if (!piece.plus) state.bag[piece.kind][piece.tier] -= count;
  else for (let i = 0; i < count; i++) state.refined.splice(state.refined.findIndex((one) => isSame(one, piece)), 1);
}
function sell(state, kind, tier, count, plus = 0) {
  assertAvailable(state, { kind, tier, plus }, count);
  const gold = TIERS[tier].sell * count;
  take(state, { kind, tier, plus }, count);
  state.gold += gold;
  return gold;
}
var meltEssence = (state, tier, count) => cents(TIERS[tier].melt * count * (1 + bonusOf(state, "depot")));
function melt(state, kind, tier, count, plus = 0) {
  assertAvailable(state, { kind, tier, plus }, count);
  const essence = meltEssence(state, tier, count);
  take(state, { kind, tier, plus }, count);
  state.essence = cents(state.essence + essence);
  return essence;
}
function swapGear(state, hero, { kind, tier, plus }) {
  const { slot } = PIECES[kind];
  const worn = hero.gear[slot];
  if (worn) store(state, worn);
  take(state, { kind, tier, plus }, 1);
  hero.gear[slot] = plus ? { kind, tier, plus } : { kind, tier };
}
function equip(state, cls, kind, tier, plus = 0) {
  assertAvailable(state, { kind, tier, plus }, 1);
  const hero = heroOf(state, cls);
  if (PIECES[kind].cls !== cls) throw new RuleError("class", `${CLASSES[cls].name} n\xE3o usa ${PIECES[kind].name}.`);
  if (hero.level < PIECES[kind].level) throw new RuleError("level", `${PIECES[kind].name} exige n\xEDvel ${PIECES[kind].level}.`);
  swapGear(state, hero, { kind, tier, plus });
}
function unequip(state, cls, slot) {
  const hero = heroOf(state, cls);
  const worn = slotsOf(cls).includes(slot) ? hero.gear[slot] : void 0;
  if (!worn) throw new RuleError("empty", "N\xE3o h\xE1 pe\xE7a nesse espa\xE7o.");
  delete hero.gear[slot];
  store(state, worn);
}
var STATS_WORTH = 0.3;
var MASTERY_WORTH = 9;
var worthOf2 = (worn) => (wornAttack(worn) + MASTERY_WORTH * masteryOf(worn.kind, worn.tier) + wornHealth(worn)) * (1 + STATS_WORTH * quality(worn.tier));
function bestInBag(state, hero, slot) {
  let best = state.refined.filter(({ kind }) => PIECES[kind].slot === slot && PIECES[kind].level <= hero.level).reduce((top, one) => !top || worthOf2(one) > worthOf2(top) ? one : top, null);
  PIECES.forEach((piece, kind) => {
    if (piece.slot !== slot || piece.level > hero.level) return;
    const tier = state.bag[kind].findLastIndex((count) => count > 0);
    if (tier >= 0 && (!best || worthOf2({ kind, tier }) > worthOf2(best))) best = { kind, tier };
  });
  return best;
}
function equipBest(state) {
  const bench = state.heroes.filter((h) => !state.team.includes(h.cls));
  for (const hero of [...state.team.map((cls) => heroOf(state, cls)), ...bench]) {
    for (const slot of slotsOf(hero.cls)) {
      const best = bestInBag(state, hero, slot);
      const worn = hero.gear[slot];
      if (best && (!worn || worthOf2(best) > worthOf2(worn))) swapGear(state, hero, best);
    }
  }
}
var fuseCost = (kind, tier) => TIERS[tier].fuseGold * LEVEL_GOLD[rankOf(kind)];
var boostCost = (tier, boost) => 3 ** tier * boost;
var maxBoost = (tier) => tier === 0 ? COMMON_BOOST.length - 1 : MAX_BOOST;
var boostPoints = (tier, boost) => tier === 0 ? COMMON_BOOST[boost] : TIERS[tier].fuse * BOOST_SHARE * boost;
function fuseChance(state, kind, tier, boost) {
  const smith = TIERS[tier].fuse * fusionBonus(state.work.skills.forge.level) / 100;
  const own = TIERS[tier].fuse * (1 + bonusOf(state, "forge")) + boostPoints(tier, boost) + smith;
  const pity = state.pity[rankOf(kind)][tier];
  if (pity >= TIERS[tier].guarantee * PITY_POINTS) return 100;
  const chance = Math.max(own, Math.min(PITY_CAP, own + pity));
  return Math.min(100, Math.round(chance * 100) / 100);
}
function assertFusible(state, kind, tier, boost, all) {
  assertItem(kind, tier);
  if (TIERS[tier].fuse === 0) throw new RuleError("fuse", "Celestial \xE9 a raridade m\xE1xima.");
  if (!isIndex(boost, maxBoost(tier) + 1)) throw new RuleError("boost", "Refor\xE7o de ess\xEAncia inv\xE1lido.");
  if (state.bag[kind][tier] < piecesToFuse(kind)) throw new RuleError("count", `Junte ${piecesToFuse(kind)} pe\xE7as iguais para fundir.`);
  if (state.gold < fuseCost(kind, tier)) throw new RuleError("gold", "Falta ouro para esta fus\xE3o.");
  if (state.materials.scale < TIERS[tier].fuseScales) throw new RuleError("scale", `Esta fus\xE3o gasta ${TIERS[tier].fuseScales} escamas.`);
  if (state.essence < boostCost(tier, boost)) throw new RuleError("essence", "Falta ess\xEAncia para este refor\xE7o.");
}
function fuseOnce(state, kind, tier, boost) {
  const success = nextRandom(state) * 100 < fuseChance(state, kind, tier, boost);
  state.gold -= fuseCost(kind, tier);
  state.materials.scale -= TIERS[tier].fuseScales;
  state.essence -= boostCost(tier, boost);
  state.bag[kind][tier] -= piecesToFuse(kind);
  if (success) state.bag[kind][tier + 1]++;
  const pity = state.pity[rankOf(kind)];
  pity[tier] = success ? 0 : pity[tier] + PITY_POINTS;
  return success;
}
var canFuseAgain = (state, kind, tier, boost) => state.bag[kind][tier] >= piecesToFuse(kind) && state.gold >= fuseCost(kind, tier) && state.materials.scale >= TIERS[tier].fuseScales && state.essence >= boostCost(tier, boost);
function fuse(state, kind, tier, boost, all) {
  assertFusible(state, kind, tier, boost, all);
  const result = { made: 0, failed: 0, spent: 0 };
  do {
    if (fuseOnce(state, kind, tier, boost)) result.made++;
    else result.failed++;
    result.spent += fuseCost(kind, tier);
  } while (all && canFuseAgain(state, kind, tier, boost));
  return result;
}

// shared/refine.ts
var REFINE_CHANCES = [100, 100, 90, 80, 60, 45, 30];
var MAX_PLUS = REFINE_CHANCES.length;
var SAFE_PLUS = 4;
var REFINE_GOLD = [5, 25, 150, 1e3, 11e3, 15e4, 2e6];
var REFINE_ESSENCE = [5, 15, 40, 110, 325, 975, 2915];
function refineCost({ kind, tier, plus = 0 }) {
  return { gold: Math.ceil(REFINE_GOLD[tier] * LEVEL_GOLD[rankOf(kind)] * 2 ** plus), essence: REFINE_ESSENCE[tier] * Math.max(0, plus + 1 - SAFE_PLUS) };
}
var refineChance = ({ plus = 0 }) => REFINE_CHANCES[plus] ?? 0;
var plusAfterFail = (plus) => plus > SAFE_PLUS ? plus - 1 : plus;
function refine(state, cls, slot) {
  const hero = heroOf(state, cls);
  const worn = slotsOf(cls).includes(slot) ? hero.gear[slot] : void 0;
  if (!worn) throw new RuleError("empty", "N\xE3o h\xE1 pe\xE7a nesse espa\xE7o.");
  const { plus = 0 } = worn;
  if (plus >= MAX_PLUS) throw new RuleError("refine", `+${MAX_PLUS} \xE9 o refino m\xE1ximo.`);
  const { gold, essence } = refineCost(worn);
  if (state.gold < gold) throw new RuleError("gold", "Falta ouro para refinar.");
  if (state.essence < essence) throw new RuleError("essence", "Falta ess\xEAncia para refinar.");
  state.gold -= gold;
  state.essence -= essence;
  const success = nextRandom(state) * 100 < refineChance(worn);
  const after = success ? plus + 1 : plusAfterFail(plus);
  if (after) worn.plus = after;
  return { success, plus: after };
}

// shared/wands.ts
var WAND_SIZES = [
  { name: "Simples", charges: 500 },
  { name: "Dur\xE1vel", charges: 1800 },
  { name: "Grande", charges: 14400 }
];
var COMMON = 6;
var RARE = 30;
var WANDS = {
  attack: { name: "Espada de Treino", gold: COMMON },
  resistance: { name: "Escudo Elemental", gold: RARE },
  healing: { name: "Cetro de Luz", gold: COMMON },
  blessing: { name: "Cetro de B\xEAn\xE7\xE3o", gold: COMMON },
  fire: { name: "Cajado de Fogo", gold: COMMON },
  lightning: { name: "Cajado de Raio", gold: COMMON },
  ice: { name: "Galho de Gelo", gold: COMMON },
  earth: { name: "Galho de Terra", gold: COMMON },
  dark: { name: "Cajado de Escurid\xE3o", gold: COMMON },
  lifesteal: { name: "Cajado de Roubo de Vida", gold: COMMON },
  bow: { name: "Arco de Treino", gold: COMMON },
  holy: { name: "Arco de Luz", gold: COMMON },
  crossbow: { name: "Besta de Treino", gold: COMMON },
  penetration: { name: "Besta de Penetra\xE7\xE3o", gold: COMMON }
};
var trainedBy = (id) => id === "attack" ? ["attack", "defense"] : [id];
var SECONDS_PER_CHARGE = 6;
var POINTS_PER_CHARGE = 30;
var WAND_POINTS_PER_MINUTE = POINTS_PER_CHARGE * 60 / SECONDS_PER_CHARGE;
var MAX_WANDS = 99;
var DUST = 1e-6;
var wandPrice = (id, size) => WAND_SIZES[size].charges * WANDS[id].gold;
var chargesOf = (state, { charges }, id) => (charges[id] ?? 0) + state.wands[id].reduce((sum, count, size) => sum + count * WAND_SIZES[size].charges, 0);
function buyWand(state, id, size, count) {
  if (!WAND_IDS.includes(id)) throw new RuleError("skill", "Arma de treino desconhecida.");
  if (!state.heroes.some((hero) => CLASSES[hero.cls].skills.includes(id))) throw new RuleError("skill", "Nenhum her\xF3i seu treina essa maestria.");
  if (!Number.isInteger(size) || !WAND_SIZES[size]) throw new RuleError("wand", "Tamanho desconhecido.");
  if (!Number.isInteger(count) || count < 1 || count > MAX_WANDS) throw new RuleError("count", `Escolha de 1 a ${MAX_WANDS}.`);
  const gold = wandPrice(id, size) * count;
  if (state.gold < gold) throw new RuleError("gold", "Falta ouro para esta arma de treino.");
  state.gold -= gold;
  state.wands[id][size] += count;
  return gold;
}
function setWand(state, cls, id) {
  const hero = heroOf(state, cls);
  if (id !== null && !(WAND_IDS.includes(id) && CLASSES[hero.cls].skills.includes(id))) throw new RuleError("skill", `${CLASSES[hero.cls].name} n\xE3o treina com essa arma.`);
  if (id !== null && chargesOf(state, hero, id) <= 0) throw new RuleError("wand", `Compre ${WANDS[id].name} na loja primeiro.`);
  hero.wand = id;
}
function openNext(state, id) {
  const stock = state.wands[id];
  const size = stock.findIndex((count) => count > 0);
  if (size < 0) return 0;
  stock[size]--;
  return WAND_SIZES[size].charges;
}
function spendCharges(state, hero, seconds) {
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
  if (chargesOf(state, hero, id) <= 0) hero.wand = null;
  return used;
}

// shared/advance.ts
var HOUR_MS = 36e5;
var AWAY = { dungeon: 12 * HOUR_MS, training: 24 * HOUR_MS, wand: 7 * 24 * HOUR_MS };
var CHEST_AFTER_MS = 5 * 6e4;
var LUCK_SPREAD = 0.05;
var MATERIAL_CHANCE = 0.1;
var EXTRACT_CHANCE = 0.02;
var KEY_CHANCE = 1 / 800;
var BOSS_WORTH = 150;
var BOSS_PIECE_CHANCE = 0.05;
var GOLDEN_PIECES = 2;
var DROP_FALLOFF = 1.06;
var GOLDEN_GOLD = 10;
var TRAINING_STEP_SECONDS = 10;
var materialChance = (hunt, building = 0) => MATERIAL_CHANCE * HUNT_TYPES[hunt.type].materialBoost * (1 + building);
var extractChance = (building = 0) => EXTRACT_CHANCE * (1 + building);
var captainPieceChance = (hunt, building = 0) => BOSS_PIECE_CHANCE * HUNT_TYPES[hunt.type].pieceBoost * (1 + building);
var newReport = (floor) => ({
  seconds: 0,
  kills: 0,
  gold: 0,
  losses: 0,
  golden: 0,
  keys: {},
  slain: 0,
  essence: 0,
  chests: [],
  floorFrom: floor,
  floorTo: floor,
  bosses: 0,
  trainingSeconds: 0,
  levels: {},
  skills: {},
  items: emptyItems(),
  materials: {},
  elixirs: 0,
  potions: 0,
  wands: {},
  wandsWon: {},
  work: {},
  rested: false
});
function tallyOf(state) {
  if (!state.tally?.damage) state.tally = { seconds: 0, kills: 0, gold: 0, xp: 0, damage: {}, items: emptyItems(), materials: {}, keys: 0 };
  return state.tally;
}
function advance(state, now) {
  const report = newReport(state.hunt.floor);
  const away = now - state.seenAt;
  if (away < 0) {
    state.clock = state.seenAt = state.work.clock = now;
    return report;
  }
  const stopped = playUntil(state, now, report);
  advanceWork(state, now, report);
  report.seconds = ((stopped ? state.clock : now) - state.seenAt) / 1e3;
  report.floorTo = state.hunt.floor;
  if (stopped) state.clock = now;
  state.seenAt = now;
  if (away > CHEST_AFTER_MS && state.activity !== "idle") state.chest = mergeReports(state.chest, report);
  return report;
}
function playUntil(state, end, report) {
  const leavesAt = state.seenAt + AWAY.dungeon;
  const closedAt = state.clock;
  let teamSince = closedAt;
  for (; ; ) {
    if (state.activity === "idle") return false;
    if (state.activity === "training") {
      const heroes = stillTraining(state, closedAt, teamSince);
      if (!heroes.length) return true;
      if (!playTraining(state, end, heroes, report)) return false;
    } else if (state.clock < leavesAt) {
      if (!playFight(state, end, report)) return false;
      teamSince = state.clock;
    } else {
      startTraining(state, state.clock);
      report.rested = true;
    }
  }
}
var stillTraining = ({ clock: clock2, heroes, team }, closedAt, teamSince) => heroes.filter(({ cls, wand }) => clock2 - (team.includes(cls) ? teamSince : closedAt) < (wand ? AWAY.wand : AWAY.training));
function playTraining(state, end, heroes, report) {
  const finishedAt = state.clock + TRAINING_STEP_SECONDS * 1e3;
  if (finishedAt > end) return false;
  state.clock = finishedAt;
  report.trainingSeconds += TRAINING_STEP_SECONDS;
  trainHeroes(state, heroes, TRAINING_STEP_SECONDS, report);
  return true;
}
function playFight(state, end, report) {
  const luck = step(state.seed);
  const { hunt } = state;
  const def = huntById(hunt.id);
  const force = forceOf(fighters(state), foeNow(hunt), HUNT_TYPES[def.type].heavyAir && !hunt.shielded);
  let crits = luck.seed;
  const roll = () => {
    const next = step(crits);
    crits = next.seed;
    return next.value;
  };
  const result = fight(force, hunt.floor, hunt.challenge ? BOSS_STAGE : hunt.wave, { luck: 1 + (luck.value * 2 - 1) * LUCK_SPREAD, roll, vitals: hunt.vitals });
  const finishedAt = state.clock + result.seconds * 1e3;
  if (finishedAt > end) return false;
  state.seed = luck.seed;
  state.clock = finishedAt;
  tallyOf(state).seconds += result.seconds;
  const { damage } = tallyOf(state);
  state.team.forEach((cls, i) => {
    damage[cls] = (damage[cls] ?? 0) + result.damage[i];
  });
  trainHeroes(state, state.heroes.filter((hero) => !state.team.includes(hero.cls)), result.seconds, report);
  if (!result.win) report.losses++;
  else if (hunt.summon) winSummon(state, hunt.summon, report);
  else if (hunt.challenge) slayBoss(state, def, report);
  else collectRewards(state, report);
  wearPotions(state, result.seconds);
  state.hunt = nextHunt(hunt, result.win, result.vitals);
  if (hunt.summon?.training) state.activity = "training";
  if (state.hunt.wave === 0) {
    advanceWork(state, finishedAt, report);
    drinkAll(state);
  }
  return true;
}
function collectRewards(state, report) {
  const { floor, wave } = state.hunt;
  const hunt = huntById(state.hunt.id);
  const enemy = mob(powerOn(hunt, floor));
  const foes = lineupOf(hunt, floor, wave);
  const pays = HUNT_TYPES[hunt.type], part = payOf(state);
  const gold = enemy.gold * pays.gold * part;
  grantXp(state, enemy.xp * worthOf(foes) * pays.xp * part, report);
  for (const role of foes) {
    if (role === "captain") lootCaptain(state, hunt, gold, report);
    else lootMob(state, hunt, gold, ROLES[role].worth, report);
  }
}
function grantXp(state, xp, report) {
  const share = xp * xpShare(state.team.length);
  for (const hero of state.heroes) {
    if (!state.team.includes(hero.cls)) continue;
    const gained = share * earlyXp(hero.level) * xpBoost(hero.buffs, bonusOf(state, "gate"));
    tallyOf(state).xp += gained / state.team.length;
    hero.xp += gained;
    while (hero.xp >= xpToNext(hero.level)) {
      hero.xp -= xpToNext(hero.level);
      hero.level++;
      report.levels[hero.cls] = (report.levels[hero.cls] ?? 0) + 1;
    }
  }
}
function trainHeroes(state, heroes, seconds, report) {
  const worth = 1 + bonusOf(state, "training");
  for (const hero of heroes) {
    train(hero, seconds / 60 * worth, report);
    trainWithWand(state, hero, seconds, worth, report);
  }
}
function trainWithWand(state, hero, seconds, worth, report) {
  const { wand } = hero;
  if (!wand) return;
  const used = spendCharges(state, hero, seconds);
  report.wands[hero.cls] = (report.wands[hero.cls] ?? 0) + used;
  for (const id of trainedBy(wand)) gain(hero, id, used * POINTS_PER_CHARGE * worth, report);
}
function train(hero, minutes, report) {
  for (const id of trainedSkills(hero)) gain(hero, id, minutes * trainingRate(hero, id), report);
}
function gain(hero, id, points, report) {
  const gained = addPoints(hero.skills[id], points);
  if (!gained) return;
  const levels = report.skills[hero.cls] ??= {};
  levels[id] = (levels[id] ?? 0) + gained;
}
function addPoints(skill, points) {
  const before = skill.level;
  skill.points += points;
  while (skill.points >= skillCost(skill.level)) {
    skill.points -= skillCost(skill.level);
    skill.level++;
  }
  return skill.level - before;
}
function lootMob(state, hunt, baseGold, worth, report) {
  countKill(state, hunt, report);
  dropKey(state, hunt, report, worth);
  const golden = nextRandom(state) < GOLDEN_RATE * worth;
  earnGold(state, baseGold * worth * (golden ? GOLDEN_GOLD : 1), report);
  dropMaterial(state, hunt, report, worth);
  if (!golden) return;
  report.golden++;
  for (let i = 0; i < GOLDEN_PIECES; i++) dropItem(state, hunt, report);
}
function slayBoss(state, hunt, report) {
  countKill(state, hunt, report);
  const { xp, gold } = mob(powerOn(hunt, FLOORS)), pays = HUNT_TYPES[hunt.type], part = BOSS_WORTH * payOf(state);
  grantXp(state, xp * pays.xp * part, report);
  earnGold(state, gold * pays.gold * part, report);
  state.slain[hunt.id] = (state.slain[hunt.id] ?? 0) + 1;
  state.essence += bossEssence(hunt);
  report.slain++;
  report.essence += bossEssence(hunt);
  gainChest(state, report, { from: hunt.id, ...rollItem(state, dropOdds(hunt, "boss"), rankIn(hunt)) });
}
function winSummon(state, { boss, difficulty }, report) {
  const { essence, hearts } = prizeOf(boss, difficulty);
  state.essence += essence;
  report.essence += essence;
  report.slain++;
  if (paysInFull(state.firstWins, boss, difficulty)) {
    if (hearts) {
      state.materials.heart += hearts;
      report.materials.heart = (report.materials.heart ?? 0) + hearts;
    }
    gainChest(state, report, { from: `${boss}:${difficulty}`, ...rollItem(state, oddsOf(boss, difficulty), pieceRank(bestLevel(state), difficulty)) });
  }
  if (boss !== LORD) markBeaten(state, boss, difficulty);
  winWand(state, boss, difficulty, report);
}
function winWand(state, boss, difficulty, report) {
  const won = state.firstWins[difficulty] ?? [];
  if (won.includes(boss)) return;
  state.firstWins[difficulty] = [...won, boss];
  const trained = WAND_IDS.filter((id) => state.heroes.some(({ cls }) => CLASSES[cls].skills.includes(id)));
  const size = DIFFICULTIES[difficulty].wand;
  let left = [];
  for (let i = 0; i < FIRST_WANDS; i++) {
    if (!left.length) left = [...trained];
    const [id] = left.splice(pick(state, left.map(() => 1)), 1);
    state.wands[id][size]++;
    report.wandsWon[`${id}:${size}`] = (report.wandsWon[`${id}:${size}`] ?? 0) + 1;
  }
}
function markBeaten(state, boss, difficulty) {
  const done = state.beaten[difficulty] ?? [];
  if (!done.includes(boss)) done.push(boss);
  const all = done.length === ELEMENT_BOSSES.length;
  state.beaten[difficulty] = all ? [] : done;
  if (all) state.lordCalls[difficulty] = (state.lordCalls[difficulty] ?? 0) + 1;
}
function dropKey(state, hunt, report, worth) {
  if (nextRandom(state) >= KEY_CHANCE * worth * falloff(state)) return;
  state.keys[hunt.id] = (state.keys[hunt.id] ?? 0) + 1;
  report.keys[hunt.id] = (report.keys[hunt.id] ?? 0) + 1;
  tallyOf(state).keys++;
}
function lootCaptain(state, hunt, baseGold, report) {
  countKill(state, hunt, report);
  report.bosses++;
  state.record = Math.max(state.record, powerOn(hunt, state.hunt.floor));
  state.cleared[hunt.id] = Math.max(state.cleared[hunt.id] ?? 0, state.hunt.floor);
  dropKey(state, hunt, report, ROLES.captain.worth);
  earnGold(state, baseGold * ROLES.captain.worth, report);
  for (let i = 0; i < ROLES.captain.worth; i++) dropMaterial(state, hunt, report);
  if (nextRandom(state) < captainPieceChance(hunt, bonusOf(state, "gate")) * falloff(state)) dropItem(state, hunt, report);
}
function countKill(state, hunt, report) {
  const [, element] = hunt.wings[0];
  if (countsForBosses(hunt, bestLevel(state))) state.souls[element] = cents((state.souls[element] ?? 0) + 1 + bonusOf(state, "temple"));
  state.kills++;
  report.kills++;
  tallyOf(state).kills++;
}
function earnGold(state, gold, report) {
  state.gold += gold;
  report.gold += gold;
  tallyOf(state).gold += gold;
}
function falloff(state) {
  const hunt = huntById(state.hunt.id);
  return dropFalloff(hunt, state.hunt.floor, openFloor(state, hunt.id));
}
var dropFalloff = (hunt, floor, open) => Math.min(1, DROP_FALLOFF ** (powerOn(hunt, floor) - powerOn(hunt, open)));
function dropMaterial(state, hunt, report, worth = 1) {
  const left = worth * falloff(state);
  const roll = (id, chance) => {
    if (nextRandom(state) >= chance * left) return;
    state.materials[id]++;
    report.materials[id] = (report.materials[id] ?? 0) + 1;
    const { materials: dropped } = tallyOf(state);
    dropped[id] = (dropped[id] ?? 0) + 1;
  };
  for (const id of hunt.materials) roll(id, materialChance(hunt, bonusOf(state, "gate")));
  const [, element] = hunt.wings[wingAt(state.hunt.floor)];
  roll(extractOf(element), extractChance(bonusOf(state, "gate")));
}
function dropItem(state, hunt, report) {
  gainPiece(state, report, rollItem(state, dropOdds(hunt, "hunt"), rankIn(hunt)));
}
function gainChest(state, report, chest) {
  state.bossChests.push(chest);
  report.chests.push(chest.from);
  const tally = tallyOf(state);
  tally.chests = (tally.chests ?? 0) + 1;
}
function gainPiece(state, report, { kind, tier }) {
  state.bag[kind][tier]++;
  report.items[kind][tier]++;
  tallyOf(state).items[kind][tier]++;
}
function dropOdds(hunt, source) {
  const { maxTier } = HUNT_TYPES[hunt.type];
  const odds = (source === "boss" ? BOSS_DROPS : HUNT_DROPS).slice(0, maxTier + 1);
  return odds.some((weight) => weight > 0) ? odds : TIERS.slice(0, maxTier + 1).map((_, tier) => tier === maxTier ? 100 : 0);
}
function rollItem(state, odds, rank) {
  const slots = state.heroes.flatMap(({ cls }) => slotsOf(cls));
  const kind = kindOf(slots[pick(state, slots.map(() => 1))], rank);
  const tier = pick(state, [...odds]);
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
function addCounts(a, b) {
  const sum = { ...a };
  for (const [key, gained] of Object.entries(b)) sum[key] = (sum[key] ?? 0) + gained;
  return sum;
}
var addItems = (a, b) => a.map((row, kind) => row.map((count, tier) => count + b[kind][tier]));
function mergeReports(a, b) {
  if (!a) return structuredClone(b);
  const skills = { ...a.skills };
  for (const [cls, gained] of Object.entries(b.skills)) skills[cls] = addCounts(skills[cls] ?? {}, gained);
  return {
    seconds: a.seconds + b.seconds,
    kills: a.kills + b.kills,
    gold: a.gold + b.gold,
    losses: a.losses + b.losses,
    golden: a.golden + b.golden,
    keys: addCounts(a.keys, b.keys),
    slain: a.slain + b.slain,
    essence: a.essence + b.essence,
    chests: [...a.chests, ...b.chests],
    floorFrom: a.floorFrom,
    floorTo: b.floorTo,
    bosses: a.bosses + b.bosses,
    trainingSeconds: a.trainingSeconds + b.trainingSeconds,
    levels: addCounts(a.levels, b.levels),
    skills,
    items: addItems(a.items, b.items),
    materials: addCounts(a.materials, b.materials),
    elixirs: a.elixirs + b.elixirs,
    potions: a.potions + b.potions,
    wands: addCounts(a.wands, b.wands),
    wandsWon: addCounts(a.wandsWon, b.wandsWon),
    work: addCounts(a.work, b.work),
    rested: a.rested || b.rested
  };
}

// shared/chests.ts
var closed = ({ from, kind }) => ({ from, level: PIECES[kind].level });
function openChests(state, { from, level, all }) {
  const first = state.bossChests.findIndex((chest) => chest.from === from && closed(chest).level === level);
  const opened = all === true ? state.bossChests.splice(0) : first < 0 ? [] : state.bossChests.splice(first, 1);
  if (!opened.length) throw new RuleError("chest", "Voc\xEA n\xE3o tem esse ba\xFA.");
  for (const { kind, tier } of opened) state.bag[kind][tier]++;
  return opened.map(({ kind, tier }) => ({ kind, tier })).sort((a, b) => b.tier - a.tier || a.kind - b.kind);
}

// server/src/services/gameService.ts
import { randomInt } from "node:crypto";

// shared/upgrade.ts
var oldWork = (clock2) => ({
  place: "forge",
  queues: { forge: [], alchemy: [] },
  elapsed: { forge: 0, alchemy: 0 },
  skills: { forge: { level: 1, points: 0 }, alchemy: { level: 1, points: 0 } },
  clock: clock2
});
var OLD_POWER = [1, 1.4, 2, 3, 4.5, 7, 11];
var OLD_LEVEL_POWER = [1, 1.15, 1.35, 1.6, 1.9, 2.25, 2.7];
var emptyStacks = () => SLOTS.map(() => TIERS.map(() => 0));
function fromVersion1(old) {
  const rename = (cls) => cls === "paladin" ? "archer" : cls;
  const chest = old.chest && { ...old.chest, levels: Object.fromEntries(Object.entries(old.chest.levels).map(([cls, gained]) => [rename(cls), gained])) };
  const heroes = old.heroes.map(({ skill, skillPoints, ...hero }) => {
    const cls = rename(hero.cls);
    const skills = Object.fromEntries(CLASSES[cls].skills.map((id) => [id, { level: skill, points: skillPoints }]));
    return { ...hero, cls, skills, focus: null };
  });
  return { ...old, version: 2, heroes, team: old.team.map(rename), chest };
}
function fromVersion2(old) {
  const { id, floor, home, locked } = old.hunt;
  const chest = old.chest && { bosses: 0, trainingSeconds: 0, skills: {}, ...old.chest };
  return { ...old, version: 3, ruler: null, activity: "dungeon", hunt: { ...newHunt(id, floor, locked), home }, chest };
}
function fromVersion3(old) {
  const owned = old.heroes.map((hero) => hero.cls);
  const pieceOf = (cls, part) => SLOTS.findIndex((piece) => piece.cls === cls && piece.part === part);
  const heroes = old.heroes.map((hero) => ({
    ...hero,
    gear: Object.fromEntries(Object.entries(hero.gear).map(([part, tier]) => [pieceOf(hero.cls, Number(part)), tier]))
  }));
  const { id, floor, home, locked } = old.hunt;
  const chest = old.chest && { materials: {}, made: emptyStacks(), elixirs: 0, work: {}, ...old.chest, items: splitPieces(old.chest.items, owned) };
  return {
    ...old,
    version: 4,
    heroes,
    bag: splitPieces(old.bag, owned),
    chest,
    materials: noMaterials(),
    elixirs: {},
    work: oldWork(old.seenAt),
    hunt: { ...newHunt(id, floor, locked), home }
  };
}
function splitPieces(stacks, owned) {
  const bag = emptyStacks();
  stacks.forEach((tiers, part) => {
    const fitting = SLOTS.flatMap((slot, i) => slot.part === part ? [i] : []);
    const mine = fitting.filter((kind) => owned.includes(SLOTS[kind].cls));
    const heirs = mine.length ? mine : fitting.slice(0, 1);
    tiers.forEach((count, tier) => heirs.forEach((kind, i) => {
      bag[kind][tier] += Math.floor(count / heirs.length) + (i < count % heirs.length ? 1 : 0);
    }));
  });
  return bag;
}
function rankFor2(tier) {
  const rank = OLD_LEVEL_POWER.findIndex((power) => power * TIERS[tier].power >= OLD_POWER[tier]);
  return rank < 0 ? OLD_LEVEL_POWER.length - 1 : rank;
}
var kindFor = (slot, tier) => kindOf(slot, rankFor2(tier));
function withLevels(stacks) {
  const bag = emptyItems();
  stacks.forEach((tiers, slot) => tiers.forEach((count, tier) => {
    bag[kindFor(slot, tier)][tier] += count;
  }));
  return bag;
}
function fromVersion4(old) {
  const heroes = old.heroes.map((hero) => ({
    ...hero,
    gear: Object.fromEntries(Object.entries(hero.gear).map(([slot, tier]) => [slot, { kind: kindFor(Number(slot), tier), tier }]))
  }));
  const forge2 = old.work.queues.forge.map((order2) => ({ ...order2, kind: kindOf(order2.kind, 0) }));
  const { life: _life, ...hunt } = old.hunt;
  const chest = old.chest && { ...old.chest, items: withLevels(old.chest.items), made: withLevels(old.chest.made) };
  return {
    ...old,
    version: 5,
    heroes,
    bag: withLevels(old.bag),
    chest,
    hunt: { ...hunt, wave: 0, vitals: [] },
    work: { ...old.work, queues: { ...old.work.queues, forge: forge2 } }
  };
}
function fromVersion5(old) {
  const heroes = old.heroes.map((hero) => ({
    ...hero,
    wand: { skill: null, charges: 0 },
    skills: hero.cls === "warrior" ? { ...hero.skills, resistance: { level: STARTING_SKILL, points: 0 } } : hero.skills
  }));
  const chest = old.chest && { wands: {}, ...old.chest };
  return { ...old, version: 6, heroes, chest, wands: Object.fromEntries(CLASS_IDS.map((cls) => [cls, [0, 0, 0]])), hunt: { ...old.hunt, wave: 0, vitals: [] } };
}
function fromVersion6(old) {
  const renamed = (id) => id === "light" ? "ice" : id;
  const heroes = old.heroes.map((hero) => {
    if (hero.cls === "archer") return withHoly(hero);
    if (hero.cls !== "druid") return hero;
    return { ...hero, skills: iceForLight(hero.skills), focus: renamed(hero.focus), wand: { ...hero.wand, skill: renamed(hero.wand.skill) } };
  });
  const gained = old.chest?.skills.druid;
  const chest = gained ? { ...old.chest, skills: { ...old.chest.skills, druid: iceForLight(gained) } } : old.chest;
  return { ...old, version: 7, heroes, chest };
}
var iceForLight = ({ light, ...skills }) => light === void 0 ? skills : { ice: light, ...skills };
var withHoly = (hero) => hero.skills.holy ? hero : { ...hero, skills: { ...hero.skills, holy: { level: STARTING_SKILL, points: 0 } }, focus: "bow" };
var COMPANIONS = { weapon: ["ring"], helmet: ["boots"], armor: ["legs", "charm"] };
var OLD_SLOTS = 22;
function companionsOf(slot) {
  const { cls } = SLOTS[slot];
  const place = ["weapon", "off", "helmet", "armor"].find((at) => slotAt(cls, at) === slot);
  const off = slotAt(cls, "off");
  const born = place === "off" ? [slotAt(cls, "charm")] : COMPANIONS[place].filter((at) => at !== "charm" || cls !== "warrior").map((at) => slotAt(cls, at));
  return place === "weapon" && off !== null && SLOTS[off].part === ORB ? [...born, off] : born;
}
var movedTo = (slot, kind) => kindOf(slot, rankOf(kind));
var padded = (stacks) => PIECES.map((_, kind) => [...stacks[kind] ?? TIERS.map(() => 0)]);
function fromVersion7(old) {
  const bag = padded(old.bag);
  const heroes = old.heroes.map((hero) => {
    const gear = { ...hero.gear };
    for (const [slot, worn] of Object.entries(hero.gear)) {
      if (Number(slot) < OLD_SLOTS) for (const born of companionsOf(Number(slot))) gear[born] = { kind: movedTo(born, worn.kind), tier: worn.tier };
    }
    return { ...hero, gear };
  });
  old.bag.slice(0, kindOf(OLD_SLOTS, 0)).forEach((tiers, kind) => tiers.forEach((count, tier) => {
    if (count) for (const born of companionsOf(slotOf(kind))) bag[movedTo(born, kind)][tier] += count;
  }));
  const forge2 = old.work.queues.forge.flatMap((order2) => [order2, ...companionsOf(PIECES[order2.kind].slot).map((born) => ({ ...order2, kind: movedTo(born, order2.kind) }))]);
  const chest = old.chest && { ...old.chest, items: padded(old.chest.items), made: padded(old.chest.made) };
  const work = { ...old.work, queues: { ...old.work.queues, forge: forge2 }, elapsed: { ...old.work.elapsed, forge: 0 } };
  return { ...old, version: 8, heroes, bag, chest, work };
}
function fromVersion8(old) {
  const heroes = old.heroes.map((hero) => ({ ...hero, abilities: [...startingAbilities(hero.cls)] }));
  return { ...old, version: 9, heroes, hunt: { ...old.hunt, wave: 0, vitals: [] } };
}
function fromVersion9(old) {
  const wands = noWands();
  const heroes = old.heroes.map(({ wand, ...hero }) => {
    const known = CLASSES[hero.cls].skills.slice();
    const skills = Object.fromEntries(known.map((id) => [id, hero.skills[id] ?? { level: hero.skills[known[0]].level, points: 0 }]));
    const used = hero.cls === "warrior" ? "attack" : wand.skill ?? hero.focus ?? known[0];
    wands[used] = old.wands[hero.cls];
    return { ...hero, skills, focus: hero.cls === "warrior" ? null : hero.focus, wand: wand.skill && used, charges: wand.charges ? { [used]: wand.charges } : {} };
  });
  return { ...old, version: 10, heroes, wands };
}
var OLD_MATERIALS = { hide: "leather", chitin: "gem", iron: "metal", fang: "bone" };
function fromVersion10(old) {
  const level = Math.max(...old.heroes.map((hero) => hero.level));
  const rank = ITEM_LEVELS.findLastIndex((needed) => needed <= level);
  const converted = (stock) => Object.fromEntries(Object.entries(stock).map(([id, count]) => [OLD_MATERIALS[id] ? materialOf(OLD_MATERIALS[id], rank) : id, count]));
  const chest = old.chest && { ...old.chest, materials: converted(old.chest.materials) };
  return { ...old, version: 11, materials: { ...noMaterials(), ...converted(old.materials) }, chest };
}
function fromVersion11(old) {
  const open = HUNTS.filter((hunt2) => hunt2.level <= bestLevel(old) || hunt2.id === old.hunt.id);
  const cleared = Object.fromEntries(open.map((hunt2) => {
    const beaten = Array.from({ length: FLOORS }, (_, i) => powerOn(hunt2, i + 1)).filter((power) => power <= old.record).length;
    return [hunt2.id, beaten === FLOORS ? FLOORS : Math.max(0, beaten - 1)];
  }));
  const here = huntById(old.hunt.id);
  const top = openFloor({ cleared }, here.id);
  const nearest = (was) => Array.from({ length: top }, (_, i) => i + 1).reduce((best, floor2) => Math.abs(powerOn(here, floor2) - was) < Math.abs(powerOn(here, best) - was) ? floor2 : best);
  const floor = nearest(old.hunt.floor);
  const hunt = { ...old.hunt, floor, home: nearest(old.hunt.home), wave: 0, vitals: [], challenge: false };
  const chest = old.chest && { ...old.chest, keys: {}, slain: 0, essence: 0, floorFrom: floor, floorTo: floor };
  return { ...old, version: 12, hunt, cleared, keys: {}, slain: {}, chest };
}
function fromVersion12(old) {
  const chest = old.chest && { ...old.chest, items: padded(old.chest.items), made: padded(old.chest.made) };
  return { ...old, version: 13, bag: padded(old.bag), materials: { ...noMaterials(), ...old.materials }, chest };
}
var OLD_AMOUNTS = [[4], [6, 4], [13, 10, 9], [42, 32, 26, 20], [330, 260, 220, 180, 150], [3300, 2600, 2200, 1900, 1600, 1400]];
function oldRecipe(kind, tier) {
  const { cls, slot } = PIECES[kind];
  const place = placeOf(slot);
  const amounts = OLD_AMOUNTS[tier], others = amounts.length - 1;
  const spread = ((PLACE_IDS.indexOf(place) * 3 + CLASS_IDS.indexOf(cls)) % PLACE_IDS.length + 0.5) / PLACE_IDS.length;
  const families = familiesOf(cls, place);
  return Object.fromEntries(amounts.map((need, i) => [materialOf(families[i], i ? Math.floor(rankOf(kind) * (others - i + spread) / others) : rankOf(kind)), need]));
}
function fromVersion13(old) {
  const forge2 = old.work.queues.forge.map((order2) => ({ ...order2, paid: oldRecipe(order2.kind, order2.tier) }));
  return { ...old, version: 14, work: { ...old.work, queues: { ...old.work.queues, forge: forge2 } } };
}
var oldElixirGold = (grade) => Math.round(350 * mob(grade * 10).gold);
function fromVersion14(old) {
  const alchemy = old.work.queues.alchemy.map((order2) => ({ ...order2, paidGold: oldElixirGold(order2.grade) }));
  return {
    ...old,
    version: 15,
    autoElixir: true,
    potions: {},
    materials: { ...noMaterials(), ...old.materials },
    heroes: old.heroes.map((hero) => ({ ...hero, buffs: {}, autoPotions: false })),
    chest: old.chest && { ...old.chest, potions: 0 },
    work: { ...old.work, queues: { ...old.work.queues, alchemy } }
  };
}
var fromVersion15 = (old) => ({ ...old, version: 16, refined: [] });
function fromVersion16(old) {
  const bag = old.bag.map((tiers) => [...tiers]);
  const refined2 = [...old.refined];
  const heroes = old.heroes.map((hero) => {
    const gear = { ...hero.gear };
    for (const [slot, worn] of Object.entries(gear)) {
      if (PIECES[worn.kind].level <= hero.level) continue;
      if (worn.plus) refined2.push({ kind: worn.kind, tier: worn.tier, plus: worn.plus });
      else bag[worn.kind][worn.tier]++;
      delete gear[Number(slot)];
    }
    return { ...hero, gear };
  });
  return { ...old, version: 17, heroes, bag, refined: refined2 };
}
var fromVersion17 = (old) => ({
  ...old,
  version: 18,
  pity: ITEM_LEVELS.map((_, rank) => old.pity.map((points) => rank ? 0 : points))
});
var fromVersion18 = (old) => ({
  ...old,
  version: 19,
  souls: {},
  beaten: {},
  lordCalls: {},
  materials: { ...noMaterials(), ...old.materials }
});
var fromVersion19 = (old) => ({
  ...old,
  version: 20,
  firstWins: {},
  chest: old.chest && { ...old.chest, wandsWon: {} }
});
var fromVersion20 = (old) => ({ ...old, version: 21, buildings: newBuildings(), brewSeed: brewSeedOf(old.seed) });
function fromVersion21(old) {
  const { queues, elapsed, skills, clock: clock2 } = old.work;
  const bag = old.bag.map((tiers) => [...tiers]);
  const forge2 = { ...skills.forge };
  for (const { kind, tier, count } of queues.forge) {
    bag[kind][tier] += count;
    learn(forge2, PIECE_RECIPES[tier].points * count);
  }
  const { made: _made, ...chest } = old.chest ?? {};
  return { ...old, version: 22, bag, chest: old.chest && chest, work: { queue: queues.alchemy, elapsed: elapsed.alchemy, skills: { ...skills, forge: forge2 }, clock: clock2 } };
}
function fromVersion22(old) {
  const { capped: _capped, ...chest } = old.chest ?? {};
  return { ...old, version: 23, chest: old.chest && { ...chest, rested: false } };
}
var fromVersion23 = (old) => ({ ...old, version: 24, bossChests: [], chest: old.chest && { ...old.chest, chests: [] } });
var fromVersion25 = (old) => ({
  ...old,
  version: 26,
  buildings: Object.fromEntries(Object.entries(old.buildings).map(([id, level]) => [id, Math.max(0, level - 1)]))
});
var STEPS2 = { 1: fromVersion1, 2: fromVersion2, 3: fromVersion3, 4: fromVersion4, 5: fromVersion5, 6: fromVersion6, 7: fromVersion7, 8: fromVersion8, 9: fromVersion9, 10: fromVersion10, 11: fromVersion11, 12: fromVersion12, 13: fromVersion13, 14: fromVersion14, 15: fromVersion15, 16: fromVersion16, 17: fromVersion17, 18: fromVersion18, 19: fromVersion19, 20: fromVersion20, 21: fromVersion21, 22: fromVersion22, 23: fromVersion23, 24: fromVersion24, 25: fromVersion25 };
function fromVersion24(old) {
  const state = { ...old, version: STATE_VERSION, heroes: [...old.heroes] };
  const owned = new Set(state.heroes.map((hero) => hero.cls));
  for (const cls of CLASS_IDS) if (!owned.has(cls)) addHero(state, cls);
  return state;
}
function upgrade(saved) {
  let state = saved;
  while (STEPS2[state.version]) state = STEPS2[state.version](state);
  return state;
}

// shared/view.ts
function toView(state) {
  const { seed: _seed, brewSeed: _brewSeed, requests: _requests, bossChests, ...visible } = state;
  return { ...visible, bossChests: bossChests.map(closed) };
}

// server/src/services/gameService.ts
var REMEMBERED_REQUESTS = 50;
var MAX_SEED = 2 ** 32;
var clock = Date.now;
function load(userId) {
  const row = getDb().prepare("SELECT state_json FROM games WHERE user_id = ?").get(userId);
  return row ? upgrade(JSON.parse(row.state_json)) : null;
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
function assertNameFree(userId, name) {
  const taken = getDb().prepare("SELECT json_extract(state_json, '$.ruler.name') AS name FROM games WHERE user_id <> ?").all(userId);
  const wanted = name.toLocaleLowerCase("pt-BR");
  if (taken.some((other) => other.name?.toLocaleLowerCase("pt-BR") === wanted)) throw new RuleError("name", "Esse nome j\xE1 est\xE1 em uso.");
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
function startGame(userId, requestId, look, name) {
  return transact(() => {
    const now = clock();
    const existing = load(userId);
    if (existing && !existing.requests.includes(requestId)) throw new RuleError("started", "Voc\xEA j\xE1 come\xE7ou o seu jogo.");
    const state = existing ?? newKingdom(now, randomInt(MAX_SEED), newRuler(look, name));
    if (!existing) {
      assertNameFree(userId, state.ruler.name);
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
    if (!state) throw new RuleError("start", "Escolha quem governa o reino.");
    const report = advance(state, now);
    const crowned = Boolean(state.ruler);
    let result;
    if (!state.requests.includes(requestId)) {
      result = action(state, now);
      remember(state, requestId);
    }
    if (!crowned && state.ruler) assertNameFree(userId, state.ruler.name);
    save(userId, state);
    return { ok: true, now, game: toView(state), result, report };
  });
}

// server/src/routes/game.ts
var actions = {
  ruler: (state, { look, name }) => crown(state, look, name),
  team: (state, { team }, now) => setTeam(state, team, now),
  order: (state, { order: heroes }, now) => setOrder(state, heroes, now),
  tally: (state) => {
    delete state.tally;
  },
  focus: (state, { cls, skill }) => setFocus(state, cls, skill),
  ability: (state, { cls, slot, ability }) => setAbility(state, cls, slot, ability),
  hunt: (state, { id, floor, locked }, now) => setHunt(state, id, floor, locked, now),
  boss: (state, { id }, now) => challengeBoss(state, id, now),
  summon: (state, { boss, difficulty }, now) => summonBoss(state, boss, difficulty, now),
  train: (state, _body, now) => startTraining(state, now),
  equip: (state, { best, cls, kind, tier, plus }) => best === true ? equipBest(state) : equip(state, cls, kind, tier, plus),
  unequip: (state, { cls, slot }) => unequip(state, cls, slot),
  forge: (state, { kind, tier, count }) => forge(state, { kind, tier, count }),
  // Só os campos conhecidos entram na fila, que fica gravada no save.
  brew: (state, { grade, potion, count }) => order(state, potion === void 0 ? { grade, count } : { potion, count }),
  drink: (state, { cls, potion }) => drinkPotion(state, cls, potion),
  auto: (state, { cls, on }) => setAutoPotions(state, cls, on),
  elixir: (state, { on }) => setAutoElixir(state, on),
  cancel: (state, { index, grade, potion }) => cancelOrder(state, index, potion === void 0 ? { grade, count: 1 } : { potion, count: 1 }),
  buy: (state, { skill, size, count }) => buyWand(state, skill, size, count),
  wand: (state, { cls, skill }) => setWand(state, cls, skill),
  sell: confirmed((state, { kind, tier, count, plus }) => sell(state, kind, tier, count, plus)),
  melt: confirmed((state, { kind, tier, count, plus }) => melt(state, kind, tier, count, plus)),
  fuse: confirmed((state, { kind, tier, boost, all }) => fuse(state, kind, tier, boost, all === true)),
  refine: (state, { cls, slot }) => refine(state, cls, slot),
  build: (state, { id, from, confirm }) => {
    if (from >= CONFIRM_BUILDING && confirm !== true) throw new HttpError(409, "Esta obra \xE9 cara. Confirme para continuar.", { code: "confirm" });
    build(state, id, from);
  },
  open: (state, { from, level, all }) => openChests(state, { from, level, all }),
  chest: (state) => {
    state.chest = null;
  }
};
function confirmed(action) {
  return (state, body, now) => {
    if ((body.tier >= CONFIRM_TIER || body.plus > 0) && body.confirm !== true) {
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
  const { look, name } = req.body;
  res.json(startGame(req.user.id, requestIdOf(req), look, name));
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
  const file = path4.join(config.publicDir, name);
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
  const cacheControl = config.isDev ? "no-cache" : "public, max-age=86400";
  if (config.isDev) {
    app2.use((req, res, next) => {
      res.setHeader("Cache-Control", cacheControl);
      next();
    });
  }
  app2.use(gzipAssets(config.publicDir, cacheControl));
  app2.use(express.static(config.publicDir, { index: false, maxAge: config.isDev ? 0 : "1d" }));
  app2.get("/antigo", (_req, res, next) => sendPage("index.html", res, next));
  app2.get("/novo", (_req, res) => res.redirect("/"));
  app2.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) return next();
    sendPage("novo.html", res, next);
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
