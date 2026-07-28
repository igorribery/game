import bcrypt from "bcryptjs";
import { getDb } from "../db/database.js";
import { HttpError } from "../utils/errors.js";
import { signToken } from "../middleware/auth.js";
const SALT_ROUNDS = 10;
export function registerUser({ email, username, password, }) {
    const db = getDb();
    const exists = db
        .prepare(`SELECT id FROM users
       WHERE email = ? COLLATE NOCASE OR username = ? COLLATE NOCASE`)
        .get(email, username);
    if (exists) {
        throw new HttpError(409, "Email ou username já cadastrado");
    }
    const password_hash = bcrypt.hashSync(password, SALT_ROUNDS);
    const result = db
        .prepare(`INSERT INTO users (email, username, password_hash)
       VALUES (?, ?, ?)`)
        .run(email, username, password_hash);
    const user = db
        .prepare(`SELECT id, email, username, created_at FROM users WHERE id = ?`)
        .get(result.lastInsertRowid);
    const token = signToken(user);
    return { user, token };
}
export function loginUser({ login, password, }) {
    const db = getDb();
    const isEmail = login.includes("@");
    const user = db
        .prepare(isEmail
        ? `SELECT * FROM users WHERE email = ? COLLATE NOCASE`
        : `SELECT * FROM users WHERE username = ? COLLATE NOCASE`)
        .get(login);
    if (!user)
        throw new HttpError(401, "Credenciais inválidas");
    const ok = bcrypt.compareSync(password, user.password_hash);
    if (!ok)
        throw new HttpError(401, "Credenciais inválidas");
    db.prepare(`UPDATE users SET last_login_at = datetime('now'), updated_at = datetime('now')
     WHERE id = ?`).run(user.id);
    const safe = {
        id: user.id,
        email: user.email,
        username: user.username,
        created_at: user.created_at,
        last_login_at: user.last_login_at,
    };
    return { user: safe, token: signToken(safe) };
}
export function getUserById(id) {
    return getDb()
        .prepare(`SELECT id, email, username, created_at, last_login_at
       FROM users WHERE id = ?`)
        .get(id);
}
//# sourceMappingURL=userService.js.map