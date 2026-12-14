import { Router } from 'express';
import { z } from 'zod';
import { PRIORITIES, REQUEST_STATUSES } from '../domain/types.js';
import type { createAuthenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/auth.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import type { RequestService } from '../services/requestService.js';
import { badRequest } from '../utils/errors.js';

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
  status: z.enum(REQUEST_STATUSES).optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  priority: z.enum(PRIORITIES).optional(),
  q: z.string().max(120).optional(),
  assignedToMe: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
});

const formDataSchema = z.record(z.union([z.string().max(500), z.number()])).default({});

const createRequestSchema = z.object({
  categoryId: z.coerce.number().int().positive(),
  title: z.string().trim().min(5).max(160),
  description: z.string().trim().max(5000).optional().default(''),
  formData: formDataSchema,
  priority: z.enum(PRIORITIES).default('normal'),
});

const updateRequestSchema = z
  .object({
    title: z.string().trim().min(5).max(160).optional(),
    description: z.string().trim().max(5000).optional(),
    formData: z.record(z.union([z.string().max(500), z.number()])).optional(),
    priority: z.enum(PRIORITIES).optional(),
  })
  .refine(
    (v) =>
      v.title !== undefined ||
      v.description !== undefined ||
      v.priority !== undefined ||
      v.formData !== undefined,
    {
      message: 'At least one field (title, description, formData, priority) must be provided',
    },
  );

const transitionSchema = z.object({
  status: z.enum(REQUEST_STATUSES),
  note: z.string().trim().max(2000).optional(),
});

const assignSchema = z.object({
  advisorId: z.coerce.number().int().positive(),
});

const commentSchema = z.object({
  body: z.string().trim().min(1).max(2000),
  isInternal: z.boolean().default(false),
});

function parseId(raw: string): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    throw badRequest('Invalid numeric resource ID');
  }
  return id;
}

export function createRequestRouter(
  requestService: RequestService,
  authenticate: ReturnType<typeof createAuthenticate>,
): Router {
  const router = Router();
  router.use(authenticate);

  router.get('/', validateQuery(listQuerySchema), (req, res) => {
    const query = res.locals.query as z.infer<typeof listQuerySchema>;
    res.json(requestService.list(req.user!, query));
  });

  router.get('/stats', (req, res) => {
    res.json({ data: requestService.getStats(req.user!) });
  });

  router.post('/', validateBody(createRequestSchema), (req, res) => {
    const created = requestService.create(req.user!, req.body, req.ip);
    res.status(201).json({ data: created });
  });

  router.get('/:id', (req, res) => {
    const id = parseId(req.params.id);
    res.json({ data: requestService.getById(req.user!, id) });
  });

  router.get('/:id/document', (req, res) => {
    const id = parseId(req.params.id);
    res.json({ data: requestService.renderDocument(req.user!, id) });
  });

  router.patch('/:id', validateBody(updateRequestSchema), (req, res) => {
    const id = parseId(req.params.id);
    res.json({ data: requestService.update(req.user!, id, req.body, req.ip) });
  });

  router.post('/:id/transition', validateBody(transitionSchema), (req, res) => {
    const id = parseId(req.params.id);
    const updated = requestService.transition(req.user!, id, req.body.status, req.body.note, req.ip);
    res.json({ data: updated });
  });

  router.post('/:id/assign', requireRole('advisor', 'admin'), validateBody(assignSchema), (req, res) => {
    const id = parseId(req.params.id);
    const updated = requestService.assignAdvisor(req.user!, id, req.body.advisorId, req.ip);
    res.json({ data: updated });
  });

  router.get('/:id/comments', (req, res) => {
    const id = parseId(req.params.id);
    res.json({ data: requestService.listComments(req.user!, id) });
  });

  router.post('/:id/comments', validateBody(commentSchema), (req, res) => {
    const id = parseId(req.params.id);
    const comment = requestService.addComment(req.user!, id, req.body, req.ip);
    res.status(201).json({ data: comment });
  });

  return router;
}
