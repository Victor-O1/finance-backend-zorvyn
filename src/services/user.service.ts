
import bcrypt from 'bcryptjs';
import { supabaseAdmin } from '../config/supabase';
import {
  DBUser,
  PublicUser,
  CreateUserDTO,
  UpdateUserDTO,
  UserRole,
  UserStatus,
} from '../types';
import logger from '../utils/logger';

const TABLE = 'users';
const SALT_ROUNDS = 12;

// ── Helpers ───────────────────────────────────────────────────

function stripPassword(user: DBUser): PublicUser {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password_hash, ...safe } = user;
  return safe;
}

// ── Create user ───────────────────────────────────────────────

export async function createUser(dto: CreateUserDTO): Promise<PublicUser> {
  logger.debug(`👤 [UserService] createUser() called — email=${dto.email} role=${dto.role}`);

  // 1. Check for existing email
  logger.debug(`👤 [UserService] Checking if email already exists: ${dto.email}`);
  const { data: existing, error: findError } = await supabaseAdmin
    .from(TABLE)
    .select('id')
    .eq('email', dto.email)
    .maybeSingle();

  if (findError) {
    logger.error('👤 [UserService] DB error while checking email uniqueness:', { findError });
    throw new Error('Database error while checking email');
  }

  if (existing) {
    logger.warn(`👤 [UserService] Email already in use: ${dto.email}`);
    throw new Error('EMAIL_TAKEN');
  }

  // 2. Hash password
  logger.debug(`👤 [UserService] Hashing password with bcrypt (rounds=${SALT_ROUNDS})...`);
  const password_hash = await bcrypt.hash(dto.password, SALT_ROUNDS);
  logger.debug('👤 [UserService] Password hashed successfully');

  // 3. Insert
  const newUser = {
    email:         dto.email,
    password_hash,
    full_name:     dto.full_name,
    role:          dto.role ?? UserRole.VIEWER,
    status:        UserStatus.ACTIVE,
  };

  logger.debug('👤 [UserService] Inserting new user into DB...', {
    email: newUser.email,
    role:  newUser.role,
  });

  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .insert(newUser)
    .select()
    .single();

  if (error || !data) {
    logger.error('👤 [UserService] DB insert failed:', { error });
    throw new Error('Failed to create user');
  }

  logger.info(`👤 [UserService] ✅ User created — id=${data.id} email=${data.email}`);
  return stripPassword(data as DBUser);
}

// ── Get user by ID ────────────────────────────────────────────

export async function getUserById(id: string): Promise<PublicUser | null> {
  logger.debug(`👤 [UserService] getUserById() — id=${id}`);

  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    logger.error(`👤 [UserService] DB error fetching user id=${id}:`, { error });
    throw new Error('Database error while fetching user');
  }

  if (!data) {
    logger.debug(`👤 [UserService] User not found: id=${id}`);
    return null;
  }

  logger.debug(`👤 [UserService] User found: id=${data.id} email=${data.email}`);
  return stripPassword(data as DBUser);
}

// ── Get user by email (includes hash — internal use only) ─────

export async function getUserByEmailWithHash(email: string): Promise<DBUser | null> {
  logger.debug(`👤 [UserService] getUserByEmailWithHash() — email=${email}`);

  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .select('*')
    .eq('email', email)
    .maybeSingle();

  if (error) {
    logger.error('👤 [UserService] DB error fetching user by email:', { error });
    throw new Error('Database error while fetching user');
  }

  logger.debug(`👤 [UserService] Result: ${data ? 'FOUND' : 'NOT FOUND'}`);
  return data as DBUser | null;
}

// ── List all users ────────────────────────────────────────────

export async function listUsers(page = 1, limit = 20): Promise<{ users: PublicUser[]; total: number }> {
  logger.debug(`👤 [UserService] listUsers() — page=${page} limit=${limit}`);

  const from = (page - 1) * limit;
  const to   = from + limit - 1;

  logger.debug(`👤 [UserService] Supabase range: from=${from} to=${to}`);

  const { data, error, count } = await supabaseAdmin
    .from(TABLE)
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) {
    logger.error('👤 [UserService] DB error listing users:', { error });
    throw new Error('Database error while listing users');
  }

  logger.debug(`👤 [UserService] Fetched ${data?.length} users (total=${count})`);
  return {
    users: (data as DBUser[]).map(stripPassword),
    total: count ?? 0,
  };
}

// ── Update user ───────────────────────────────────────────────

export async function updateUser(id: string, dto: UpdateUserDTO): Promise<PublicUser> {
  logger.debug(`👤 [UserService] updateUser() — id=${id}`, { dto });

  // Confirm user exists first
  const existing = await getUserById(id);
  if (!existing) {
    logger.warn(`👤 [UserService] updateUser — user not found: id=${id}`);
    throw new Error('USER_NOT_FOUND');
  }

  logger.debug(`👤 [UserService] Applying update to user id=${id}...`);

  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .update({ ...dto, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error || !data) {
    logger.error(`👤 [UserService] DB update failed for id=${id}:`, { error });
    throw new Error('Failed to update user');
  }

  logger.info(`👤 [UserService] ✅ User updated — id=${id}`);
  return stripPassword(data as DBUser);
}

// ── Delete user (hard) ────────────────────────────────────────

export async function deleteUser(id: string): Promise<void> {
  logger.debug(`👤 [UserService] deleteUser() — id=${id}`);

  const existing = await getUserById(id);
  if (!existing) {
    logger.warn(`👤 [UserService] deleteUser — user not found: id=${id}`);
    throw new Error('USER_NOT_FOUND');
  }

  const { error } = await supabaseAdmin.from(TABLE).delete().eq('id', id);

  if (error) {
    logger.error(`👤 [UserService] DB delete failed for id=${id}:`, { error });
    throw new Error('Failed to delete user');
  }

  logger.info(`👤 [UserService] ✅ User deleted — id=${id}`);
}

// ── Verify credentials ────────────────────────────────────────

export async function verifyCredentials(
  email: string,
  password: string,
): Promise<PublicUser | null> {
  logger.debug(`👤 [UserService] verifyCredentials() — email=${email}`);

  const user = await getUserByEmailWithHash(email);

  if (!user) {
    logger.warn(`👤 [UserService] verifyCredentials — no user for email=${email}`);
    return null;
  }

  logger.debug(`👤 [UserService] User found — comparing password hash...`);
  const match = await bcrypt.compare(password, user.password_hash);

  if (!match) {
    logger.warn(`👤 [UserService] verifyCredentials — password mismatch for email=${email}`);
    return null;
  }

  if (user.status !== UserStatus.ACTIVE) {
    logger.warn(`👤 [UserService] verifyCredentials — account inactive: email=${email}`);
    throw new Error('ACCOUNT_INACTIVE');
  }

  logger.info(`👤 [UserService] ✅ Credentials verified for email=${email}`);
  return stripPassword(user);
}
