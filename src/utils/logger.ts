// src/utils/logger.ts
// ─────────────────────────────────────────────────────────────
//  Winston logger — every module imports this for consistent,
//  timestamped, colour-coded output with debug prints.
// ─────────────────────────────────────────────────────────────

import winston from 'winston';

const { combine, timestamp, colorize, printf, json } = winston.format;

// Pretty format for development console
const devFormat = printf(({ level, message, timestamp, ...meta }) => {
  const metaStr = Object.keys(meta).length ? `\n  ${JSON.stringify(meta, null, 2)}` : '';
  return `[${timestamp}] ${level}: ${message}${metaStr}`;
});

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'debug',
  transports: [
    // Console — always on, colourised
    new winston.transports.Console({
      format: combine(
        colorize({ all: true }),
        timestamp({ format: 'HH:mm:ss.SSS' }),
        devFormat,
      ),
    }),

    // File — JSON for machine parsing
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
      format: combine(timestamp(), json()),
    }),
    new winston.transports.File({
      filename: 'logs/combined.log',
      format: combine(timestamp(), json()),
    }),
  ],
});

export default logger;
