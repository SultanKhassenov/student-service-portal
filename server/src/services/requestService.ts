import type { DB } from '../db/connection.js';
import { likePattern, nowIso } from '../db/connection.js';
import type {
  Comment,
  FormDataValues,
  Paginated,
  Priority,
  RenderedDocument,
  RequestStatus,
  Role,
  ServiceRequest,
  TemplateField,
} from '../domain/types.js';
import { OPEN_STATUSES, paginate } from '../domain/types.js';
import { canTransition, isKnownTransition, RESOLVED_STATUSES } from '../domain/workflow.js';
import type { AuthUser } from '../middleware/auth.js';
import type { EventBus } from '../realtime/eventBus.js';
import { badRequest, conflict, forbidden, notFound } from '../utils/errors.js';
import type { AuditService } from './auditService.js';

interface RequestRow {
  id: number;
  title: string;
  description: string;
  form_data: string;
  priority: Priority;
  status: RequestStatus;
  category_id: number;
  category_name: string;
  category_slug: string;
  sla_days: number;
  category_schema: string;
  student_id: number;
  student_name: string;
  student_email: string;
  student_department: string | null;
  advisor_id: number | null;
  advisor_name: string | null;
  comment_count: number;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}

interface CommentRow {
  id: number;
  request_id: number;
  author_id: number;
  author_name: string;
  author_role: Role;
  body: string;
  is_internal: number;
  created_at: string;
}

export interface ListRequestsFilter {
  page: number;
  pageSize: number;
  status?: RequestStatus;
  categoryId?: number;
  priority?: Priority;
  q?: string;
  assignedToMe?: boolean;
}

export interface PortalStats {
  total: number;
  open: number;
  overdue: number;
  avgResolutionHours: number | null;
  byStatus: Record<RequestStatus, number>;
  byCategory: Array<{ id: number; name: string; count: number }>;
}

const REQUEST_SELECT = `
  SELECT
    r.id, r.title, r.description, r.form_data, r.priority, r.status,
    r.category_id, c.name AS category_name, c.slug AS category_slug, c.sla_days, c.form_schema AS category_schema,
    r.student_id, s.full_name AS student_name, s.email AS student_email, s.department AS student_department,
    r.advisor_id, a.full_name AS advisor_name,
    (SELECT COUNT(*) FROM comments cm WHERE cm.request_id = r.id) AS comment_count,
    r.created_at, r.updated_at, r.resolved_at
  FROM requests r
  JOIN categories c ON c.id = r.category_id
  JOIN users s ON s.id = r.student_id
  LEFT JOIN users a ON a.id = r.advisor_id
`;

function computeIsOverdue(status: RequestStatus, createdAt: string, slaDays: number): boolean {
  if (!OPEN_STATUSES.includes(status)) return false;
  const ageMs = Date.now() - Date.parse(createdAt);
  return ageMs > slaDays * 24 * 3600 * 1000;
}

function mapRequestRow(row: RequestRow): ServiceRequest {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    formData: JSON.parse(row.form_data || '{}') as FormDataValues,
    priority: row.priority,
    status: row.status,
    category: {
      id: row.category_id,
      name: row.category_name,
      slug: row.category_slug,
      slaDays: row.sla_days,
      formSchema: JSON.parse(row.category_schema || '[]') as TemplateField[],
    },
    student: {
      id: row.student_id,
      fullName: row.student_name,
      email: row.student_email,
      department: row.student_department,
    },
    advisor: row.advisor_id ? { id: row.advisor_id, fullName: row.advisor_name ?? 'Advisor' } : null,
    commentCount: row.comment_count,
    isOverdue: computeIsOverdue(row.status, row.created_at, row.sla_days),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    resolvedAt: row.resolved_at,
  };
}

