import type { DB } from './connection.js';
import { nowIso } from './connection.js';
import { migration001 } from './migrations/001_initial_schema.js';

export interface Migration {
  version: string;
  name: string;
  up: string;
}

export const MIGRATIONS: readonly Migration[] = [migration001];

/**
 * Applies pending migrations in order. Each migration runs inside a transaction,
 * so a failing script never leaves the schema half-applied.
 */
export function runMigrations(db: DB): string[] {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version    TEXT PRIMARY KEY,
      name       TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  const applied = new Set(
    db.prepare('SELECT version FROM schema_migrations').pluck().all() as string[],
  );
  const appliedNow: string[] = [];

  for (const migration of MIGRATIONS) {
    if (applied.has(migration.version)) continue;
    db.transaction(() => {
      db.exec(migration.up);
      db.prepare('INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)').run(
        migration.version,
        migration.name,
        nowIso(),
      );
    })();
    appliedNow.push(`${migration.version}_${migration.name}`);
  }

  return appliedNow;
}
