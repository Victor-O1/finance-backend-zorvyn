
import { Request, Response, NextFunction } from 'express';
import {
  getDashboardSummary,
  getCategoryTotals,
  getMonthlyTrends,
  getRecentActivity,
  getWeeklySummary,
} from '../services/dashboard.service';
import { sendSuccess } from '../utils/response';
import logger from '../utils/logger';


export async function summary(req: Request, res: Response, next: NextFunction): Promise<void> {
  logger.debug(' [DashboardController] summary() called', { query: req.query });

  try {
    const dateFrom = req.query['date_from'] as string | undefined;
    const dateTo   = req.query['date_to']   as string | undefined;

    logger.debug(` [DashboardController] Date range: ${dateFrom ?? 'ALL'} → ${dateTo ?? 'ALL'}`);

    const data = await getDashboardSummary(dateFrom, dateTo);

    logger.info(' [DashboardController]  Summary computed:', { data });
    sendSuccess(res, 'Dashboard summary fetched', data);
  } catch (err) {
    next(err);
  }
}


export async function categories(req: Request, res: Response, next: NextFunction): Promise<void> {
  logger.debug(' [DashboardController] categories() called', { query: req.query });

  try {
    const dateFrom = req.query['date_from'] as string | undefined;
    const dateTo   = req.query['date_to']   as string | undefined;

    const data = await getCategoryTotals(dateFrom, dateTo);

    logger.info(` [DashboardController]  ${data.length} category groups returned`);
    sendSuccess(res, 'Category totals fetched', data);
  } catch (err) {
    next(err);
  }
}


export async function trends(req: Request, res: Response, next: NextFunction): Promise<void> {
  logger.debug(' [DashboardController] trends() called', { query: req.query });

  try {
    const months = parseInt(req.query['months'] as string) || 12;
    logger.debug(` [DashboardController] Requesting trends for last ${months} months`);

    const data = await getMonthlyTrends(months);

    logger.info(` [DashboardController]  ${data.length} monthly trend buckets returned`);
    sendSuccess(res, 'Monthly trends fetched', data);
  } catch (err) {
    next(err);
  }
}


export async function recent(req: Request, res: Response, next: NextFunction): Promise<void> {
  logger.debug(' [DashboardController] recent() called', { query: req.query });

  try {
    const limit = parseInt(req.query['limit'] as string) || 10;
    logger.debug(` [DashboardController] Fetching ${limit} most recent transactions`);

    const data = await getRecentActivity(limit);

    logger.info(` [DashboardController]  ${data.length} recent activities returned`);
    sendSuccess(res, 'Recent activity fetched', data);
  } catch (err) {
    next(err);
  }
}


export async function weekly(req: Request, res: Response, next: NextFunction): Promise<void> {
  logger.debug(' [DashboardController] weekly() called');

  try {
    const data = await getWeeklySummary();
    logger.info(' [DashboardController]  Weekly summary computed:', { data });
    sendSuccess(res, 'Weekly summary fetched', data);
  } catch (err) {
    next(err);
  }
}
