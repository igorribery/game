import type { NextFunction, Request, Response } from "express";
import type { AuthUser } from "../types/auth.js";
export declare function signToken(user: AuthUser): string;
export declare function requireAuth(req: Request, _res: Response, next: NextFunction): void;
