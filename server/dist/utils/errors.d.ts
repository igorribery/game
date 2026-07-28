import type { NextFunction, Request, RequestHandler, Response } from "express";
export declare class HttpError extends Error {
    status: number;
    details: unknown;
    constructor(status: number, message: string, details?: unknown);
}
export declare function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => unknown): RequestHandler;
