
import { Request, Response, NextFunction } from 'express';
import { createUser, verifyCredentials, getUserById } from '../services/user.service';
import { signToken } from '../utils/jwt';
import { sendSuccess, sendError } from '../utils/response';
import { UserRole } from '../types';
import logger from '../utils/logger';


export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  logger.debug('[AuthController] register() called', { body: { ...req.body, password: '[REDACTED]' } });

  try {
    const { email, password, full_name, role } = req.body as {
      email: string; password: string; full_name: string; role?: UserRole;
    };

    logger.debug(`[AuthController] Creating user — email=${email} role=${role ?? 'viewer'}`);

    const user = await createUser({ email, password, full_name, role });

    logger.debug(`[AuthController] User created — id=${user.id}, signing token...`);

    const token = signToken({ userId: user.id, email: user.email, role: user.role });

    logger.info(`[AuthController] Registration successful — userId=${user.id}`);
    sendSuccess(res, 'Registration successful', { user, token }, 201);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    logger.warn(`[AuthController] register error: ${message}`);

    if (message === 'EMAIL_TAKEN') {
      sendError(res, 'An account with that email already exists.', 409);
      return;
    }
    next(err);
  }
}


export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  logger.debug('[AuthController] login() called', { email: req.body.email });

  try {
    const { email, password } = req.body as { email: string; password: string };

    logger.debug(`[AuthController] Verifying credentials for email=${email}`);

    const user = await verifyCredentials(email, password);

    if (!user) {
      logger.warn(`[AuthController] Login FAILED — invalid credentials for email=${email}`);
      sendError(res, 'Invalid email or password.', 401);
      return;
    }

    logger.debug(`[AuthController] Credentials valid — signing token for userId=${user.id}`);
    const token = signToken({ userId: user.id, email: user.email, role: user.role });

    logger.info(`[AuthController]  Login successful — userId=${user.id} role=${user.role}`);
    sendSuccess(res, 'Login successful', { user, token });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    logger.warn(`[AuthController] login error: ${message}`);

    if (message === 'ACCOUNT_INACTIVE') {
      sendError(res, 'Your account is inactive. Contact an administrator.', 403);
      return;
    }
    next(err);
  }
}


export async function me(req: Request, res: Response, next: NextFunction): Promise<void> {
  logger.debug(`[AuthController] me() called — userId=${req.user?.userId}`);

  try {
    const userId = req.user!.userId;
    logger.debug(`[AuthController] Fetching user from DB — id=${userId}`);

    const user = await getUserById(userId);

    if (!user) {
      logger.warn(`[AuthController] me() — user not found in DB for id=${userId}`);
      sendError(res, 'User not found.', 404);
      return;
    }

    logger.info(`[AuthController]  me() success — userId=${userId}`);
    sendSuccess(res, 'Profile fetched', { user });
  } catch (err) {
    next(err);
  }
}
