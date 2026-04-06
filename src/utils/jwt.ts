// src/utils/jwt.ts
// ─────────────────────────────────────────────────────────────
//  JWT sign / verify helpers with full debug tracing.
// ─────────────────────────────────────────────────────────────

import jwt from 'jsonwebtoken';
import { JWTPayload } from '../types';
import logger from './logger';

const JWT_SECRET     = process.env.JWT_SECRET!;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

if (!JWT_SECRET) {
  logger.error(' [JWT] JWT_SECRET env var is not set. Aborting.');
  process.exit(1);
}

// ── Sign ──────────────────────────────────────────────────────

export function signToken(payload: Omit<JWTPayload, 'iat' | 'exp'>): string {
  logger.debug(` [JWT] Signing token for userId=${payload.userId} role=${payload.role}`);

  const token = jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });

  logger.debug(` [JWT] Token signed. Expires in: ${JWT_EXPIRES_IN}`);
  return token;
}

// ── Verify ────────────────────────────────────────────────────

export function verifyToken(token: string): JWTPayload {
  logger.debug(' [JWT] Verifying incoming token...');

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JWTPayload;
    logger.debug(` [JWT] Token valid — userId=${decoded.userId} role=${decoded.role}`);
    return decoded;
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      logger.warn(' [JWT] Token EXPIRED', { expiredAt: err.expiredAt });
      throw new Error('TOKEN_EXPIRED');
    }
    if (err instanceof jwt.JsonWebTokenError) {
      logger.warn(' [JWT] Token INVALID', { message: err.message });
      throw new Error('TOKEN_INVALID');
    }
    logger.error(' [JWT] Unexpected error during verification', { err });
    throw new Error('TOKEN_ERROR');
  }
}
