import { Router } from 'express';
import { z } from 'zod';
import { ROLES } from '../domain/types.js';
import type { createAuthenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/auth.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import type { AuditService } from '../services/auditService.js';
import type { UserService } from '../services/userService.js';
import { badRequest } from '../utils/errors.js';

const updateUserSchema = z
  .object({
    role: z.enum(ROLES).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((v) => v.role !== undefined || v.isActive !== undefined, {
    message: 'Provide role or isActive to update',
  });

const auditQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  action: z.string().max(60).optional(),
});

export function createAdminRouter(
  userService: UserService,
  auditService: AuditService,
  authenticate: ReturnType<typeof createAuthenticate>,
): Router {
  const router = Router();
  router.use(authenticate);

  // Advisors also need the list of advisors to assign requests
  router.get('/advisors', requireRole('advisor', 'admin'), (_req, res) => {
    const advisors = [...userService.list('advisor'), ...userService.list('admin')].filter((u) => u.isActive);
    res.json({ data: advisors });
  });

  router.get('/users', requireRole('admin'), (_req, res) => {
    res.json({ data: userService.list() });
  });

  router.patch('/users/:id', requireRole('admin'), validateBody(updateUserSchema), (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw badRequest('Invalid user ID');
    }
    const updated = userService.updateUser(req.user!.id, id, req.body, req.ip);
    res.json({ data: updated });
  });

  router.get('/audit-logs', requireRole('admin'), validateQuery(auditQuerySchema), (_req, res) => {
    const q = res.locals.query as z.infer<typeof auditQuerySchema>;
    res.json(auditService.list(q.page, q.pageSize, q.action));
  });

  return router;
}
