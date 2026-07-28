import type { JwtPayload } from "jsonwebtoken";
import type { AuthUser } from "./auth.js";

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      tokenPayload?: JwtPayload & { sub?: string | number };
    }
  }
}

export {};