function validateFormData(schema: TemplateField[], input: FormDataValues): FormDataValues {
  const sanitized: FormDataValues = {};
  const errors: Record<string, string> = {};

  for (const field of schema) {
    const raw = input[field.key];
    const empty = raw === undefined || raw === null || String(raw).trim() === '';

    if (empty) {
      if (field.required) {
        errors[field.key] = `${field.label} is required`;
      }
      continue;
    }

    if (field.type === 'number') {
      const num = Number(raw);
      if (Number.isNaN(num)) {
        errors[field.key] = `${field.label} must be a number`;
        continue;
      }
      if (field.min !== undefined && num < field.min) {
        errors[field.key] = `${field.label} must be at least ${field.min}`;
        continue;
      }
      if (field.max !== undefined && num > field.max) {
        errors[field.key] = `${field.label} must be at most ${field.max}`;
        continue;
      }
      sanitized[field.key] = num;
    } else if (field.type === 'select') {
      const str = String(raw).trim();
      if (field.options && !field.options.includes(str)) {
        errors[field.key] = `Invalid option for ${field.label}`;
        continue;
      }
      sanitized[field.key] = str;
    } else {
      sanitized[field.key] = String(raw).trim();
    }
  }

  if (Object.keys(errors).length > 0) {
    throw badRequest('Template form validation failed', errors);
  }
  return sanitized;
}

export class RequestService {
  constructor(
    private readonly db: DB,
    private readonly audit: AuditService,
    private readonly eventBus: EventBus,
  ) {}

  list(user: AuthUser, filter: ListRequestsFilter): Paginated<ServiceRequest> {
    const clauses: string[] = [];
    const params: unknown[] = [];

    if (user.role === 'student') {
      clauses.push('r.student_id = ?');
      params.push(user.id);
    } else if (filter.assignedToMe) {
      clauses.push('r.advisor_id = ?');
      params.push(user.id);
    }

    if (filter.status) {
      clauses.push('r.status = ?');
      params.push(filter.status);
    }
    if (filter.categoryId) {
      clauses.push('r.category_id = ?');
      params.push(filter.categoryId);
    }
    if (filter.priority) {
      clauses.push('r.priority = ?');
      params.push(filter.priority);
    }
    if (filter.q && filter.q.trim()) {
      const pattern = likePattern(filter.q.trim());
      clauses.push(
        "(r.title LIKE ? ESCAPE '\\' OR r.description LIKE ? ESCAPE '\\' OR r.form_data LIKE ? ESCAPE '\\' OR s.full_name LIKE ? ESCAPE '\\')",
      );
      params.push(pattern, pattern, pattern, pattern);
    }

    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const total = this.db
      .prepare(`SELECT COUNT(*) FROM requests r JOIN users s ON s.id = r.student_id ${where}`)
      .pluck()
      .get(...params) as number;

    const offset = (filter.page - 1) * filter.pageSize;
    const rows = this.db
      .prepare(
        `${REQUEST_SELECT}
         ${where}
         ORDER BY r.created_at DESC, r.id DESC
         LIMIT ? OFFSET ?`,
      )
      .all(...params, filter.pageSize, offset) as RequestRow[];

    return paginate(rows.map(mapRequestRow), total, filter.page, filter.pageSize);
  }

  getById(user: AuthUser, id: number): ServiceRequest {
    const row = this.db.prepare(`${REQUEST_SELECT} WHERE r.id = ?`).get(id) as RequestRow | undefined;
    if (!row) {
      throw notFound(`Service request #${id} not found`);
    }
    if (user.role === 'student' && row.student_id !== user.id) {
      throw forbidden('You can only view your own service requests');
    }
    return mapRequestRow(row);
  }

