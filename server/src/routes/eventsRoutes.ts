import { Router } from 'express';
import type { createAuthenticate } from '../middleware/auth.js';
import type { EventBus } from '../realtime/eventBus.js';

export function createEventsRouter(
  eventBus: EventBus,
  authenticate: ReturnType<typeof createAuthenticate>,
): Router {
  const router = Router();

  router.get('/', authenticate, (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const unsubscribe = eventBus.subscribe(req.user!.id, req.user!.role, res);
    req.on('close', unsubscribe);
  });

  return router;
}
