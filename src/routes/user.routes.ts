// src/routes/user.routes.ts

import { Router } from 'express';
import {
  getUsers,
  getUser,
  patchUser,
  removeUser,
  toggleUserStatus,
} from '../controllers/user.controller';
import { authenticate, authorise } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { validateUpdateUser, validateUserId } from '../models/validators';
import { UserRole } from '../types';
import logger from '../utils/logger';

const router = Router();

logger.debug('  [Routes] Registering user routes...');

// All user management routes require authentication + ADMIN role
router.use(authenticate, authorise(UserRole.ADMIN));

// GET  /api/users
router.get('/', getUsers);

// GET  /api/users/:id
router.get('/:id', validateUserId, validate, getUser);

// PATCH /api/users/:id
router.patch('/:id', validateUpdateUser, validate, patchUser);

// DELETE /api/users/:id
router.delete('/:id', validateUserId, validate, removeUser);

// PATCH /api/users/:id/status  (toggle active/inactive)
router.patch('/:id/status', validateUserId, validate, toggleUserStatus);

logger.debug('  [Routes] User routes registered ');

export default router;
