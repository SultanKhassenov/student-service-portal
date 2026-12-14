import { loadConfig } from '../src/config.js';
import { openDatabase } from '../src/db/connection.js';
import { runMigrations } from '../src/db/migrate.js';
import { seedDatabase } from '../src/db/seed.js';

const config = loadConfig();
const db = openDatabase(config.DATABASE_FILE);

db.exec(`
  DROP TABLE IF EXISTS audit_logs;
  DROP TABLE IF EXISTS comments;
  DROP TABLE IF EXISTS requests;
  DROP TABLE IF EXISTS categories;
  DROP TABLE IF EXISTS users;
  DROP TABLE IF EXISTS schema_migrations;
`);

runMigrations(db);
const result = seedDatabase(db, config.BCRYPT_ROUNDS);
console.log('Database reset and re-seeded:', result);
db.close();
