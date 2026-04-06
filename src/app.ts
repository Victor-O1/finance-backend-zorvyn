import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';

dotenv.config();

import logger from './utils/logger';
import { requestLogger } from './middleware/requestLogger.middleware';
import { notFound, globalErrorHandler } from './middleware/error.middleware';

import authRoutes        from './routes/auth.routes';
import userRoutes        from './routes/user.routes';
import transactionRoutes from './routes/transaction.routes';
import dashboardRoutes   from './routes/dashboard.routes';
import swaggerUi from 'swagger-ui-express';
import swaggerSpec from './config/swagger';
// ── Create app ────────────────────────────────────────────────

logger.debug('[App] Creating Express application...');

const app: Application = express();

// ── Security middleware ───────────────────────────────────────

logger.debug('[App] Applying security middleware (helmet, cors)...');

app.use(helmet());

app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') ?? '*',
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

// ── Rate limiting ─────────────────────────────────────────────

const windowMs = parseInt(process.env.RATE_LIMIT_WINDOW_MS ?? '900000'); // 15 min default
const max      = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS ?? '100');

logger.debug(`🚀 [App] Rate limiter — window=${windowMs}ms max=${max} requests`);

const limiter = rateLimit({
  windowMs,
  max,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests. Please slow down and try again later.',
  },
  handler: (req, res, _next, options) => {
    logger.warn(`🚫 [RateLimit] Hit by IP=${req.ip} on ${req.method} ${req.path}`);
    res.status(options.statusCode).json(options.message);
  },
});

app.use('/api', limiter);

// ── Body parsing ──────────────────────────────────────────────

logger.debug('[App] Applying body parsers...');
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// ── HTTP access log (morgan) ──────────────────────────────────

app.use(morgan('combined', {
  stream: { write: (msg: string) => logger.http(msg.trim()) },
}));

// ── Per-request debug logger ──────────────────────────────────

app.use(requestLogger);

// ── Health check (unauthenticated) ───────────────────────────

app.get('/health', (_req: Request, res: Response) => {
  logger.debug('🏥 [App] Health check hit');
  res.json({
    success: true,
    message: 'Finance Dashboard API is running',
    timestamp: new Date().toISOString(),
    env: process.env.NODE_ENV,
    version: '1.0.0',
  });
});

// ── API routes ────────────────────────────────────────────────

logger.debug(' [App] Mounting route modules...');

app.use('/api/auth',         authRoutes);
app.use('/api/users',        userRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/dashboard',    dashboardRoutes);
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'Finance Dashboard API Docs',
  swaggerOptions: { persistAuthorization: true },
}));

app.get('/api/docs.json', (_req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});
logger.info(' [App] All routes mounted');

// ── Error handlers (MUST be last) ────────────────────────────

app.use(notFound);
app.use(globalErrorHandler);

logger.debug(' [App] Express application fully configured');

export default app;
