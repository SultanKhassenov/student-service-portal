import type { DB } from '../db/connection.js';
import { nowIso } from '../db/connection.js';
import type { AuditLogEntry, Paginated } from '../domain/types.js';
import { paginate } from '../domain/types.js';

export interface RecordAuditInput {
  actorId: number | null;
  action: string;
  entityType: string;
  entityId?: number | null;
  details?: Record<string, unknown> | null;
  ip?: string | null;
}

interface AuditRow {
  id: number;
  actor_id: number | null;
  actor_name: string | null;
  action: string;
  entity_type: string;
  entity_id: number | null;
  details: string | null;
  ip: string | null;
  created_at: string;
}

export class AuditService {
  constructor(private readonly db: DB) {}

  record(input: RecordAuditInput): void {
    this.db
      .prepare(
        `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, details, ip, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        input.actorId,
        input.action,
        input.entityType,
        input.entityId ?? null,
        input.details ? JSON.stringify(input.details) : null,
        input.ip ?? null,
        nowIso(),
      );
  }

  list(page = 1, pageSize = 20, action?: string): Paginated<AuditLogEntry> {
    const where = action ? 'WHERE a.action = ?' : '';
    const params = action ? [action] : [];

    const total = this.db
      .prepare(`SELECT COUNT(*) FROM audit_logs a ${where}`)
      .pluck()
      .get(...params) as number;

    const offset = (page - 1) * pageSize;
    const rows = this.db
      .prepare(
        `SELECT a.id, a.actor_id, u.full_name AS actor_name, a.action, a.entity_type,
                a.entity_id, a.details, a.ip, a.created_at
         FROM audit_logs a
         LEFT JOIN users u ON u.id = a.actor_id
         ${where}
         ORDER BY a.created_at DESC, a.id DESC
         LIMIT ? OFFSET ?`,
      )
      .all(...params, pageSize, offset) as AuditRow[];

    const data: AuditLogEntry[] = rows.map((row) => ({
      id: row.id,
      actor: row.actor_id ? { id: row.actor_id, fullName: row.actor_name ?? 'Unknown' } : null,
      action: row.action,
      entityType: row.entity_type,
      entityId: row.entity_id,
      details: row.details ? (JSON.parse(row.details) as Record<string, unknown>) : null,
      ip: row.ip,
      createdAt: row.created_at,
    }));

    return paginate(data, total, page, pageSize);
  }
}
