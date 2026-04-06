import { Request, Response, NextFunction } from 'express';
import logger from '../utils/logger';

export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now();

  const safeBody = sanitiseBody(req.body);

  logger.debug('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  logger.debug(` [Request] ${req.method} ${req.originalUrl}`);
  logger.debug(`   Headers: content-type=${req.headers['content-type'] ?? 'none'}`);
  logger.debug(`   Query:   ${JSON.stringify(req.query)}`);
  logger.debug(`   Body:    ${JSON.stringify(safeBody)}`);
  logger.debug(`   IP:      ${req.ip}`);

  res.on('finish', () => {
    const duration = Date.now() - start;
    const statusEmoji = res.statusCode < 300 ? '✅' : res.statusCode < 500 ? '⚠️ ' : '❌';
    logger.debug(
      `${statusEmoji} [Response] ${req.method} ${req.originalUrl} → ${res.statusCode} (${duration}ms)`,
    );
    logger.debug('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  });

  next();
}

function sanitiseBody(body: Record<string, unknown>): Record<string, unknown> {
  if (!body || typeof body !== 'object') return body;
  const sensitive = ['password', 'password_hash', 'token', 'secret'];
  const copy = { ...body };
  for (const key of sensitive) {
    if (key in copy) copy[key] = '[REDACTED]';
  }
  return copy;
}
