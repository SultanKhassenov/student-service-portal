import { loadConfig } from '../src/config.js';
import { openDatabase } from '../src/db/connection.js';
import { runMigrations } from '../src/db/migrate.js';
import { seedDatabase } from '../src/db/seed.js';

const config = loadConfig();
const db = openDatabase(config.DATABASE_FILE);
runMigrations(db);
const result = seedDatabase(db, config.BCRYPT_ROUNDS);
console.log(result.seeded ? 'Seeded demo records:' : 'Database already seeded:', result);
db.close();
