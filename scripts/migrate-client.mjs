import fs from "fs";
import path from "path";

const srcRoot = path.resolve("public/js");
const destRoot = path.resolve("client/src");

function copyTree(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dest = path.join(to, entry.name);
    if (entry.isDirectory()) copyTree(src, dest);
    else fs.copyFileSync(src, dest);
  }
}

function walk(dir, fn) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p, fn);
    else fn(p);
  }
}

// reset dest
fs.rmSync(destRoot, { recursive: true, force: true });
copyTree(srcRoot, destRoot);

// rename .js -> .ts and strip .js from relative imports
walk(destRoot, (file) => {
  if (!file.endsWith(".js")) return;
  const tsFile = file.replace(/\.js$/, ".ts");
  let code = fs.readFileSync(file, "utf8");
  code = code.replace(/from\s+(['"])(\.[^'"]+)\.js\1/g, "from $1$2$1");
  fs.writeFileSync(tsFile, code);
  fs.unlinkSync(file);
  console.log("→", path.relative(process.cwd(), tsFile));
});

console.log("Client migrated to TypeScript sources.");
