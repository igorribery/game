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
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1e3,
    max: 40,
    standardHeaders: true,
    legacyHeaders: false,
    message: { ok: false, error: "Muitas tentativas. Aguarde um pouco." }
  });
  const apiLimiter = rateLimit({
    windowMs: 60 * 1e3,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false
  });
  app2.use("/api", apiLimiter);
  app2.use("/api/health", health_default);
  app2.use("/api/auth", authLimiter, auth_default);
  app2.use("/api/characters", characters_default);
  app2.use("/api/friends", friends_default);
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
  app2.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) return next();
    const file = path3.join(config.publicDir, "index.html");
    if (config.isDev) {
      fs2.readFile(file, "utf8", (err, data) => {
        if (err) return next(err);
        res.type("html").send(injectLiveReload(data));
      });
      return;
    }
    res.sendFile(file);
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
