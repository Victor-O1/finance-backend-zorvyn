// src/routes/transaction.routes.ts

import { Router } from 'express';
import {
  create,
  list,
  getOne,
  update,
  remove,
  restore,
} from '../controllers/transaction.controller';
import { authenticate, authorise } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import {
  validateCreateTransaction,
  validateUpdateTransaction,
  validateTransactionId,
} from '../models/validators';
import { UserRole } from '../types';
import logger from '../utils/logger';

const router = Router();

logger.debug('  [Routes] Registering transaction routes...');

// All transaction routes require authentication
router.use(authenticate);

// GET  /api/transactions         — VIEWER, ANALYST, ADMIN can read
router.get(
  '/',
  authorise(UserRole.VIEWER, UserRole.ANALYST, UserRole.ADMIN),
  list,
);

// GET  /api/transactions/:id     — VIEWER, ANALYST, ADMIN
router.get(
  '/:id',
  authorise(UserRole.VIEWER, UserRole.ANALYST, UserRole.ADMIN),
  validateTransactionId,
  validate,
  getOne,
);

// POST /api/transactions         — ANALYST, ADMIN only
router.post(
  '/',
  authorise(UserRole.ANALYST, UserRole.ADMIN),
  validateCreateTransaction,
  validate,
  create,
);

// PATCH /api/transactions/:id    — ANALYST, ADMIN only
router.patch(
  '/:id',
  authorise(UserRole.ANALYST, UserRole.ADMIN),
  validateUpdateTransaction,
  validate,
  update,
);

// DELETE /api/transactions/:id   — ADMIN only (soft delete)
router.delete(
  '/:id',
  authorise(UserRole.ADMIN),
  validateTransactionId,
  validate,
  remove,
);

// POST /api/transactions/:id/restore — ADMIN only
router.post(
  '/:id/restore',
  authorise(UserRole.ADMIN),
  validateTransactionId,
  validate,
  restore,
);

logger.debug('  [Routes] Transaction routes registered ');

export default router;
