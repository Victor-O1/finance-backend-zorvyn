
import { Router } from 'express';
import { register, login, me } from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { validateRegister, validateLogin } from '../models/validators';
import logger from '../utils/logger';

const router = Router();

logger.debug('  [Routes] Registering auth routes...');

router.post('/register', validateRegister, validate, register);

router.post('/login', validateLogin, validate, login);

router.get('/me', authenticate, me);

logger.debug('  [Routes] Auth routes registered ');

export default router;
