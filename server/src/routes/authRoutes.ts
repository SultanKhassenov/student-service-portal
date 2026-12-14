import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import type { AppConfig } from '../config.js';
import {
  clearAuthCookie,
  setAuthCookie,
  signAuthToken,
  type createAuthenticate,
} from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import type { AuthService } from '../services/authService.js';

const registerSchema = z.object({
  email: z.string().email().max(120),
  fullName: z.string().trim().min(2).max(120),
  password: z.string().min(8).max(128),
  department: z.string().trim().max(120).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

export function createAuthRouter(
  authService: AuthService,
  authenticate: ReturnType<typeof createAuthenticate>,
  config: AppConfig,
): Router {
  const router = Router();

  const loginLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: config.LOGIN_RATE_LIMIT,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: { code: 'RATE_LIMITED', message: 'Too many login attempts. Please try again later.' },
    },
  });

  router.post('/register', validateBody(registerSchema), (req, res) => {
    const user = authService.register(req.body, req.ip);
    const token = signAuthToken(user, config);
    setAuthCookie(res, token, config);
    res.status(201).json({ user });
  });

  router.post('/login', loginLimiter, validateBody(loginSchema), (req, res) => {
    const user = authService.login(req.body.email, req.body.password, req.ip);
    const token = signAuthToken(user, config);
    setAuthCookie(res, token, config);
    res.json({ user });
  });

  router.post('/logout', (_req, res) => {
    clearAuthCookie(res, config);
    res.json({ ok: true });
  });

  router.get('/me', authenticate, (req, res) => {
    res.json({ user: req.user });
  });

  router.post('/change-password', authenticate, validateBody(changePasswordSchema), (req, res) => {
    authService.changePassword(req.user!.id, req.body.currentPassword, req.body.newPassword, req.ip);
    res.json({ ok: true });
  });

  return router;
}
