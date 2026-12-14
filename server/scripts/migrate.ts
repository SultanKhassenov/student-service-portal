import { loadConfig } from '../src/config.js';
import { openDatabase } from '../src/db/connection.js';
import { runMigrations } from '../src/db/migrate.js';

const config = loadConfig();
const db = openDatabase(config.DATABASE_FILE);
const applied = runMigrations(db);
console.log(applied.length ? `Applied migrations: ${applied.join(', ')}` : 'Database schema already up to date.');
db.close();
