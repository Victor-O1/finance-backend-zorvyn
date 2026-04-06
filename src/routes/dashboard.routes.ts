// src/routes/dashboard.routes.ts

import { Router } from 'express';
import { summary, categories, trends, recent, weekly } from '../controllers/dashboard.controller';
import { authenticate, authorise } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { validateDateRange } from '../models/validators';
import { UserRole } from '../types';
import logger from '../utils/logger';

const router = Router();

logger.debug('  [Routes] Registering dashboard routes...');

// All dashboard routes: authenticated + ANALYST or ADMIN
// VIEWER can only see the basic summary
router.use(authenticate);

// GET /api/dashboard/summary    — all roles
router.get(
  '/summary',
  authorise(UserRole.VIEWER, UserRole.ANALYST, UserRole.ADMIN),
  validateDateRange,
  validate,
  summary,
);

// GET /api/dashboard/weekly     — all roles
router.get(
  '/weekly',
  authorise(UserRole.VIEWER, UserRole.ANALYST, UserRole.ADMIN),
  weekly,
);

// GET /api/dashboard/recent     — all roles
router.get(
  '/recent',
  authorise(UserRole.VIEWER, UserRole.ANALYST, UserRole.ADMIN),
  recent,
);

// GET /api/dashboard/categories — ANALYST + ADMIN (deeper insights)
router.get(
  '/categories',
  authorise(UserRole.ANALYST, UserRole.ADMIN),
  validateDateRange,
  validate,
  categories,
);

// GET /api/dashboard/trends     — ANALYST + ADMIN
router.get(
  '/trends',
  authorise(UserRole.ANALYST, UserRole.ADMIN),
  trends,
);

logger.debug('  [Routes] Dashboard routes registered ');

export default router;
