import { loadConfig } from '../src/config.js';
import { openDatabase } from '../src/db/connection.js';

const config = loadConfig();
const db = openDatabase(config.DATABASE_FILE);

const tables = db
  .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
  .pluck()
  .all() as string[];

console.log('Database file:', config.DATABASE_FILE);
console.log('Tables:', tables.join(', '));

for (const table of tables) {
  const count = db.prepare(`SELECT COUNT(*) FROM ${table}`).pluck().get() as number;
  console.log(`\n=== ${table} (${count} rows) ===`);
  const cols = db.prepare(`PRAGMA table_info(${table})`).all();
  console.table(cols);
}

db.close();
