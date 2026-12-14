import type { NextFunction, Request, Response } from 'express';
import type { Logger } from '../logger.js';

export function createRequestLogger(logger: Logger) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const start = performance.now();
    res.on('finish', () => {
      const durationMs = Math.round((performance.now() - start) * 100) / 100;
      const meta = {
        status: res.statusCode,
        durationMs,
        userId: req.user?.id,
      };
      if (res.statusCode >= 500) {
        logger.error(`${req.method} ${req.originalUrl}`, meta);
      } else if (res.statusCode >= 400) {
        logger.warn(`${req.method} ${req.originalUrl}`, meta);
      } else {
        logger.info(`${req.method} ${req.originalUrl}`, meta);
      }
    });
    next();
  };
}
