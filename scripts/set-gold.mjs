import Database from "better-sqlite3";

const name = process.argv[2] || "Falcalz";
const gold = Number(process.argv[3] || 1_000_000);

const db = new Database("server/data/ashoria.db");
const row = db
  .prepare("SELECT id, name, gold, state_json FROM characters WHERE name = ? COLLATE NOCASE")
  .get(name);

if (!row) {
  console.error(`Personagem não encontrado: ${name}`);
  process.exit(1);
}

const state = JSON.parse(row.state_json || "{}");
state.gold = gold;

db.prepare(
  `UPDATE characters
   SET gold = ?, state_json = ?, updated_at = datetime('now')
   WHERE id = ?`
).run(gold, JSON.stringify(state), row.id);

const check = db
  .prepare(
    `SELECT id, name, gold, json_extract(state_json, '$.gold') AS stateGold
     FROM characters WHERE id = ?`
  )
  .get(row.id);

console.log("OK:", check);
db.close();
