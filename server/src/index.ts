import { config } from "./config.js";
import { createApp } from "./app.js";
import { initDatabase } from "./db/database.js";

initDatabase();

const app = createApp();

app.listen(config.port, () => {
  console.log(`\n  ⚔️  Ashoria API + Game (TypeScript)`);
  console.log(`  → http://localhost:${config.port}`);
  console.log(`  → health: http://localhost:${config.port}/api/health\n`);
});
