// Carrega o TypeScript dos testes com o esbuild, como na versão de produção. O tsx embrulha cada função interna
// para guardar o nome dela, e isso pesa nas simulações, que criam dezenas de funções por luta.
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
import { transformSync } from "esbuild";

const isOurs = (url) => !url.includes("/node_modules/");

registerHooks({
  resolve(specifier, context, next) {
    // O código importa "./x.js", como sai compilado, mas o arquivo é "./x.ts".
    if (!specifier.startsWith(".") || !specifier.endsWith(".js") || !isOurs(context.parentURL ?? "")) return next(specifier, context);
    try {
      return next(specifier.replace(/\.js$/, ".ts"), context);
    } catch (error) {
      if (error.code !== "ERR_MODULE_NOT_FOUND") throw error;
      return next(specifier, context);
    }
  },
  load(url, context, next) {
    if (!/\.m?ts$/.test(url) || !isOurs(url)) return next(url, context);
    const file = fileURLToPath(url);
    const { code } = transformSync(readFileSync(file, "utf8"), { loader: "ts", format: "esm", target: "node22", sourcemap: "inline", sourcefile: file });
    return { format: "module", source: code, shortCircuit: true };
  },
});
