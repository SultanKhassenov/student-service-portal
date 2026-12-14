import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { openDatabase } from './db/connection.js';
import { runMigrations } from './db/migrate.js';
import { seedDatabase } from './db/seed.js';
import { createLogger } from './logger.js';

const config = loadConfig();
const logger = createLogger(config.LOG_LEVEL, 'portal-api');
const db = openDatabase(config.DATABASE_FILE);

const applied = runMigrations(db);
if (applied.length > 0) {
  logger.info('Applied database migrations', { migrations: applied });
}

if (config.SEED_ON_START) {
  const seed = seedDatabase(db, config.BCRYPT_ROUNDS);
  if (seed.seeded) {
    logger.info('Seeded initial demo dataset', seed as unknown as Record<string, unknown>);
  }
}

const { app, eventBus } = createApp({ db, config, logger });

const server = app.listen(config.PORT, () => {
  logger.info(`Student Services Portal API listening on http://localhost:${config.PORT}`, {
    docs: `http://localhost:${config.PORT}/api/docs`,
    database: config.DATABASE_FILE,
  });
});

function shutdown(signal: string) {
  logger.info(`Received ${signal}, shutting down gracefully`);
  eventBus.closeAll();
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
