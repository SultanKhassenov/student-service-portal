import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import type { Logger } from '../logger.js';
import { AppError } from '../utils/errors.js';

export function createErrorHandler(logger: Logger) {
  return (err: unknown, req: Request, res: Response, _next: NextFunction): void => {
    if (err instanceof AppError) {
      res.status(err.status).json({
        error: {
          code: err.code,
          message: err.message,
          ...(err.details !== undefined ? { details: err.details } : {}),
        },
      });
      return;
    }

    if (err instanceof ZodError) {
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request payload',
          details: err.flatten().fieldErrors,
        },
      });
      return;
    }

    const sqliteErr = err as { code?: string; message?: string };
    if (sqliteErr?.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      res.status(409).json({
        error: { code: 'CONFLICT', message: 'A record with this unique value already exists' },
      });
      return;
    }

    logger.error(`Unhandled error on ${req.method} ${req.originalUrl}`, {
      error: err instanceof Error ? err.message : String(err),
    });

    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: 'An unexpected server error occurred' },
    });
  };
}
