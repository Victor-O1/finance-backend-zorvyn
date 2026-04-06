-- ── Extensions ───────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── Enums ────────────────────────────────────────────────────

CREATE TYPE user_role AS ENUM ('viewer', 'analyst', 'admin');
CREATE TYPE user_status AS ENUM ('active', 'inactive');
CREATE TYPE transaction_type AS ENUM ('income', 'expense');

-- ── users ─────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS users (
  id            UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
  email         TEXT          NOT NULL UNIQUE,
  password_hash TEXT          NOT NULL,
  full_name     TEXT          NOT NULL,
  role          user_role     NOT NULL DEFAULT 'viewer',
  status        user_status   NOT NULL DEFAULT 'active',
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- Fast lookups by email (login)
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- ── transactions ──────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS transactions (
  id          UUID              PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID              NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount      NUMERIC(15, 2)    NOT NULL CHECK (amount > 0),
  type        transaction_type  NOT NULL,
  category    TEXT              NOT NULL,
  date        DATE              NOT NULL,
  notes       TEXT,
  deleted_at  TIMESTAMPTZ,      -- NULL = active; set = soft-deleted
  created_at  TIMESTAMPTZ       NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ       NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transactions_user_id    ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_type       ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_transactions_category   ON transactions(category);
CREATE INDEX IF NOT EXISTS idx_transactions_date       ON transactions(date DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_deleted_at ON transactions(deleted_at);

CREATE INDEX IF NOT EXISTS idx_transactions_active_date
  ON transactions(type, date DESC)
  WHERE deleted_at IS NULL;


CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_transactions_updated_at
  BEFORE UPDATE ON transactions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ── Row Level Security ─────────────────────────────────────────
--  NOTE: We use the service-role key server-side (bypasses RLS). RLS is bascially Row Level Security, which is a PostgreSQL feature that allows to control access to rows in a table

ALTER TABLE users        ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- Deny all access via anon key (server always uses service role)
CREATE POLICY "deny_all_users"        ON users        FOR ALL USING (false);
CREATE POLICY "deny_all_transactions" ON transactions FOR ALL USING (false);

-- ── Seed: initial admin user ───────────────────────────────────
--  Password: Admin@1234  (bcrypt hash — change on first login!)

INSERT INTO users (email, password_hash, full_name, role, status)
VALUES (
  'admin@finance.dev',
  '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQyCkJrDdUCKxpCKvJG6Kq5zW',
  'System Administrator',
  'admin',
  'active'
) ON CONFLICT (email) DO NOTHING;

-- ── Sample data (optional) ─────────────

-- Get the admin's UUID first then seed sample transactions:
-- INSERT INTO transactions (user_id, amount, type, category, date, notes) VALUES
--   ('<admin-uuid>', 5000.00, 'income',  'Salary',        '2026-03-01', 'Monthly salary'),
--   ('<admin-uuid>', 1200.00, 'expense', 'Rent',          '2026-03-02', 'March rent'),
--   ('<admin-uuid>', 150.00,  'expense', 'Groceries',     '2026-03-05', 'Weekly shop'),
--   ('<admin-uuid>', 800.00,  'income',  'Freelance',     '2026-03-10', 'Web project'),
--   ('<admin-uuid>', 60.00,   'expense', 'Utilities',     '2026-03-15', 'Electricity'),
--   ('<admin-uuid>', 200.00,  'expense', 'Entertainment', '2026-03-20', 'Concerts & dining');
