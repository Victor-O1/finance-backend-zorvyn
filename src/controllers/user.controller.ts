
import { Request, Response, NextFunction } from 'express';
import {
  listUsers,
  getUserById,
  updateUser,
  deleteUser,
} from '../services/user.service';
import { sendSuccess, sendError } from '../utils/response';
import { UserStatus, UpdateUserDTO } from '../types';
import logger from '../utils/logger';


export async function getUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
  logger.debug('👥 [UserController] getUsers() called', { query: req.query });

  try {
    const page  = parseInt(req.query['page']  as string) || 1;
    const limit = parseInt(req.query['limit'] as string) || 20;

    logger.debug(`👥 [UserController] Fetching users — page=${page} limit=${limit}`);

    const { users, total } = await listUsers(page, limit);

    logger.info(`👥 [UserController] Fetched ${users.length} users (total=${total})`);

    sendSuccess(res, 'Users fetched', users, 200, {
      page,
      limit,
      total,
      total_pages: Math.ceil(total / limit),
    });
  } catch (err) {
    next(err);
  }
}


export async function getUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  const { id } = req.params;
  logger.debug(`👥 [UserController] getUser() — id=${id}`);

  try {
    const user = await getUserById(id);
    if (!user) {
      logger.warn(`👥 [UserController] User not found — id=${id}`);
      sendError(res, 'User not found.', 404);
      return;
    }

    logger.info(`👥 [UserController] User fetched — id=${id}`);
    sendSuccess(res, 'User fetched', user);
  } catch (err) {
    next(err);
  }
}


export async function patchUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  const { id } = req.params;
  logger.debug(`👥 [UserController] patchUser() — id=${id}`, { body: req.body });

  try {
    // Prevent an admin from demoting themselves if they're the only admin (simple guard)
    if (id === req.user!.userId && req.body.role && req.body.role !== req.user!.role) {
      logger.warn(`👥 [UserController] Self-role change attempted — userId=${id}`);
      sendError(res, 'You cannot change your own role.', 403);
      return;
    }

    const dto: UpdateUserDTO = {
      full_name: req.body.full_name,
      role:      req.body.role,
      status:    req.body.status,
    };

    const user = await updateUser(id, dto);
    logger.info(`👥 [UserController] User updated — id=${id}`);
    sendSuccess(res, 'User updated', user);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '';
    if (message === 'USER_NOT_FOUND') { sendError(res, 'User not found.', 404); return; }
    next(err);
  }
}


export async function removeUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  const { id } = req.params;
  logger.debug(`👥 [UserController] removeUser() — id=${id}`);

  try {
    // Prevent self-deletion
    if (id === req.user!.userId) {
      logger.warn(`👥 [UserController] Self-deletion attempted — userId=${id}`);
      sendError(res, 'You cannot delete your own account.', 403);
      return;
    }

    await deleteUser(id);
    logger.info(`👥 [UserController] User deleted — id=${id}`);
    sendSuccess(res, 'User deleted successfully');
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '';
    if (message === 'USER_NOT_FOUND') { sendError(res, 'User not found.', 404); return; }
    next(err);
  }
}


export async function toggleUserStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  const { id } = req.params;
  logger.debug(`👥 [UserController] toggleUserStatus() — id=${id}`);

  try {
    const currentUser = await getUserById(id);
    if (!currentUser) {
      sendError(res, 'User not found.', 404);
      return;
    }

    const newStatus = currentUser.status === UserStatus.ACTIVE
      ? UserStatus.INACTIVE
      : UserStatus.ACTIVE;

    logger.debug(`👥 [UserController] Toggling status: ${currentUser.status} → ${newStatus}`);

    const updated = await updateUser(id, { status: newStatus });
    logger.info(`👥 [UserController] Status toggled — id=${id} newStatus=${newStatus}`);
    sendSuccess(res, `User status set to ${newStatus}`, updated);
  } catch (err) {
    next(err);
  }
}
