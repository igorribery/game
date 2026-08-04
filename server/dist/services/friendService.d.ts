export declare function listFriends(userId: number): {
    id: number;
    characterId: number;
    name: string;
    classId: string;
    level: number;
    zoneId: string;
    lastPlayedAt: string;
    ownerUserId: number;
    createdAt: string;
}[];
export declare function addFriend(userId: number, characterName: string): {
    id: number;
    characterId: number;
    name: string;
    classId: string;
    level: number;
};
export declare function removeFriend(userId: number, friendCharacterId: number): {
    ok: boolean;
};
export declare function isFriend(userId: number, characterId: number): boolean;
