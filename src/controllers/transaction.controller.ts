

import { Request, Response, NextFunction } from 'express';
import {
  createTransaction,
  getTransactionById,
  listTransactions,
  updateTransaction,
  softDeleteTransaction,
  restoreTransaction,
} from '../services/transaction.service';
import { sendSuccess, sendError } from '../utils/response';
import { CreateTransactionDTO, UpdateTransactionDTO, TransactionFilters, TransactionType } from '../types';
import logger from '../utils/logger';


export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  logger.debug(' [TransactionController] create() called', { body: req.body });

  try {
    const dto: CreateTransactionDTO = {
      amount:   parseFloat(req.body.amount),
      type:     req.body.type,
      category: req.body.category,
      date:     req.body.date,
      notes:    req.body.notes,
    };

    logger.debug(' [TransactionController] DTO assembled:', { dto });

    const transaction = await createTransaction(req.user!.userId, dto);

    logger.info(` [TransactionController]  Transaction created — id=${transaction.id}`);
    sendSuccess(res, 'Transaction created', transaction, 201);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '';
    if (message === 'INVALID_AMOUNT') {
      sendError(res, 'Amount must be a positive number.', 400);
      return;
    }
    next(err);
  }
}


export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  logger.debug(' [TransactionController] list() called', { query: req.query });

  try {
    const filters: TransactionFilters = {
      type:             req.query['type'] as TransactionType | undefined,
      category:         req.query['category'] as string | undefined,
      date_from:        req.query['date_from'] as string | undefined,
      date_to:          req.query['date_to'] as string | undefined,
      page:             parseInt(req.query['page'] as string) || 1,
      limit:            parseInt(req.query['limit'] as string) || 20,
      include_deleted:  req.query['include_deleted'] === 'true',
    };

    logger.debug(' [TransactionController] Parsed filters:', { filters });

    const { transactions, total } = await listTransactions(filters);

    logger.info(` [TransactionController]  Fetched ${transactions.length} transactions (total=${total})`);

    sendSuccess(res, 'Transactions fetched', transactions, 200, {
      page:        filters.page!,
      limit:       filters.limit!,
      total,
      total_pages: Math.ceil(total / filters.limit!),
    });
  } catch (err) {
    next(err);
  }
}


export async function getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
  const { id } = req.params;
  logger.debug(`[TransactionController] getOne() — id=${id}`);

  try {
    const transaction = await getTransactionById(id);
    if (!transaction) {
      logger.warn(`[TransactionController] Not found — id=${id}`);
      sendError(res, 'Transaction not found.', 404);
      return;
    }
    logger.info(`[TransactionController] Transaction fetched — id=${id}`);
    sendSuccess(res, 'Transaction fetched', transaction);
  } catch (err) {
    next(err);
  }
}


export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  const { id } = req.params;
  logger.debug(`[TransactionController] update() — id=${id}`, { body: req.body });

  try {
    const dto: UpdateTransactionDTO = {
      amount:   req.body.amount !== undefined ? parseFloat(req.body.amount) : undefined,
      type:     req.body.type,
      category: req.body.category,
      date:     req.body.date,
      notes:    req.body.notes,
    };

    const transaction = await updateTransaction(id, dto);
    logger.info(`[TransactionController] Transaction updated — id=${id}`);
    sendSuccess(res, 'Transaction updated', transaction);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '';
    if (message === 'TRANSACTION_NOT_FOUND') { sendError(res, 'Transaction not found.', 404); return; }
    if (message === 'INVALID_AMOUNT')         { sendError(res, 'Amount must be positive.', 400); return; }
    next(err);
  }
}


export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  const { id } = req.params;
  logger.debug(`[TransactionController] remove() (soft-delete) — id=${id}`);

  try {
    await softDeleteTransaction(id);
    logger.info(`[TransactionController]  Transaction soft-deleted — id=${id}`);
    sendSuccess(res, 'Transaction deleted (soft)');
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '';
    if (message === 'TRANSACTION_NOT_FOUND') { sendError(res, 'Transaction not found.', 404); return; }
    next(err);
  }
}


export async function restore(req: Request, res: Response, next: NextFunction): Promise<void> {
  const { id } = req.params;
  logger.debug(` [TransactionController] restore() — id=${id}`);

  try {
    const transaction = await restoreTransaction(id);
    logger.info(` [TransactionController]  Transaction restored — id=${id}`);
    sendSuccess(res, 'Transaction restored', transaction);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '';
    if (message === 'TRANSACTION_NOT_FOUND')  { sendError(res, 'Transaction not found.', 404); return; }
    if (message === 'TRANSACTION_NOT_DELETED') { sendError(res, 'Transaction is not deleted.', 400); return; }
    next(err);
  }
}
