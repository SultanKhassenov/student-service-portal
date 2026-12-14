import type { DB } from '../db/connection.js';
import type { Role, User } from '../domain/types.js';
import { badRequest, notFound } from '../utils/errors.js';
import type { AuditService } from './auditService.js';

interface UserRow {
  id: number;
  email: string;
  full_name: string;
  role: Role;
  department: string | null;
  is_active: number;
  created_at: string;
}

export class UserService {
  constructor(
    private readonly db: DB,
    private readonly audit: AuditService,
  ) {}

  list(roleFilter?: Role): User[] {
    const sql = roleFilter
      ? 'SELECT id, email, full_name, role, department, is_active, created_at FROM users WHERE role = ? ORDER BY id ASC'
      : 'SELECT id, email, full_name, role, department, is_active, created_at FROM users ORDER BY id ASC';

    const rows = (roleFilter ? this.db.prepare(sql).all(roleFilter) : this.db.prepare(sql).all()) as UserRow[];

    return rows.map((r) => ({
      id: r.id,
      email: r.email,
      fullName: r.full_name,
      role: r.role,
      department: r.department,
      isActive: r.is_active === 1,
      createdAt: r.created_at,
    }));
  }

  updateUser(
    actorId: number,
    targetId: number,
    updates: { role?: Role; isActive?: boolean },
    ip?: string | null,
  ): User {
    const existing = this.db
      .prepare('SELECT id, email, full_name, role, department, is_active, created_at FROM users WHERE id = ?')
      .get(targetId) as UserRow | undefined;

    if (!existing) {
      throw notFound('User not found');
    }

    if (actorId === targetId && updates.isActive === false) {
      throw badRequest('Administrators cannot deactivate their own account');
    }

    const nextRole = updates.role ?? existing.role;
    const nextActive = updates.isActive === undefined ? existing.is_active : updates.isActive ? 1 : 0;

    this.db
      .prepare('UPDATE users SET role = ?, is_active = ? WHERE id = ?')
      .run(nextRole, nextActive, targetId);

    this.audit.record({
      actorId,
      action: 'user.updated',
      entityType: 'user',
      entityId: targetId,
      details: { role: nextRole, isActive: nextActive === 1 },
      ip,
    });

    return {
      id: existing.id,
      email: existing.email,
      fullName: existing.full_name,
      role: nextRole,
      department: existing.department,
      isActive: nextActive === 1,
      createdAt: existing.created_at,
    };
  }
}
