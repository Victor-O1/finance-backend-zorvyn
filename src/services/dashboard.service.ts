

import { supabaseAdmin } from '../config/supabase';
import {
  DashboardSummary,
  CategoryTotal,
  MonthlyTrend,
  RecentActivity,
  TransactionType,
  DBTransaction,
} from '../types';
import logger from '../utils/logger';

const TABLE = 'transactions';

// ── Summary (totals) ──────────────────────────────────────────

export async function getDashboardSummary(
  dateFrom?: string,
  dateTo?: string,
): Promise<DashboardSummary> {
  logger.debug(' [DashboardService] getDashboardSummary() called', { dateFrom, dateTo });

  // Fetch all non-deleted records in range (Supabase doesn't have SUM natively via JS SDK,
  // so we pull records and aggregate in-memory for transparency)
  let query = supabaseAdmin
    .from(TABLE)
    .select('amount, type')
    .is('deleted_at', null);

  if (dateFrom) {
    logger.debug(` [DashboardService] Applying date_from filter: ${dateFrom}`);
    query = query.gte('date', dateFrom);
  }
  if (dateTo) {
    logger.debug(` [DashboardService] Applying date_to filter: ${dateTo}`);
    query = query.lte('date', dateTo);
  }

  const { data, error } = await query;

  if (error) {
    logger.error(' [DashboardService] DB error in getDashboardSummary:', { error });
    throw new Error('Database error while computing summary');
  }

  logger.debug(` [DashboardService] Fetched ${data?.length} records for aggregation`);

  let total_income = 0;
  let total_expenses = 0;

  for (const row of (data ?? []) as Pick<DBTransaction, 'amount' | 'type'>[]) {
    if (row.type === TransactionType.INCOME) {
      total_income += row.amount;
    } else {
      total_expenses += row.amount;
    }
  }

  const summary: DashboardSummary = {
    total_income:      parseFloat(total_income.toFixed(2)),
    total_expenses:    parseFloat(total_expenses.toFixed(2)),
    net_balance:       parseFloat((total_income - total_expenses).toFixed(2)),
    transaction_count: (data ?? []).length,
  };

  logger.debug(' [DashboardService] Summary computed:', { summary });
  return summary;
}

// ── Category totals ───────────────────────────────────────────

export async function getCategoryTotals(
  dateFrom?: string,
  dateTo?: string,
): Promise<CategoryTotal[]> {
  logger.debug(' [DashboardService] getCategoryTotals() called', { dateFrom, dateTo });

  let query = supabaseAdmin
    .from(TABLE)
    .select('amount, type, category')
    .is('deleted_at', null);

  if (dateFrom) query = query.gte('date', dateFrom);
  if (dateTo)   query = query.lte('date', dateTo);

  const { data, error } = await query;

  if (error) {
    logger.error(' [DashboardService] DB error in getCategoryTotals:', { error });
    throw new Error('Database error while computing category totals');
  }

  logger.debug(` [DashboardService] Aggregating categories from ${data?.length} records`);

  // Group by category + type
  const map = new Map<string, CategoryTotal>();

  for (const row of (data ?? []) as Pick<DBTransaction, 'amount' | 'type' | 'category'>[]) {
    const key = `${row.category}::${row.type}`;
    const existing = map.get(key);
    if (existing) {
      existing.total += row.amount;
      existing.count += 1;
    } else {
      map.set(key, {
        category: row.category,
        type:     row.type as TransactionType,
        total:    row.amount,
        count:    1,
      });
    }
  }

  const result = Array.from(map.values()).map(c => ({
    ...c,
    total: parseFloat(c.total.toFixed(2)),
  }));

  // Sort by total descending
  result.sort((a, b) => b.total - a.total);

  logger.debug(` [DashboardService] ${result.length} category groups computed`);
  return result;
}

// ── Monthly trends ────────────────────────────────────────────

export async function getMonthlyTrends(months = 12): Promise<MonthlyTrend[]> {
  logger.debug(` [DashboardService] getMonthlyTrends() — last ${months} months`);

  // Calculate start date
  const startDate = new Date();
  startDate.setMonth(startDate.getMonth() - months + 1);
  startDate.setDate(1);
  const dateFrom = startDate.toISOString().split('T')[0];

  logger.debug(` [DashboardService] Fetching from date: ${dateFrom}`);

  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .select('amount, type, date')
    .is('deleted_at', null)
    .gte('date', dateFrom)
    .order('date', { ascending: true });

  if (error) {
    logger.error(' [DashboardService] DB error in getMonthlyTrends:', { error });
    throw new Error('Database error while computing monthly trends');
  }

  logger.debug(` [DashboardService] Aggregating ${data?.length} records into monthly buckets`);

  // Bucket by year-month
  const map = new Map<string, MonthlyTrend>();

  for (const row of (data ?? []) as Pick<DBTransaction, 'amount' | 'type' | 'date'>[]) {
    const d     = new Date(row.date);
    const year  = d.getFullYear();
    const month = d.getMonth() + 1;
    const key   = `${year}-${String(month).padStart(2, '0')}`;

    if (!map.has(key)) {
      map.set(key, { year, month, income: 0, expense: 0, net: 0 });
    }

    const bucket = map.get(key)!;
    if (row.type === TransactionType.INCOME) {
      bucket.income += row.amount;
    } else {
      bucket.expense += row.amount;
    }
  }

  // Finalise net and round
  const result = Array.from(map.values()).map(b => ({
    ...b,
    income:  parseFloat(b.income.toFixed(2)),
    expense: parseFloat(b.expense.toFixed(2)),
    net:     parseFloat((b.income - b.expense).toFixed(2)),
  }));

  result.sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    return a.month - b.month;
  });

  logger.debug(` [DashboardService] ${result.length} monthly buckets computed`);
  return result;
}

// ── Recent activity ───────────────────────────────────────────

export async function getRecentActivity(limit = 10): Promise<RecentActivity[]> {
  logger.debug(` [DashboardService] getRecentActivity() — limit=${limit}`);

  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .select('id, amount, type, category, date, notes, created_at')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    logger.error(' [DashboardService] DB error in getRecentActivity:', { error });
    throw new Error('Database error while fetching recent activity');
  }

  logger.debug(` [DashboardService] Fetched ${data?.length} recent activities`);
  return (data ?? []) as RecentActivity[];
}

// ── Weekly summary ────────────────────────────────────────────

export async function getWeeklySummary(): Promise<DashboardSummary> {
  logger.debug(' [DashboardService] getWeeklySummary() — computing last 7 days');

  const to   = new Date().toISOString().split('T')[0];
  const from = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  logger.debug(` [DashboardService] Weekly range: ${from} → ${to}`);
  return getDashboardSummary(from, to);
}
