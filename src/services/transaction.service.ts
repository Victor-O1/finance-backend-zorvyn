

import { supabaseAdmin } from '../config/supabase';
import {
  DBTransaction,
  CreateTransactionDTO,
  UpdateTransactionDTO,
  TransactionFilters,
} from '../types';
import logger from '../utils/logger';

const TABLE = 'transactions';

// ── Create ────────────────────────────────────────────────────

export async function createTransaction(
  userId: string,
  dto: CreateTransactionDTO,
): Promise<DBTransaction> {
  logger.debug(`💸 [TransactionService] createTransaction() — userId=${userId}`, { dto });

  // Validate amount is positive
  if (dto.amount <= 0) {
    logger.warn(`💸 [TransactionService] Invalid amount: ${dto.amount} (must be > 0)`);
    throw new Error('INVALID_AMOUNT');
  }

  const record = {
    user_id:  userId,
    amount:   dto.amount,
    type:     dto.type,
    category: dto.category.trim(),
    date:     dto.date,
    notes:    dto.notes?.trim() ?? null,
    deleted_at: null,
  };

  logger.debug('💸 [TransactionService] Inserting transaction into DB...', { record });

  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .insert(record)
    .select()
    .single();

  if (error || !data) {
    logger.error('💸 [TransactionService] DB insert failed:', { error });
    throw new Error('Failed to create transaction');
  }

  logger.info(`💸 [TransactionService] ✅ Transaction created — id=${data.id} amount=${data.amount} type=${data.type}`);
  return data as DBTransaction;
}

// ── Get single ────────────────────────────────────────────────

export async function getTransactionById(id: string): Promise<DBTransaction | null> {
  logger.debug(`💸 [TransactionService] getTransactionById() — id=${id}`);

  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .select('*')
    .eq('id', id)
    .is('deleted_at', null)
    .maybeSingle();

  if (error) {
    logger.error(`💸 [TransactionService] DB error fetching id=${id}:`, { error });
    throw new Error('Database error');
  }

  logger.debug(`💸 [TransactionService] Result: ${data ? 'FOUND' : 'NOT FOUND'}`);
  return data as DBTransaction | null;
}

// ── List with filters + pagination ────────────────────────────

export async function listTransactions(
  filters: TransactionFilters,
): Promise<{ transactions: DBTransaction[]; total: number }> {
  logger.debug('💸 [TransactionService] listTransactions() called', { filters });

  const page  = filters.page  ?? 1;
  const limit = filters.limit ?? 20;
  const from  = (page - 1) * limit;
  const to    = from + limit - 1;

  logger.debug(`💸 [TransactionService] Pagination — page=${page} limit=${limit} range=${from}..${to}`);

  let query = supabaseAdmin
    .from(TABLE)
    .select('*', { count: 'exact' })
    .order('date', { ascending: false })
    .range(from, to);

  // Soft-delete filter
  if (!filters.include_deleted) {
    logger.debug('💸 [TransactionService] Excluding soft-deleted records');
    query = query.is('deleted_at', null);
  }

  // Apply optional filters
  if (filters.type) {
    logger.debug(`💸 [TransactionService] Filter — type=${filters.type}`);
    query = query.eq('type', filters.type);
  }

  if (filters.category) {
    logger.debug(`💸 [TransactionService] Filter — category=${filters.category}`);
    query = query.ilike('category', `%${filters.category}%`);
  }

  if (filters.date_from) {
    logger.debug(`💸 [TransactionService] Filter — date_from=${filters.date_from}`);
    query = query.gte('date', filters.date_from);
  }

  if (filters.date_to) {
    logger.debug(`💸 [TransactionService] Filter — date_to=${filters.date_to}`);
    query = query.lte('date', filters.date_to);
  }

  const { data, error, count } = await query;

  if (error) {
    logger.error('💸 [TransactionService] DB error listing transactions:', { error });
    throw new Error('Database error while listing transactions');
  }

  logger.debug(`💸 [TransactionService] Fetched ${data?.length} transactions (total=${count})`);
  return {
    transactions: (data ?? []) as DBTransaction[],
    total:        count ?? 0,
  };
}

// ── Update ────────────────────────────────────────────────────

export async function updateTransaction(
  id: string,
  dto: UpdateTransactionDTO,
): Promise<DBTransaction> {
  logger.debug(`💸 [TransactionService] updateTransaction() — id=${id}`, { dto });

  const existing = await getTransactionById(id);
  if (!existing) {
    logger.warn(`💸 [TransactionService] updateTransaction — not found: id=${id}`);
    throw new Error('TRANSACTION_NOT_FOUND');
  }

  if (dto.amount !== undefined && dto.amount <= 0) {
    logger.warn(`💸 [TransactionService] Invalid amount in update: ${dto.amount}`);
    throw new Error('INVALID_AMOUNT');
  }

  const updates = {
    ...dto,
    category:   dto.category?.trim(),
    notes:      dto.notes?.trim() ?? existing.notes,
    updated_at: new Date().toISOString(),
  };

  logger.debug('💸 [TransactionService] Applying updates...', { updates });

  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error || !data) {
    logger.error(`💸 [TransactionService] DB update failed for id=${id}:`, { error });
    throw new Error('Failed to update transaction');
  }

  logger.info(`💸 [TransactionService] ✅ Transaction updated — id=${id}`);
  return data as DBTransaction;
}

// ── Soft delete ───────────────────────────────────────────────

export async function softDeleteTransaction(id: string): Promise<void> {
  logger.debug(`💸 [TransactionService] softDeleteTransaction() — id=${id}`);

  const existing = await getTransactionById(id);
  if (!existing) {
    logger.warn(`💸 [TransactionService] softDelete — not found: id=${id}`);
    throw new Error('TRANSACTION_NOT_FOUND');
  }

  const { error } = await supabaseAdmin
    .from(TABLE)
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id);

  if (error) {
    logger.error(`💸 [TransactionService] DB soft-delete failed for id=${id}:`, { error });
    throw new Error('Failed to delete transaction');
  }

  logger.info(`💸 [TransactionService] ✅ Transaction soft-deleted — id=${id}`);
}

// ── Restore soft-deleted ──────────────────────────────────────

export async function restoreTransaction(id: string): Promise<DBTransaction> {
  logger.debug(`💸 [TransactionService] restoreTransaction() — id=${id}`);

  // Need to include deleted records here
  const { data: existing, error: findError } = await supabaseAdmin
    .from(TABLE)
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (findError || !existing) {
    logger.warn(`💸 [TransactionService] restore — not found: id=${id}`);
    throw new Error('TRANSACTION_NOT_FOUND');
  }

  if (!(existing as DBTransaction).deleted_at) {
    logger.warn(`💸 [TransactionService] restore — transaction not deleted: id=${id}`);
    throw new Error('TRANSACTION_NOT_DELETED');
  }

  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .update({ deleted_at: null, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error || !data) {
    logger.error(`💸 [TransactionService] DB restore failed for id=${id}:`, { error });
    throw new Error('Failed to restore transaction');
  }

  logger.info(`💸 [TransactionService] ✅ Transaction restored — id=${id}`);
  return data as DBTransaction;
}