  create(
    user: AuthUser,
    input: {
      categoryId: number;
      title: string;
      description?: string;
      formData?: FormDataValues;
      priority: Priority;
    },
    ip?: string | null,
  ): ServiceRequest {
    const category = this.db
      .prepare('SELECT id, form_schema FROM categories WHERE id = ?')
      .get(input.categoryId) as { id: number; form_schema: string } | undefined;

    if (!category) {
      throw badRequest('Selected category does not exist');
    }

    const schema = JSON.parse(category.form_schema || '[]') as TemplateField[];
    const validatedFormData = validateFormData(schema, input.formData ?? {});

    const now = nowIso();
    const id = this.db.transaction(() => {
      const res = this.db
        .prepare(
          `INSERT INTO requests (student_id, advisor_id, category_id, title, description, form_data, priority, status, created_at, updated_at, resolved_at)
           VALUES (?, NULL, ?, ?, ?, ?, ?, 'submitted', ?, ?, NULL)`,
        )
        .run(
          user.id,
          input.categoryId,
          input.title.trim(),
          (input.description ?? '').trim(),
          JSON.stringify(validatedFormData),
          input.priority,
          now,
          now,
        );

      const newId = Number(res.lastInsertRowid);
      this.audit.record({
        actorId: user.id,
        action: 'request.created',
        entityType: 'request',
        entityId: newId,
        details: { categoryId: input.categoryId, priority: input.priority },
        ip,
      });
      return newId;
    })();

    const created = this.getById(user, id);
    this.eventBus.publish({
      type: 'request.created',
      requestId: id,
      studentId: created.student.id,
      payload: { title: created.title, status: created.status, priority: created.priority },
      timestamp: now,
    });
    return created;
  }

  update(
    user: AuthUser,
    id: number,
    input: { title?: string; description?: string; priority?: Priority; formData?: FormDataValues },
    ip?: string | null,
  ): ServiceRequest {
    const existing = this.getById(user, id);
    if (user.role === 'student' && !['submitted', 'needs_info'].includes(existing.status)) {
      throw conflict('Students can only edit requests while status is submitted or needs_info');
    }

    const nextFormData = input.formData
      ? validateFormData(existing.category.formSchema, input.formData)
      : existing.formData;

    const now = nowIso();
    const nextTitle = input.title?.trim() ?? existing.title;
    const nextDesc = input.description !== undefined ? input.description.trim() : existing.description;
    const nextPriority = input.priority ?? existing.priority;

    this.db.transaction(() => {
      this.db
        .prepare(
          'UPDATE requests SET title = ?, description = ?, form_data = ?, priority = ?, updated_at = ? WHERE id = ?',
        )
        .run(nextTitle, nextDesc, JSON.stringify(nextFormData), nextPriority, now, id);

      this.audit.record({
        actorId: user.id,
        action: 'request.updated',
        entityType: 'request',
        entityId: id,
        details: { priority: nextPriority },
        ip,
      });
    })();

    const updated = this.getById(user, id);
    this.eventBus.publish({
      type: 'request.updated',
      requestId: id,
      studentId: updated.student.id,
      payload: { title: updated.title, priority: updated.priority },
      timestamp: now,
    });
    return updated;
  }

  renderDocument(user: AuthUser, id: number): RenderedDocument {
    const reqItem = this.getById(user, id);
    const catRow = this.db
      .prepare('SELECT document_template FROM categories WHERE id = ?')
      .get(reqItem.category.id) as { document_template: string } | undefined;

    const template = catRow?.document_template || 'OFFICIAL REQUEST #{{requestId}}\n{{title}}';

    const placeholders: Record<string, string> = {
      requestId: String(reqItem.id),
      title: reqItem.title,
      studentName: reqItem.student.fullName,
      studentEmail: reqItem.student.email,
      department: reqItem.student.department ?? 'University Student',
      status: reqItem.status.toUpperCase().replace('_', ' '),
      priority: reqItem.priority.toUpperCase(),
      createdAt: new Date(reqItem.createdAt).toISOString().slice(0, 10),
      resolvedAt: reqItem.resolvedAt ? new Date(reqItem.resolvedAt).toISOString().slice(0, 10) : 'Pending',
      advisorName: reqItem.advisor?.fullName ?? 'Pending Assignment',
      description: reqItem.description || 'None provided',
    };

    for (const [k, v] of Object.entries(reqItem.formData)) {
      placeholders[`field.${k}`] = String(v);
    }

    const content = template.replace(/\{\{([a-zA-Z0-9_.]+)\}\}/g, (_, key: string) => {
      return placeholders[key] ?? '—';
    });

    return {
      requestId: reqItem.id,
      documentTitle: `${reqItem.category.name} — #${reqItem.id}`,
      content,
      generatedAt: nowIso(),
    };
  }

