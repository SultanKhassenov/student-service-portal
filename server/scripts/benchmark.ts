/**
 * Reproducible performance benchmark comparing indexed vs unindexed SQLite queries
 * on 10,000 synthetic service requests and measuring p50/p95 query latency.
 */
import Database from 'better-sqlite3';
import { runMigrations } from '../src/db/migrate.js';
import { seedDatabase } from '../src/db/seed.js';

function percentile(sorted: number[], p: number): number {
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return Math.round(sorted[idx] * 1000) / 1000;
}

const db = new Database(':memory:');
db.pragma('foreign_keys = ON');
runMigrations(db);
seedDatabase(db, 4);

const insert = db.prepare(`
  INSERT INTO requests (student_id, advisor_id, category_id, title, description, priority, status, created_at, updated_at, resolved_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)
`);

const statuses = ['submitted', 'in_review', 'needs_info', 'approved', 'rejected', 'closed'];
const priorities = ['low', 'normal', 'high'];
const baseTime = Date.now() - 1000 * 3600 * 500;

db.transaction(() => {
  for (let i = 0; i < 10000; i++) {
    const studentId = (i % 2) + 1;
    const advisorId = i % 3 === 0 ? null : 3;
    const categoryId = (i % 5) + 1;
    const status = statuses[i % statuses.length];
    const priority = priorities[i % priorities.length];
    const ts = new Date(baseTime + i * 60000).toISOString();
    insert.run(
      studentId,
      advisorId,
      categoryId,
      `Synthetic Request #${i} - Campus Service`,
      'Automated benchmark payload for measuring indexed filtering and pagination latency.',
      priority,
      status,
      ts,
      ts,
    );
  }
})();

const QUERY = `
  SELECT r.id, r.title, r.status, r.created_at
  FROM requests r
  WHERE r.status = 'in_review'
  ORDER BY r.created_at DESC
  LIMIT 20 OFFSET 0
`;

function measure(iterations = 200) {
  const times: number[] = [];
  const stmt = db.prepare(QUERY);
  for (let i = 0; i < iterations; i++) {
    const t0 = performance.now();
    stmt.all();
    times.push(performance.now() - t0);
  }
  times.sort((a, b) => a - b);
  return {
    p50Ms: percentile(times, 50),
    p95Ms: percentile(times, 95),
    plan: (db.prepare(`EXPLAIN QUERY PLAN ${QUERY}`).all() as Array<{ detail: string }>)
      .map((r) => r.detail)
      .join(' | '),
  };
}

// 1. Baseline: drop index to measure full table scan + temp B-tree sort
db.exec('DROP INDEX IF EXISTS idx_requests_status_created');
const baseline = measure();

// 2. Optimized: restore composite covering index (status, created_at DESC)
db.exec('CREATE INDEX idx_requests_status_created ON requests (status, created_at DESC)');
const optimized = measure();

console.log('=== SQLite Query Performance Benchmark (10,005 rows, 200 iterations) ===');
console.table([
  { condition: 'Baseline (no index)', p50Ms: baseline.p50Ms, p95Ms: baseline.p95Ms, plan: baseline.plan },
  { condition: 'Optimized (composite index)', p50Ms: optimized.p50Ms, p95Ms: optimized.p95Ms, plan: optimized.plan },
]);

const speedup = optimized.p95Ms > 0 ? Math.round((baseline.p95Ms / optimized.p95Ms) * 10) / 10 : 0;
console.log(`p95 speedup: ${speedup}x faster with idx_requests_status_created`);

db.close();
