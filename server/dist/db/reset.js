/**
 * Apaga o banco e recria o schema.
 * Uso: npm run db:reset
 */
import fs from "fs";
import { config } from "../config.js";
import { initDatabase, closeDatabase } from "./database.js";
if (fs.existsSync(config.databasePath)) {
    fs.unlinkSync(config.databasePath);
    console.log("Banco removido:", config.databasePath);
}
initDatabase();
closeDatabase();
console.log("Banco recriado com schema limpo.");
//# sourceMappingURL=reset.js.map