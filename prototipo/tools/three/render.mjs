// Renderiza uma cena do Three.js em PNG com fundo transparente, usando o Chrome sem janela.
// Uso: node render.mjs <cena.js> <saida.png> [largura] [altura]
// A cena exporta por padrão uma função (THREE, { width, height, renderer }) => ({ scene, camera }).
// Se ela também devolver `draw`, é essa função que desenha.
import { execFile } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const ROOT = dirname(fileURLToPath(import.meta.url));
const BROWSERS = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"];
const TYPES = { ".js": "text/javascript", ".png": "image/png", ".jpg": "image/jpeg" };

const [sceneFile, out, width = "512", height = "512"] = process.argv.slice(2);
if (!sceneFile || !out) throw new Error("Uso: node render.mjs <cena.js> <saida.png> [largura] [altura]");
const browser = BROWSERS.find(existsSync);
if (!browser) throw new Error("Não achei o Chrome nem o Edge.");

const page = `<!doctype html><style>html,body{margin:0;overflow:hidden;background:transparent}canvas{display:block}</style>
<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>
<script type="module">
import * as THREE from "three";
import build from "/${sceneFile.replaceAll("\\", "/")}";
const width = ${Number(width)}, height = ${Number(height)};
const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(width, height);
renderer.shadowMap.enabled = true;
document.body.append(renderer.domElement);
const { scene, camera, draw } = await build(THREE, { width, height, renderer });
if (draw) draw();
else renderer.render(scene, camera);
</script>`;

const server = createServer((request, response) => {
  const path = decodeURIComponent(new URL(request.url, "http://x").pathname);
  if (path === "/") return response.setHeader("content-type", "text/html").end(page);
  const file = resolve(ROOT, `.${path}`);
  if (!file.startsWith(ROOT + sep) || !existsSync(file)) return response.writeHead(404).end();
  response.setHeader("content-type", TYPES[extname(file)] ?? "application/octet-stream").end(readFileSync(file));
});
await new Promise((ready) => server.listen(0, "127.0.0.1", ready));

const profile = mkdtempSync(join(tmpdir(), "ashoria-three-"));
try {
  await promisify(execFile)(browser, [
    "--headless=new", `--user-data-dir=${profile}`, "--no-first-run", "--hide-scrollbars", "--enable-unsafe-swiftshader",
    "--default-background-color=00000000", `--window-size=${width},${height}`, "--virtual-time-budget=10000",
    `--screenshot=${resolve(out)}`, `http://127.0.0.1:${server.address().port}/`,
  ], { timeout: 60_000 });
} finally {
  server.close();
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
console.log(existsSync(out) ? `Pronto: ${resolve(out)}` : "O navegador não gerou a imagem.");
