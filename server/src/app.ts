import express from "express";
import type { NextFunction, Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import path from "path";
import fs from "fs";
import { config } from "./config.js";
import { HttpError } from "./utils/errors.js";
import { gzipAssets } from "./middleware/gzipAssets.js";

import healthRoutes from "./routes/health.js";
import authRoutes from "./routes/auth.js";
import characterRoutes from "./routes/characters.js";
import friendRoutes from "./routes/friends.js";
import gameRoutes from "./routes/game.js";
import marketRoutes from "./routes/market.js";
import rankingRoutes from "./routes/ranking.js";

/** Injeta script do livereload no HTML (só dev). */
function injectLiveReload(html: string): string {
  if (!config.isDev) return html;
  const port = Number(process.env.LIVERELOAD_PORT) || 35729;
  const snip = `
<script>
(function(){
  if (location.protocol === 'https:') return;
  var s = document.createElement('script');
  s.src = 'http://' + (location.hostname || 'localhost') + ':${port}/livereload.js?snipver=1';
  s.async = true;
  s.onerror = function(){ /* live reload offline — ok */ };
  document.head.appendChild(s);
})();
</script>`;
  if (html.includes("</body>")) return html.replace("</body>", `${snip}\n</body>`);
  return html + snip;
}

function sendPage(name: string, res: Response, next: NextFunction): void {
  const file = path.join(config.publicDir, name);
  if (!config.isDev) return res.sendFile(file);
  fs.readFile(file, "utf8", (err, data) => {
    if (err) return next(err);
    res.type("html").send(injectLiveReload(data));
  });
}

/** Monta a API e os arquivos estáticos, sem abrir porta. */
export function createApp(): express.Express {
  const app = express();

  app.use(
    helmet({
      contentSecurityPolicy: false,
    })
  );
  app.use(
    cors({
      origin: config.isDev ? true : false,
      credentials: true,
    })
  );
  app.use(express.json({ limit: "256kb" }));
  if (config.nodeEnv !== "test") app.use(morgan(config.isDev ? "dev" : "combined"));

  const skip = () => config.nodeEnv === "test";
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 40,
    standardHeaders: true,
    legacyHeaders: false,
    skip,
    message: { ok: false, error: "Muitas tentativas. Aguarde um pouco." },
  });

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    skip,
  });

  app.use("/api", apiLimiter);
  app.use("/api/health", healthRoutes);
  app.use("/api/auth", authLimiter, authRoutes);
  app.use("/api/characters", characterRoutes);
  app.use("/api/friends", friendRoutes);
  app.use("/api/game", gameRoutes);
  app.use("/api/market", marketRoutes);
  app.use("/api/ranking", rankingRoutes);

  // Dev: o navegador guarda, mas pergunta antes se mudou (CSS/JS novos aparecem na hora)
  const cacheControl = config.isDev ? "no-cache" : "public, max-age=86400";
  if (config.isDev) {
    app.use((req, res, next) => {
      res.setHeader("Cache-Control", cacheControl);
      next();
    });
  }

  app.use(gzipAssets(config.publicDir, cacheControl));
  app.use(express.static(config.publicDir, { index: false, maxAge: config.isDev ? 0 : "1d" }));

  // O jogo novo é a página inicial; o antigo continua em /antigo
  app.get("/antigo", (_req, res, next) => sendPage("index.html", res, next));
  app.get("/novo", (_req, res) => res.redirect("/"));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) return next();
    sendPage("novo.html", res, next);
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const isHttp = err instanceof HttpError;
    const status = isHttp ? err.status : 500;
    const message = isHttp
      ? err.message
      : config.isDev && err instanceof Error
        ? err.message
        : "Erro interno";

    if (status >= 500) console.error(err);

    res.status(status).json({
      ok: false,
      error: message,
      details: isHttp ? err.details || undefined : undefined,
    });
  });

  return app;
}
