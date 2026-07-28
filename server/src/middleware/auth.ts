import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { HttpError } from "../utils/errors.js";
import { getDb } from "../db/database.js";
import type { AuthUser } from "../types/auth.js";

export function signToken(user: AuthUser): string {
  return jwt.sign(
    {
      sub: user.id,
      username: user.username,
      email: user.email,
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn as jwt.SignOptions["expiresIn"] }
  );
}

export function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const header = req.headers.authorization || "";
  const [, token] = header.split(" ");

  if (!token) {
    next(new HttpError(401, "Não autenticado"));
    return;
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret) as jwt.JwtPayload;
    const user = getDb()
      .prepare(
        `SELECT id, email, username, created_at, last_login_at
         FROM users WHERE id = ?`
      )
      .get(payload.sub) as AuthUser | undefined;

    if (!user) {
      next(new HttpError(401, "Usuário não encontrado"));
      return;
    }

    req.user = user;
    req.tokenPayload = payload;
    next();
  } catch {
    next(new HttpError(401, "Token inválido ou expirado"));
  }
}
