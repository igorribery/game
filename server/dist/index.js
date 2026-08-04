import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import path from "path";
import fs from "fs";
import { config } from "./config.js";
import { initDatabase } from "./db/database.js";
import { HttpError } from "./utils/errors.js";
import healthRoutes from "./routes/health.js";
import authRoutes from "./routes/auth.js";
import characterRoutes from "./routes/characters.js";
import friendRoutes from "./routes/friends.js";
initDatabase();
const app = express();
app.use(helmet({
    contentSecurityPolicy: false,
}));
app.use(cors({
    origin: config.isDev ? true : false,
    credentials: true,
}));
app.use(express.json({ limit: "256kb" }));
app.use(morgan(config.isDev ? "dev" : "combined"));
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 40,
    standardHeaders: true,
    legacyHeaders: false,
    message: { ok: false, error: "Muitas tentativas. Aguarde um pouco." },
});
const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
});
app.use("/api", apiLimiter);
app.use("/api/health", healthRoutes);
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/characters", characterRoutes);
app.use("/api/friends", friendRoutes);
// Dev: sem cache de estáticos (hot reload pega CSS/JS novos)
if (config.isDev) {
    app.use((req, res, next) => {
        res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
        next();
    });
}
app.use(express.static(config.publicDir, {
    etag: !config.isDev,
    lastModified: !config.isDev,
    maxAge: config.isDev ? 0 : "1d",
}));
/** Injeta script do livereload no HTML (só dev). */
function injectLiveReload(html) {
    if (!config.isDev)
        return html;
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
    if (html.includes("</body>"))
        return html.replace("</body>", `${snip}\n</body>`);
    return html + snip;
}
app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api"))
        return next();
    const file = path.join(config.publicDir, "index.html");
    if (config.isDev) {
        fs.readFile(file, "utf8", (err, data) => {
            if (err)
                return next(err);
            res.type("html").send(injectLiveReload(data));
        });
        return;
    }
    res.sendFile(file);
});
app.use((err, _req, res, _next) => {
    const isHttp = err instanceof HttpError;
    const status = isHttp ? err.status : 500;
    const message = isHttp
        ? err.message
        : config.isDev && err instanceof Error
            ? err.message
            : "Erro interno";
    if (status >= 500)
        console.error(err);
    res.status(status).json({
        ok: false,
        error: message,
        details: isHttp ? err.details || undefined : undefined,
    });
});
app.listen(config.port, () => {
    console.log(`\n  ⚔️  Ashoria API + Game (TypeScript)`);
    console.log(`  → http://localhost:${config.port}`);
    console.log(`  → health: http://localhost:${config.port}/api/health\n`);
});
//# sourceMappingURL=index.js.map