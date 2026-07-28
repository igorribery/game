import { getDb } from "../db/database.js";
import { config } from "../config.js";
import { HttpError } from "../utils/errors.js";
/** Estado inicial — level 1 (Tibia), set completo, stamina 12h */
export function buildInitialState(classId, name) {
    const starts = {
        warrior: {
            melee: 10,
            distance: 10,
            sword: 10,
            axe: 10,
            club: 10,
            shielding: 10,
            magic: 0,
        },
        mage: {
            melee: 10,
            distance: 10,
            sword: 10,
            axe: 10,
            club: 10,
            shielding: 10,
            magic: 0,
        },
        druid: {
            melee: 10,
            distance: 10,
            sword: 10,
            axe: 10,
            club: 10,
            shielding: 10,
            magic: 0,
        },
        paladin: {
            melee: 10,
            distance: 10,
            sword: 10,
            axe: 10,
            club: 10,
            shielding: 10,
            magic: 0,
        },
    };
    const STAMINA_MAX = 12 * 60;
    const emptyProg = {
        melee: 0,
        distance: 0,
        sword: 0,
        axe: 0,
        club: 0,
        shielding: 0,
        magic: 0,
    };
    const uid = `start_${classId}_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
    const starterWeapons = {
        warrior: {
            uid,
            name: "Sword",
            icon: "🗡️",
            slot: "weapon",
            weaponType: "sword",
            rarity: "common",
            level: 0,
            stats: { atk: 14 },
            sell: 8,
            weight: 35,
            catalogId: "sword",
            type: "equipment",
        },
        paladin: {
            uid,
            name: "Bow",
            icon: "🏹",
            slot: "weapon",
            weaponType: "distance",
            rarity: "common",
            level: 0,
            stats: { atk: 18 },
            sell: 15,
            weight: 31,
            catalogId: "bow",
            type: "equipment",
        },
        mage: {
            uid,
            name: "Wand Ember",
            icon: "🪄",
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
            type: "equipment",
        },
        druid: {
            uid,
            name: "Rod Frost",
            icon: "🌿",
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
            type: "equipment",
        },
    };
    const weapon = starterWeapons[classId] || starterWeapons.warrior;
    const attack0 = classId === "mage"
        ? "spell:mag_atk_0"
        : classId === "druid"
            ? "spell:dru_atk_0"
            : classId === "paladin"
                ? "spell:pal_atk_0"
                : "spell:war_atk_0";
    // Mage/druid/paladin: poção até Lv.8 (exura). Knight: Wound Cleansing.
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
            shield: null,
        },
        fighting: { ...(starts[classId] || starts.warrior) },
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
            arrow: classId === "paladin" ? "arrow_0" : null,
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
        activity: "idle",
    };
}
function parseState(row) {
    let state;
    try {
        state = JSON.parse(row.state_json);
    }
    catch {
        throw new HttpError(500, "Save corrompido");
    }
    // coluna gold é fonte da verdade se estiver maior (edits admin / scripts)
    const colGold = Math.max(0, Math.floor(Number(row.gold) || 0));
    const stateGold = Math.max(0, Math.floor(Number(state.gold) || 0));
    if (colGold > stateGold) {
        state.gold = colGold;
    }
    else if (stateGold > colGold) {
        // state mais rico: mantém (cliente salva os dois juntos em condições normais)
        state.gold = stateGold;
    }
    else {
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
        zoneKills: state.instanceKills ??
            state.zoneKills ??
            0,
    };
}
export function listCharacters(userId) {
    const rows = getDb()
        .prepare(`SELECT id, user_id, name, class_id, level, gold, kills, zone_id,
              created_at, updated_at, last_played_at, state_json
       FROM characters
       WHERE user_id = ?
       ORDER BY last_played_at DESC`)
        .all(userId);
    return rows.map((r) => ({
        id: r.id,
        name: r.name,
        classId: r.class_id,
        level: r.level,
        gold: r.gold,
        kills: r.kills,
        zoneId: r.zone_id,
        createdAt: r.created_at,
        lastPlayedAt: r.last_played_at,
    }));
}
export function getCharacter(userId, characterId) {
    const row = getDb()
        .prepare(`SELECT * FROM characters WHERE id = ? AND user_id = ?`)
        .get(characterId, userId);
    if (!row)
        throw new HttpError(404, "Personagem não encontrado");
    return parseState(row);
}
export function createCharacter(userId, { name, classId }) {
    const db = getDb();
    const countRow = db
        .prepare(`SELECT COUNT(*) AS c FROM characters WHERE user_id = ?`)
        .get(userId);
    if (countRow.c >= config.maxCharactersPerUser) {
        throw new HttpError(400, `Limite de ${config.maxCharactersPerUser} personagens por conta`);
    }
    const exists = db
        .prepare(`SELECT id FROM characters
       WHERE user_id = ? AND name = ? COLLATE NOCASE`)
        .get(userId, name);
    if (exists) {
        throw new HttpError(409, "Você já tem um personagem com esse nome");
    }
    const state = buildInitialState(classId, name);
    const state_json = JSON.stringify(state);
    try {
        const result = db
            .prepare(`INSERT INTO characters
         (user_id, name, class_id, level, gold, kills, zone_id, state_json)
         VALUES (?, ?, ?, 0, 50, 0, 'hub', ?)`)
            .run(userId, name, classId, state_json);
        return getCharacter(userId, Number(result.lastInsertRowid));
    }
    catch (err) {
        if (String(err.message).includes("UNIQUE")) {
            throw new HttpError(409, "Nome de personagem já usado nesta conta");
        }
        throw err;
    }
}
export function saveCharacter(userId, characterId, payload) {
    const db = getDb();
    const row = db
        .prepare(`SELECT id FROM characters WHERE id = ? AND user_id = ?`)
        .get(characterId, userId);
    if (!row)
        throw new HttpError(404, "Personagem não encontrado");
    const player = payload?.player;
    if (!player || typeof player !== "object") {
        throw new HttpError(400, "Payload inválido: player obrigatório");
    }
    const safePlayer = { ...player };
    safePlayer.buffs = { atk: 0, def: 0, turns: 0 };
    safePlayer.spellCds = {};
    if (safePlayer.location === "instance" && !safePlayer.currentHuntId) {
        safePlayer.location = "hub";
    }
    const level = Math.max(1, Math.min(2000, Number(safePlayer.level) || 1));
    const gold = Math.max(0, Math.floor(Number(safePlayer.gold) || 0));
    const kills = Math.max(0, Math.floor(Number(safePlayer.kills) || 0));
    const zoneId = safePlayer.location === "instance"
        ? String(safePlayer.currentHuntId || "instance").slice(0, 40)
        : "hub";
    const state_json = JSON.stringify(safePlayer);
    db.prepare(`UPDATE characters SET
       level = ?,
       gold = ?,
       kills = ?,
       zone_id = ?,
       state_json = ?,
       updated_at = datetime('now'),
       last_played_at = datetime('now')
     WHERE id = ? AND user_id = ?`).run(level, gold, kills, zoneId, state_json, characterId, userId);
    return getCharacter(userId, characterId);
}
export function deleteCharacter(userId, characterId) {
    const result = getDb()
        .prepare(`DELETE FROM characters WHERE id = ? AND user_id = ?`)
        .run(characterId, userId);
    if (result.changes === 0) {
        throw new HttpError(404, "Personagem não encontrado");
    }
    return { ok: true };
}
export function touchPlayed(userId, characterId) {
    getDb()
        .prepare(`UPDATE characters SET last_played_at = datetime('now')
       WHERE id = ? AND user_id = ?`)
        .run(characterId, userId);
}
//# sourceMappingURL=characterService.js.map