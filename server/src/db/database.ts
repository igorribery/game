import fs from "fs";
import path from "path";
import Database from "better-sqlite3";
import { config } from "../config.js";

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) throw new Error("Database não inicializado. Chame initDatabase().");
  return db;
}

export function initDatabase(): Database.Database {
  const dir = path.dirname(config.databasePath);
  fs.mkdirSync(dir, { recursive: true });

  db = new Database(config.databasePath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  const schema = fs.readFileSync(path.join(config.rootDir, "server/src/db/schema.sql"), "utf8");
  db.exec(schema);

  if (config.nodeEnv !== "test") console.log(`[db] SQLite pronto: ${config.databasePath}`);
  return db;
}

export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
  }
}
