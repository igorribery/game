import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "../..");
dotenv.config({ path: path.join(rootDir, ".env") });
export const config = {
    port: Number(process.env.PORT) || 3000,
    nodeEnv: process.env.NODE_ENV || "development",
    isDev: (process.env.NODE_ENV || "development") !== "production",
    jwtSecret: process.env.JWT_SECRET || "dev-insecure-secret",
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
    maxCharactersPerUser: Number(process.env.MAX_CHARACTERS_PER_USER) || 4,
    databasePath: path.resolve(rootDir, process.env.DATABASE_PATH || "./server/data/ashoria.db"),
    rootDir,
    publicDir: path.join(rootDir, "public"),
};
if (config.nodeEnv === "production" && config.jwtSecret.includes("dev")) {
    console.warn("[WARN] JWT_SECRET parece ser de desenvolvimento. Defina um segredo forte em produção.");
}
//# sourceMappingURL=config.js.map