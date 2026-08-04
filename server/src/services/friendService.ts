import { getDb } from "../db/database.js";
import { HttpError } from "../utils/errors.js";

interface FriendRow {
  id: number;
  user_id: number;
  friend_character_id: number;
  created_at: string;
}

interface CharacterFriendRow {
  id: number;
  name: string;
  class_id: string;
  level: number;
  zone_id: string;
  last_played_at: string;
  user_id: number;
}

export function listFriends(userId: number) {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT f.id, f.friend_character_id, f.created_at,
              c.name, c.class_id, c.level, c.zone_id, c.last_played_at, c.user_id
       FROM friends f
       JOIN characters c ON c.id = f.friend_character_id
       WHERE f.user_id = ?
       ORDER BY c.last_played_at DESC`
    )
    .all(userId) as (FriendRow & CharacterFriendRow)[];

  return rows.map((r) => ({
    id: r.id,
    characterId: r.friend_character_id,
    name: r.name,
    classId: r.class_id,
    level: r.level,
    zoneId: r.zone_id,
    lastPlayedAt: r.last_played_at,
    ownerUserId: r.user_id,
    createdAt: r.created_at,
  }));
}

export function addFriend(userId: number, characterName: string) {
  const db = getDb();

  // Busca o personagem pelo nome (global, qualquer conta)
  const charRow = db
    .prepare(
      `SELECT id, user_id, name, class_id, level
       FROM characters
       WHERE name = ? COLLATE NOCASE
       ORDER BY last_played_at DESC
       LIMIT 1`
    )
    .get(characterName) as
    | { id: number; user_id: number; name: string; class_id: string; level: number }
    | undefined;

  if (!charRow) {
    throw new HttpError(404, "Personagem não encontrado");
  }

  // Não pode adicionar a si mesmo (personagem da própria conta)
  if (charRow.user_id === userId) {
    throw new HttpError(400, "Não pode adicionar personagem da própria conta como amigo");
  }

  // Tenta inserir; se já existe (UNIQUE), ignora
  const result = db
    .prepare(
      `INSERT OR IGNORE INTO friends (user_id, friend_character_id)
       VALUES (?, ?)`
    )
    .run(userId, charRow.id);

  if (result.changes === 0) {
    throw new HttpError(409, "Já é seu amigo");
  }

  return {
    id: Number(result.lastInsertRowid),
    characterId: charRow.id,
    name: charRow.name,
    classId: charRow.class_id,
    level: charRow.level,
  };
}

export function removeFriend(userId: number, friendCharacterId: number) {
  const db = getDb();
  const result = db
    .prepare(
      `DELETE FROM friends
       WHERE user_id = ? AND friend_character_id = ?`
    )
    .run(userId, friendCharacterId);

  if (result.changes === 0) {
    throw new HttpError(404, "Amigo não encontrado");
  }

  return { ok: true };
}

export function isFriend(userId: number, characterId: number): boolean {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT id FROM friends
       WHERE user_id = ? AND friend_character_id = ?`
    )
    .get(userId, characterId);
  return !!row;
}
