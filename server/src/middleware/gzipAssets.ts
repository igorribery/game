import { readFile, stat } from "fs/promises";
import path from "path";
import { gzipSync } from "zlib";
import type { RequestHandler } from "express";

const TYPES: Record<string, string> = {
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
};

/** Manda JS e CSS compactados. Cada arquivo é compactado uma vez e refeito quando muda. */
export function gzipAssets(root: string, cacheControl: string): RequestHandler {
  const packed = new Map<string, { stamp: string; body: Buffer }>();

  return async (req, res, next) => {
    const type = TYPES[path.extname(req.path)];
    const file = path.join(root, req.path);
    const asks = req.method === "GET" || req.method === "HEAD";
    if (!type || !asks || !file.startsWith(root + path.sep) || !req.acceptsEncodings("gzip")) return next();
    try {
      const info = await stat(file);
      const stamp = `${info.size}-${Math.trunc(info.mtimeMs)}`;
      let hit = packed.get(file);
      if (hit?.stamp !== stamp) {
        hit = { stamp, body: gzipSync(await readFile(file)) };
        packed.set(file, hit);
      }
      res.set({ "Content-Type": type, "Content-Encoding": "gzip", "Cache-Control": cacheControl, ETag: `W/"gz-${stamp}"`, Vary: "Accept-Encoding" });
      res.send(hit.body);
    } catch {
      next(); // arquivo que não existe: o resto do servidor responde
    }
  };
}
