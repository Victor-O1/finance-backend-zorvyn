// src/types/index.ts
// ─────────────────────────────────────────────────────────────
//  Central type definitions — every entity, enum, and DTO lives
//  here so we have ONE source of truth.
// ─────────────────────────────────────────────────────────────

// ── Roles ────────────────────────────────────────────────────
export enum UserRole {
  VIEWER  = 'viewer',   // read-only dashboard access
  ANALYST = 'analyst',  // read + insights/summaries
  ADMIN   = 'admin',    // full CRUD + user management
}

// ── User Status ───────────────────────────────────────────────
export enum UserStatus {
  ACTIVE   = 'active',
  INACTIVE = 'inactive',
}

// ── Transaction types ─────────────────────────────────────────
export enum TransactionType {
  INCOME  = 'income',
  EXPENSE = 'expense',
}

// ── DB Row shapes (mirror your Supabase schema) ───────────────

export interface DBUser {
  id:            string;
  email:         string;
  password_hash: string;
  full_name:     string;
  role:          UserRole;
  status:        UserStatus;
  created_at:    string;
  updated_at:    string;
}

export interface DBTransaction {
  id:          string;
  user_id:     string;       // who created the record
  amount:      number;       // always positive; sign derived from type
  type:        TransactionType;
  category:    string;
  date:        string;       // ISO date string YYYY-MM-DD
  notes:       string | null;
  deleted_at:  string | null; // soft-delete
  created_at:  string;
  updated_at:  string;
}

// ── Safe public shapes (no password_hash) ─────────────────────

export type PublicUser = Omit<DBUser, 'password_hash'>;

// ── DTOs ──────────────────────────────────────────────────────

export interface CreateUserDTO {
  email:     string;
  password:  string;
  full_name: string;
  role?:     UserRole;
}

export interface UpdateUserDTO {
  full_name?: string;
  role?:      UserRole;
  status?:    UserStatus;
}

export interface LoginDTO {
  email:    string;
  password: string;
}

export interface CreateTransactionDTO {
  amount:   number;
  type:     TransactionType;
  category: string;
  date:     string;
  notes?:   string;
}

export interface UpdateTransactionDTO {
  amount?:   number;
  type?:     TransactionType;
  category?: string;
  date?:     string;
  notes?:    string;
}

export interface TransactionFilters {
  type?:          TransactionType;
  category?:      string;
  date_from?:     string;
  date_to?:       string;
  page?:          number;
  limit?:         number;
  include_deleted?: boolean;
}

// ── JWT Payload ───────────────────────────────────────────────

export interface JWTPayload {
  userId: string;
  email:  string;
  role:   UserRole;
  iat?:   number;
  exp?:   number;
}

// ── Express augmentation ──────────────────────────────────────

declare global {
  namespace Express {
    interface Request {
      user?: JWTPayload;
    }
  }
}

// ── API Response wrapper ──────────────────────────────────────

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?:   T;
  errors?: unknown[];
  meta?:   PaginationMeta;
}

export interface PaginationMeta {
  page:        number;
  limit:       number;
  total:       number;
  total_pages: number;
}

// ── Dashboard ─────────────────────────────────────────────────

export interface DashboardSummary {
  total_income:    number;
  total_expenses:  number;
  net_balance:     number;
  transaction_count: number;
}

export interface CategoryTotal {
  category:    string;
  type:        TransactionType;
  total:       number;
  count:       number;
}

export interface MonthlyTrend {
  year:    number;
  month:   number;
  income:  number;
  expense: number;
  net:     number;
}

export interface RecentActivity {
  id:       string;
  amount:   number;
  type:     TransactionType;
  category: string;
  date:     string;
  notes:    string | null;
  created_at: string;
}
