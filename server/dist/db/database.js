import fs from "fs";
import path from "path";
import Database from "better-sqlite3";
import { fileURLToPath } from "url";
import { config } from "../config.js";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let db = null;
export function getDb() {
    if (!db)
        throw new Error("Database não inicializado. Chame initDatabase().");
    return db;
}
export function initDatabase() {
    const dir = path.dirname(config.databasePath);
    fs.mkdirSync(dir, { recursive: true });
    db = new Database(config.databasePath);
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
    db.exec(schema);
    console.log(`[db] SQLite pronto: ${config.databasePath}`);
    return db;
}
export function closeDatabase() {
    if (db) {
        db.close();
        db = null;
    }
}
//# sourceMappingURL=database.js.map