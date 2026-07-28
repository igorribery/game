export declare const VALID_CLASSES: readonly ["warrior", "mage", "druid", "paladin"];
export type ClassId = (typeof VALID_CLASSES)[number];
export declare function validateRegister(body: {
    email?: string;
    username?: string;
    password?: string;
}): {
    email: string;
    username: string;
    password: string;
};
export declare function validateLogin(body: {
    login?: string;
    password?: string;
}): {
    login: string;
    password: string;
};
export declare function validateCharacterCreate(body: {
    name?: string;
    classId?: string;
}): {
    name: string;
    classId: ClassId;
};
