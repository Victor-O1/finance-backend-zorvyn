
import { Response } from 'express';
import { ApiResponse, PaginationMeta } from '../types';
import logger from './logger';

export function sendSuccess<T>(
  res: Response,
  message: string,
  data?: T,
  statusCode = 200,
  meta?: PaginationMeta,
): void {
  logger.debug(`📤 [Response] ${statusCode} SUCCESS — ${message}`);
  const body: ApiResponse<T> = { success: true, message, data, meta };
  res.status(statusCode).json(body);
}

export function sendError(
  res: Response,
  message: string,
  statusCode = 500,
  errors?: unknown[],
): void {
  logger.warn(`📤 [Response] ${statusCode} ERROR — ${message}`, { errors });
  const body: ApiResponse = { success: false, message, errors };
  res.status(statusCode).json(body);
}

export function sendValidationError(res: Response, errors: unknown[]): void {
  logger.warn('📤 [Response] 422 VALIDATION — field errors', { errors });
  const body: ApiResponse = {
    success: false,
    message: 'Validation failed',
    errors,
  };
  res.status(422).json(body);
}
