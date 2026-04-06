

import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/response';
import logger from '../utils/logger';


export function notFound(req: Request, res: Response): void {
  logger.warn(` [Error Middleware] 404 — Route not found: ${req.method} ${req.originalUrl}`);
  sendError(res, `Route not found: ${req.method} ${req.originalUrl}`, 404);
}


export function globalErrorHandler(err: Error, req: Request, res: Response, _next: NextFunction): void {
  logger.error(' [Error Middleware] Unhandled error caught:', {
    name:    err.name,
    message: err.message,
    stack:   err.stack,
    path:    req.path,
    method:  req.method,
    body:    req.body,
    query:   req.query,
    userId:  req.user?.userId ?? 'unauthenticated',
  });


  const isDev = process.env.NODE_ENV !== 'production';

  sendError(
    res,
    isDev ? err.message : 'An internal server error occurred.',
    500,
    isDev ? [{ stack: err.stack }] : undefined,
  );
}