  transition(
    user: AuthUser,
    id: number,
    targetStatus: RequestStatus,
    note?: string,
    ip?: string | null,
  ): ServiceRequest {
    const existing = this.getById(user, id);

    if (!isKnownTransition(existing.status, targetStatus)) {
      throw conflict(`Cannot transition request from "${existing.status}" to "${targetStatus}"`);
    }
    if (!canTransition(existing.status, targetStatus, user.role)) {
      throw forbidden(`Role "${user.role}" cannot move request from "${existing.status}" to "${targetStatus}"`);
    }

    const now = nowIso();
    const resolvedAt = RESOLVED_STATUSES.includes(targetStatus)
      ? existing.resolvedAt ?? now
      : existing.resolvedAt;

    const nextAdvisorId =
      !existing.advisor && (user.role === 'advisor' || user.role === 'admin')
        ? user.id
        : existing.advisor?.id ?? null;

    this.db.transaction(() => {
      this.db
        .prepare(
          `UPDATE requests
           SET status = ?, advisor_id = ?, updated_at = ?, resolved_at = ?
           WHERE id = ?`,
        )
        .run(targetStatus, nextAdvisorId, now, resolvedAt, id);

      if (note && note.trim()) {
        this.db
          .prepare(
            `INSERT INTO comments (request_id, author_id, body, is_internal, created_at)
             VALUES (?, ?, ?, 0, ?)`,
          )
          .run(id, user.id, note.trim(), now);
      }

      this.audit.record({
        actorId: user.id,
        action: 'request.transitioned',
        entityType: 'request',
        entityId: id,
        details: { from: existing.status, to: targetStatus },
        ip,
      });
    })();

    const updated = this.getById(user, id);
    this.eventBus.publish({
      type: 'request.transitioned',
      requestId: id,
      studentId: updated.student.id,
      payload: { from: existing.status, to: targetStatus, actor: user.fullName },
      timestamp: now,
    });
    return updated;
  }

  assignAdvisor(user: AuthUser, id: number, advisorId: number, ip?: string | null): ServiceRequest {
    if (user.role === 'student') {
      throw forbidden('Students cannot assign advisors');
    }
    const existing = this.getById(user, id);

    const advisorRow = this.db
      .prepare("SELECT id, role, is_active FROM users WHERE id = ? AND role IN ('advisor', 'admin')")
      .get(advisorId) as { id: number; role: Role; is_active: number } | undefined;

    if (!advisorRow || advisorRow.is_active !== 1) {
      throw badRequest('Selected advisor does not exist or is inactive');
    }

    const now = nowIso();
    this.db.transaction(() => {
      this.db.prepare('UPDATE requests SET advisor_id = ?, updated_at = ? WHERE id = ?').run(advisorId, now, id);
      this.audit.record({
        actorId: user.id,
        action: 'request.assigned',
        entityType: 'request',
        entityId: id,
        details: { advisorId },
        ip,
      });
    })();

    const updated = this.getById(user, id);
    this.eventBus.publish({
      type: 'request.assigned',
      requestId: id,
      studentId: existing.student.id,
      payload: { advisorId, advisorName: updated.advisor?.fullName },
      timestamp: now,
    });
    return updated;
  }

  listComments(user: AuthUser, requestId: number): Comment[] {
    this.getById(user, requestId);

    const filterInternal = user.role === 'student' ? 'AND cm.is_internal = 0' : '';
    const rows = this.db
      .prepare(
        `SELECT cm.id, cm.request_id, cm.author_id, u.full_name AS author_name,
                u.role AS author_role, cm.body, cm.is_internal, cm.created_at
         FROM comments cm
         JOIN users u ON u.id = cm.author_id
         WHERE cm.request_id = ? ${filterInternal}
         ORDER BY cm.created_at ASC, cm.id ASC`,
      )
      .all(requestId) as CommentRow[];

    return rows.map((r) => ({
      id: r.id,
      requestId: r.request_id,
      author: { id: r.author_id, fullName: r.author_name, role: r.author_role },
      body: r.body,
      isInternal: r.is_internal === 1,
      createdAt: r.created_at,
    }));
  }

