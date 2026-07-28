import type { AuthUser } from "../types/auth.js";
export declare function registerUser({ email, username, password, }: {
    email: string;
    username: string;
    password: string;
}): {
    user: AuthUser;
    token: string;
};
export declare function loginUser({ login, password, }: {
    login: string;
    password: string;
}): {
    user: AuthUser;
    token: string;
};
export declare function getUserById(id: number): AuthUser | undefined;
