-- Ashoria schema v1
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT    NOT NULL COLLATE NOCASE,
  username      TEXT    NOT NULL COLLATE NOCASE,
  password_hash TEXT    NOT NULL,
  created_at    TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT    NOT NULL DEFAULT (datetime('now')),
  last_login_at TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username ON users(username);

CREATE TABLE IF NOT EXISTS characters (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id        INTEGER NOT NULL,
  name           TEXT    NOT NULL COLLATE NOCASE,
  class_id       TEXT    NOT NULL,
  level          INTEGER NOT NULL DEFAULT 1,
  -- snapshot rápido para listagem
  gold           INTEGER NOT NULL DEFAULT 0,
  kills          INTEGER NOT NULL DEFAULT 0,
  zone_id        TEXT    NOT NULL DEFAULT 'forest',
  -- estado completo do jogo (JSON)
  state_json     TEXT    NOT NULL,
  created_at     TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at     TEXT    NOT NULL DEFAULT (datetime('now')),
  last_played_at TEXT    NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_characters_user_name
  ON characters(user_id, name);

CREATE INDEX IF NOT EXISTS idx_characters_user
  ON characters(user_id);

-- Sessões opcionais / auditoria futura
CREATE TABLE IF NOT EXISTS sessions (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL,
  token_jti  TEXT    NOT NULL UNIQUE,
  expires_at TEXT    NOT NULL,
  created_at TEXT    NOT NULL DEFAULT (datetime('now')),
  revoked_at TEXT,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

-- v2: friends
CREATE TABLE IF NOT EXISTS friends (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id             INTEGER NOT NULL,
  friend_character_id INTEGER NOT NULL,
  created_at          TEXT    NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id)             REFERENCES users(id)      ON DELETE CASCADE,
  FOREIGN KEY (friend_character_id) REFERENCES characters(id) ON DELETE CASCADE,
  UNIQUE(user_id, friend_character_id)
);
CREATE INDEX IF NOT EXISTS idx_friends_user ON friends(user_id);

-- Novo Ashoria: um jogo por conta
CREATE TABLE IF NOT EXISTS games (
  user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  version    INTEGER NOT NULL,
  state_json TEXT    NOT NULL,
  record     INTEGER NOT NULL,
  seen_at    INTEGER NOT NULL,
  created_at TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT    NOT NULL DEFAULT (datetime('now'))
);