  addComment(
    user: AuthUser,
    requestId: number,
    input: { body: string; isInternal: boolean },
    ip?: string | null,
  ): Comment {
    const reqItem = this.getById(user, requestId);

    if (input.isInternal && user.role === 'student') {
      throw forbidden('Students cannot post internal staff notes');
    }

    const now = nowIso();
    const commentId = this.db.transaction(() => {
      const res = this.db
        .prepare(
          `INSERT INTO comments (request_id, author_id, body, is_internal, created_at)
           VALUES (?, ?, ?, ?, ?)`,
        )
        .run(requestId, user.id, input.body.trim(), input.isInternal ? 1 : 0, now);

      this.db.prepare('UPDATE requests SET updated_at = ? WHERE id = ?').run(now, requestId);

      const newId = Number(res.lastInsertRowid);
      this.audit.record({
        actorId: user.id,
        action: 'comment.added',
        entityType: 'request',
        entityId: requestId,
        details: { commentId: newId, isInternal: input.isInternal },
        ip,
      });
      return newId;
    })();

    if (!input.isInternal) {
      this.eventBus.publish({
        type: 'comment.added',
        requestId,
        studentId: reqItem.student.id,
        payload: { commentId, author: user.fullName },
        timestamp: now,
      });
    }

    return {
      id: commentId,
      requestId,
      author: { id: user.id, fullName: user.fullName, role: user.role },
      body: input.body.trim(),
      isInternal: input.isInternal,
      createdAt: now,
    };
  }

  getStats(user: AuthUser): PortalStats {
    const scope = user.role === 'student' ? 'WHERE r.student_id = ?' : '';
    const params = user.role === 'student' ? [user.id] : [];

    const statusRows = this.db
      .prepare(`SELECT r.status, COUNT(*) AS cnt FROM requests r ${scope} GROUP BY r.status`)
      .all(...params) as Array<{ status: RequestStatus; cnt: number }>;

    const byStatus: Record<RequestStatus, number> = {
      submitted: 0,
      in_review: 0,
      needs_info: 0,
      approved: 0,
      rejected: 0,
      closed: 0,
    };
    let total = 0;
    for (const row of statusRows) {
      byStatus[row.status] = row.cnt;
      total += row.cnt;
    }

    const open = byStatus.submitted + byStatus.in_review + byStatus.needs_info;

    const openRows = this.db
      .prepare(
        `SELECT r.status, r.created_at, c.sla_days
         FROM requests r
         JOIN categories c ON c.id = r.category_id
         ${scope ? `${scope} AND` : 'WHERE'} r.status IN ('submitted', 'in_review', 'needs_info')`,
      )
      .all(...params) as Array<{ status: RequestStatus; created_at: string; sla_days: number }>;

    const overdue = openRows.filter((row) => computeIsOverdue(row.status, row.created_at, row.sla_days)).length;

    const avgRow = this.db
      .prepare(
        `SELECT AVG((julianday(r.resolved_at) - julianday(r.created_at)) * 24.0) AS avg_hours
         FROM requests r
         ${scope ? `${scope} AND` : 'WHERE'} r.resolved_at IS NOT NULL`,
      )
      .get(...params) as { avg_hours: number | null };

    const byCategory = this.db
      .prepare(
        `SELECT c.id, c.name, COUNT(r.id) AS count
         FROM categories c
         LEFT JOIN requests r ON r.category_id = c.id ${user.role === 'student' ? 'AND r.student_id = ?' : ''}
         GROUP BY c.id
         ORDER BY count DESC, c.id ASC`,
      )
      .all(...params) as Array<{ id: number; name: string; count: number }>;

    return {
      total,
      open,
      overdue,
      avgResolutionHours: avgRow.avg_hours !== null ? Math.round(avgRow.avg_hours * 10) / 10 : null,
      byStatus,
      byCategory,
    };
  }
}
