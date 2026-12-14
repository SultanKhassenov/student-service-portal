import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { AppConfig } from '../config.js';
import type { DB } from '../db/connection.js';
import type { Role } from '../domain/types.js';
import { forbidden, unauthorized } from '../utils/errors.js';

export const AUTH_COOKIE_NAME = 'portal_token';

export interface AuthUser {
  id: number;
  email: string;
  fullName: string;
  role: Role;
  department: string | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

interface JwtPayload {
  sub: string;
  role: Role;
  iat?: number;
  exp?: number;
}

interface UserRow {
  id: number;
  email: string;
  full_name: string;
  role: Role;
  department: string | null;
  is_active: number;
}

export function signAuthToken(user: AuthUser, config: AppConfig): string {
  return jwt.sign({ sub: String(user.id), role: user.role }, config.JWT_SECRET, {
    expiresIn: config.JWT_EXPIRES_IN_SECONDS,
  });
}

export function setAuthCookie(res: Response, token: string, config: AppConfig): void {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: config.COOKIE_SECURE,
    sameSite: 'lax',
    path: '/',
    maxAge: config.JWT_EXPIRES_IN_SECONDS * 1000,
  });
}

export function clearAuthCookie(res: Response, config: AppConfig): void {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: config.COOKIE_SECURE,
    sameSite: 'lax',
    path: '/',
  });
}

function extractToken(req: Request): string | null {
  const cookieToken = (req.cookies as Record<string, string> | undefined)?.[AUTH_COOKIE_NAME];
  if (cookieToken) return cookieToken;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export function createAuthenticate(db: DB, config: AppConfig) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const token = extractToken(req);
    if (!token) {
      next(unauthorized('Authentication token missing'));
      return;
    }

    try {
      const decoded = jwt.verify(token, config.JWT_SECRET) as JwtPayload;
      const userId = Number(decoded.sub);
      if (!Number.isInteger(userId) || userId <= 0) {
        next(unauthorized('Invalid token subject'));
        return;
      }

      const row = db
        .prepare('SELECT id, email, full_name, role, department, is_active FROM users WHERE id = ?')
        .get(userId) as UserRow | undefined;

      if (!row || row.is_active !== 1) {
        next(unauthorized('Account is inactive or no longer exists'));
        return;
      }

      req.user = {
        id: row.id,
        email: row.email,
        fullName: row.full_name,
        role: row.role,
        department: row.department,
      };
      next();
    } catch {
      next(unauthorized('Invalid or expired session token'));
    }
  };
}

export function requireRole(...roles: readonly Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(unauthorized());
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(forbidden(`Requires role: ${roles.join(' or ')}`));
      return;
    }
    next();
  };
}
