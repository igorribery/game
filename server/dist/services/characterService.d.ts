import type { ClassId } from "../utils/validate.js";
/** Estado inicial — level 1 (Tibia), set completo, stamina 12h */
export declare function buildInitialState(classId: ClassId | string, name: string): {
    name: string;
    classId: string;
    level: number;
    xp: number;
    gold: number;
    hp: number | null;
    mana: number | null;
    inventory: unknown[];
    depot: unknown[];
    equipment: {
        helmet: null;
        armor: null;
        legs: null;
        boots: null;
        amulet: null;
        ring: null;
        weapon: Record<string, unknown>;
        shield: null;
    };
    fighting: {
        [x: string]: number;
    };
    skillProgress: {
        melee: number;
        distance: number;
        sword: number;
        axe: number;
        club: number;
        shielding: number;
        magic: number;
    };
    spellCds: Record<string, number>;
    potionCds: Record<string, number>;
    potionCdUntil: number;
    combatSetup: {
        heal: (string | null)[];
        healPct: number[];
        mana: string | null;
        manaPct: number;
        attack: (string | null)[];
        attackWhen: string[];
        arrow: string | null;
    };
    kills: number;
    location: string;
    currentHuntId: string | null;
    autoBattle: boolean;
    battleSpeed: number;
    buffs: {
        atk: number;
        def: number;
        turns: number;
    };
    stamina: number;
    staminaMax: number;
    staminaUpdatedAt: number;
    activity: string;
};
export declare function listCharacters(userId: number): {
    id: number;
    name: string;
    classId: string;
    level: number;
    gold: number;
    kills: number;
    zoneId: string;
    createdAt: string;
    lastPlayedAt: string;
}[];
export declare function getCharacter(userId: number, characterId: number): {
    id: number;
    userId: number;
    name: string;
    classId: string;
    level: number;
    gold: number;
    kills: number;
    zoneId: string;
    createdAt: string;
    updatedAt: string;
    lastPlayedAt: string;
    state: Record<string, unknown>;
    zoneKills: number;
};
export declare function createCharacter(userId: number, { name, classId }: {
    name: string;
    classId: ClassId;
}): {
    id: number;
    userId: number;
    name: string;
    classId: string;
    level: number;
    gold: number;
    kills: number;
    zoneId: string;
    createdAt: string;
    updatedAt: string;
    lastPlayedAt: string;
    state: Record<string, unknown>;
    zoneKills: number;
};
export declare function saveCharacter(userId: number, characterId: number, payload: {
    player?: Record<string, unknown>;
}): {
    id: number;
    userId: number;
    name: string;
    classId: string;
    level: number;
    gold: number;
    kills: number;
    zoneId: string;
    createdAt: string;
    updatedAt: string;
    lastPlayedAt: string;
    state: Record<string, unknown>;
    zoneKills: number;
};
export declare function deleteCharacter(userId: number, characterId: number): {
    ok: boolean;
};
export declare function touchPlayed(userId: number, characterId: number): void;
