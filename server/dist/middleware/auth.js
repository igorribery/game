import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { HttpError } from "../utils/errors.js";
import { getDb } from "../db/database.js";
export function signToken(user) {
    return jwt.sign({
        sub: user.id,
        username: user.username,
        email: user.email,
    }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}
export function requireAuth(req, _res, next) {
    const header = req.headers.authorization || "";
    const [, token] = header.split(" ");
    if (!token) {
        next(new HttpError(401, "Não autenticado"));
        return;
    }
    try {
        const payload = jwt.verify(token, config.jwtSecret);
        const user = getDb()
            .prepare(`SELECT id, email, username, created_at, last_login_at
         FROM users WHERE id = ?`)
            .get(payload.sub);
        if (!user) {
            next(new HttpError(401, "Usuário não encontrado"));
            return;
        }
        req.user = user;
        req.tokenPayload = payload;
        next();
    }
    catch {
        next(new HttpError(401, "Token inválido ou expirado"));
    }
}
//# sourceMappingURL=auth.js.map