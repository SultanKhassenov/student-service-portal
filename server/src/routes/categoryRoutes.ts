import { Router } from 'express';
import type { CategoryService } from '../services/categoryService.js';

export function createCategoryRouter(categoryService: CategoryService): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    res.json({ data: categoryService.list() });
  });

  return router;
}
