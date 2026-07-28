/**
 * Live reload do browser em dev.
 * Observa public/ (JS do esbuild, CSS, HTML, assets).
 * Porta padrão: 35729
 */
import livereload from "livereload";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, "../public");
const port = Number(process.env.LIVERELOAD_PORT) || 35729;

const server = livereload.createServer({
  port,
  exts: ["html", "css", "js", "map", "png", "jpg", "jpeg", "gif", "svg", "webp", "json"],
  delay: 120,
});

server.watch(publicDir);

console.log(`\n  🔄 Live reload :${port}`);
console.log(`     watching  ${publicDir}\n`);
