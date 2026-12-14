import bcrypt from 'bcryptjs';
import type { AppConfig } from '../config.js';
import type { DB } from '../db/connection.js';
import { nowIso } from '../db/connection.js';
import type { Role } from '../domain/types.js';
import type { AuthUser } from '../middleware/auth.js';
import { conflict, unauthorized } from '../utils/errors.js';
import type { AuditService } from './auditService.js';

interface UserAuthRow {
  id: number;
  email: string;
  full_name: string;
  password_hash: string;
  role: Role;
  department: string | null;
  is_active: number;
}

export interface RegisterInput {
  email: string;
  fullName: string;
  password: string;
  department?: string | null;
}

export class AuthService {
  constructor(
    private readonly db: DB,
    private readonly config: AppConfig,
    private readonly audit: AuditService,
  ) {}

  register(input: RegisterInput, ip?: string | null): AuthUser {
    const email = input.email.trim().toLowerCase();
    const existing = this.db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      throw conflict('An account with this email already exists');
    }

    const hash = bcrypt.hashSync(input.password, this.config.BCRYPT_ROUNDS);
    const createdAt = nowIso();
    const res = this.db
      .prepare(
        `INSERT INTO users (email, full_name, password_hash, role, department, is_active, created_at)
         VALUES (?, ?, ?, 'student', ?, 1, ?)`,
      )
      .run(email, input.fullName.trim(), hash, input.department?.trim() || null, createdAt);

    const id = Number(res.lastInsertRowid);
    this.audit.record({
      actorId: id,
      action: 'auth.register',
      entityType: 'user',
      entityId: id,
      details: { email, role: 'student' },
      ip,
    });

    return {
      id,
      email,
      fullName: input.fullName.trim(),
      role: 'student',
      department: input.department?.trim() || null,
    };
  }

  login(email: string, password: string, ip?: string | null): AuthUser {
    const normalized = email.trim().toLowerCase();
    const row = this.db
      .prepare('SELECT id, email, full_name, password_hash, role, department, is_active FROM users WHERE email = ?')
      .get(normalized) as UserAuthRow | undefined;

    if (!row || !bcrypt.compareSync(password, row.password_hash)) {
      this.audit.record({
        actorId: row?.id ?? null,
        action: 'auth.login_failed',
        entityType: 'user',
        entityId: row?.id ?? null,
        details: { email: normalized },
        ip,
      });
      throw unauthorized('Invalid email or password');
    }

    if (row.is_active !== 1) {
      throw unauthorized('This account has been deactivated');
    }

    this.audit.record({
      actorId: row.id,
      action: 'auth.login',
      entityType: 'user',
      entityId: row.id,
      details: { role: row.role },
      ip,
    });

    return {
      id: row.id,
      email: row.email,
      fullName: row.full_name,
      role: row.role,
      department: row.department,
    };
  }

  changePassword(userId: number, currentPassword: string, newPassword: string, ip?: string | null): void {
    const row = this.db
      .prepare('SELECT id, password_hash FROM users WHERE id = ?')
      .get(userId) as { id: number; password_hash: string } | undefined;

    if (!row || !bcrypt.compareSync(currentPassword, row.password_hash)) {
      throw unauthorized('Current password is incorrect');
    }

    const nextHash = bcrypt.hashSync(newPassword, this.config.BCRYPT_ROUNDS);
    this.db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(nextHash, userId);

    this.audit.record({
      actorId: userId,
      action: 'auth.password_changed',
      entityType: 'user',
      entityId: userId,
      ip,
    });
  }
}
