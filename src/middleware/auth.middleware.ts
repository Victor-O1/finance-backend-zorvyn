import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils/jwt';
import { sendError } from '../utils/response';
import { UserRole } from '../types';
import logger from '../utils/logger';


export function authenticate(req: Request, res: Response, next: NextFunction): void {
  logger.debug(`[Auth Middleware] authenticate() called — ${req.method} ${req.path}`);

  const authHeader = req.headers.authorization;
  logger.debug(`[Auth Middleware] Authorization header: ${authHeader ? '[PRESENT]' : '[MISSING]'}`);

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    logger.warn('[Auth Middleware] Missing or malformed Authorization header');
    sendError(res, 'Authentication required. Provide a Bearer token.', 401);
    return;
  }

  const token = authHeader.split(' ')[1];
  logger.debug(`[Auth Middleware] Extracted token (first 20 chars): ${token.slice(0, 20)}...`);

  try {
    const payload = verifyToken(token);
    req.user = payload;
    logger.debug(`[Auth Middleware] Authenticated — userId=${payload.userId} role=${payload.role}`);
    next();
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    logger.warn(`[Auth Middleware] Token verification failed: ${message}`);

    if (message === 'TOKEN_EXPIRED') {
      sendError(res, 'Your session has expired. Please log in again.', 401);
    } else {
      sendError(res, 'Invalid token. Please log in again.', 401);
    }
  }
}


export function authorise(...allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    logger.debug(
      `[Auth Middleware] authorise() — required roles: [${allowedRoles.join(', ')}]`,
    );

    if (!req.user) {
      logger.error('[Auth Middleware] req.user is undefined — authenticate must run first!');
      sendError(res, 'Authentication context missing.', 500);
      return;
    }

    const userRole = req.user.role;
    logger.debug(`[Auth Middleware] User role: ${userRole}`);

    if (!allowedRoles.includes(userRole)) {
      logger.warn(
        `[Auth Middleware] Access DENIED — userId=${req.user.userId} has role=${userRole}, needs [${allowedRoles.join(', ')}]`,
      );
      sendError(
        res,
        `You do not have permission to perform this action. Required role: ${allowedRoles.join(' or ')}.`,
        403,
      );
      return;
    }

    logger.debug(`[Auth Middleware] Access GRANTED — userId=${req.user.userId}`);
    next();
  };
}
