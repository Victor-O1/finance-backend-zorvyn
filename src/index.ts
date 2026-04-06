// src/index.ts
// ─────────────────────────────────────────────────────────────
//  Entry point — starts the HTTP server and verifies the
//  Supabase connection before accepting traffic.
// ─────────────────────────────────────────────────────────────

import dotenv from 'dotenv';
dotenv.config();

import logger from './utils/logger';
import app from './app';
import { checkSupabaseConnection } from './config/supabase';

const PORT = parseInt(process.env.PORT ?? '3000', 10);

async function bootstrap(): Promise<void> {
  logger.info('══════════════════════════════════════════════');
  logger.info('  Finance Dashboard Backend — Starting up...  ');
  logger.info('══════════════════════════════════════════════');
  logger.debug(`[Bootstrap] NODE_ENV=${process.env.NODE_ENV}`);
  logger.debug(`[Bootstrap] PORT=${PORT}`);

  // ── Supabase connection check ─────────────────────────────
  logger.info('[Bootstrap] Checking Supabase connection...');
  const isConnected = await checkSupabaseConnection();

  if (!isConnected) {
    logger.error('[Bootstrap] ❌ Could not connect to Supabase. Check your env vars and try again.');
    process.exit(1);
  }

  logger.info('[Bootstrap]  Supabase connection confirmed');

  // ── Start HTTP server ─────────────────────────────────────
  const server = app.listen(PORT, () => {
    logger.info('══════════════════════════════════════════════');
    logger.info(`  🚀 Server running on http://localhost:${PORT}`);
    logger.info(`  📋 Health: http://localhost:${PORT}/health`);
    logger.info(`  🔐 Auth:   http://localhost:${PORT}/api/auth`);
    logger.info(`  👥 Users:  http://localhost:${PORT}/api/users`);
    logger.info(`  💸 Txns:   http://localhost:${PORT}/api/transactions`);
    logger.info(`  📊 Dash:   http://localhost:${PORT}/api/dashboard`);
    logger.info('══════════════════════════════════════════════');
  });

  // ── Graceful shutdown ─────────────────────────────────────
  const shutdown = (signal: string) => {
    logger.warn(`[Bootstrap] Received ${signal} — shutting down gracefully...`);
    server.close(() => {
      logger.info('[Bootstrap] HTTP server closed. Goodbye 👋');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT',  () => shutdown('SIGINT'));

  // ── Unhandled rejections / exceptions ─────────────────────
  process.on('unhandledRejection', (reason, promise) => {
    logger.error('[Bootstrap] 💥 UNHANDLED REJECTION:', { reason, promise });
  });

  process.on('uncaughtException', (err) => {
    logger.error('[Bootstrap] 💥 UNCAUGHT EXCEPTION:', { err });
    process.exit(1);
  });
}

bootstrap().catch((err) => {
  logger.error('[Bootstrap] Fatal error during startup:', { err });
  process.exit(1);
});
