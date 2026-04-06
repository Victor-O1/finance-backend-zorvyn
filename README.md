# Finance Dashboard Backend

A production-quality REST API for a finance dashboard system — built with **Node.js + Express + TypeScript + Supabase (PostgreSQL)**.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 18+ |
| Framework | Express 4 |
| Language | TypeScript 5 (strict mode) |
| Database | PostgreSQL via Supabase |
| Auth | JWT (jsonwebtoken) + bcrypt |
| Validation | express-validator |
| Logging | Winston (colour console + file) |
| Security | Helmet, CORS, express-rate-limit |

---

## Architecture Overview

```
src/
├── config/
│   └── supabase.ts          # Supabase client init (anon + admin)
├── controllers/
│   ├── auth.controller.ts   # Register, login, me
│   ├── user.controller.ts   # CRUD + status toggle
│   ├── transaction.controller.ts  # CRUD + soft-delete + restore
│   └── dashboard.controller.ts   # Aggregated analytics
├── middleware/
│   ├── auth.middleware.ts        # JWT authentication + role guard
│   ├── validate.middleware.ts    # express-validator result check
│   ├── error.middleware.ts       # 404 + global error handler
│   └── requestLogger.middleware.ts  # Per-request debug trace
├── models/
│   └── validators.ts        # express-validator chain definitions
├── routes/
│   ├── auth.routes.ts
│   ├── user.routes.ts
│   ├── transaction.routes.ts
│   └── dashboard.routes.ts
├── services/
│   ├── user.service.ts          # User DB operations
│   ├── transaction.service.ts   # Transaction DB operations
│   └── dashboard.service.ts     # Aggregation / analytics
├── types/
│   └── index.ts             # All interfaces, enums, DTOs
├── utils/
│   ├── logger.ts            # Winston logger instance
│   ├── jwt.ts               # Sign / verify helpers
│   └── response.ts          # Standardised API response helpers
├── app.ts                   # Express setup, middleware, routes
└── index.ts                 # Entry point, server start, graceful shutdown
```

**Design principles:**
- **Controller → Service → DB** — controllers handle HTTP in/out, services own business logic
- **Single source of truth** — all types live in `src/types/index.ts`
- **Centralised responses** — every route uses `sendSuccess` / `sendError` helpers
- **Debug everywhere** — `logger.debug(...)` at every meaningful step so you can trace any request end-to-end

---

## Roles & Access Control

| Action | Viewer | Analyst | Admin |
|---|:---:|:---:|:---:|
| View transactions | ✅ | ✅ | ✅ |
| View dashboard summary | ✅ | ✅ | ✅ |
| View weekly/recent | ✅ | ✅ | ✅ |
| View category totals | ❌ | ✅ | ✅ |
| View monthly trends | ❌ | ✅ | ✅ |
| Create transactions | ❌ | ✅ | ✅ |
| Update transactions | ❌ | ✅ | ✅ |
| Delete transactions (soft) | ❌ | ❌ | ✅ |
| Restore transactions | ❌ | ❌ | ✅ |
| Manage users | ❌ | ❌ | ✅ |

---

## Setup

### 1. Clone & install

```bash
git clone https://github.com/Victor-O1/finance-backend-zorvyn
cd finance-backend-zorvyn
npm install
```

### 2. Configure Supabase

1. Go to [app.supabase.com](https://app.supabase.com) → create a project
2. Go to **SQL Editor** and paste + run the contents of `supabase_schema.sql`
3. Go to **Project Settings → API** and copy your keys

### 3. Environment variables

```bash
cp .env.example .env
```

Fill in `.env`:

```env
PORT=3000
NODE_ENV=development

SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

JWT_SECRET=your-minimum-32-char-secret-here
JWT_EXPIRES_IN=7d
```

### 4. Run

```bash
# Development (hot-reload)
npm run dev

# Production build
npm run build && npm start
```

Server starts at `http://localhost:3000`
# See the swagger docs at `http://localhost:3000/api/docs`

---

## API Reference

### Base URL
```
http://localhost:3000/api
```

All protected routes require:
```
Authorization: Bearer <jwt_token>
```

All responses follow this shape:
```json
{
  "success": true,
  "message": "Human readable message",
  "data": { ... },
  "meta": { "page": 1, "limit": 20, "total": 100, "total_pages": 5 }
}
```

---

### Auth

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | ❌ | Create new user + get token |
| POST | `/auth/login` | ❌ | Login + get token |
| GET | `/auth/me` | ✅ | Current user profile |

**Register**
```json
POST /api/auth/register
{
  "email": "user@example.com",
  "password": "Password1",
  "full_name": "Jane Doe",
  "role": "analyst"
}
```

**Login**
```json
POST /api/auth/login
{
  "email": "admin@finance.dev",
  "password": "Admin@1234"
}
```

---

### Users (Admin only)

| Method | Path | Description |
|---|---|---|
| GET | `/users` | List all users (paginated) |
| GET | `/users/:id` | Get single user |
| PATCH | `/users/:id` | Update name / role / status |
| DELETE | `/users/:id` | Hard delete user |
| PATCH | `/users/:id/status` | Toggle active ↔ inactive |

**Query params for list:** `?page=1&limit=20`

---

### Transactions

| Method | Path | Role | Description |
|---|---|---|---|
| GET | `/transactions` | Viewer+ | List (paginated + filtered) |
| GET | `/transactions/:id` | Viewer+ | Single transaction |
| POST | `/transactions` | Analyst+ | Create |
| PATCH | `/transactions/:id` | Analyst+ | Update |
| DELETE | `/transactions/:id` | Admin | Soft delete |
| POST | `/transactions/:id/restore` | Admin | Restore soft-deleted |

**Filter params for list:**
```
?type=income&category=Salary&date_from=2026-01-01&date_to=2026-03-31&page=1&limit=20&include_deleted=false
```

**Create body:**
```json
{
  "amount": 5000.00,
  "type": "income",
  "category": "Salary",
  "date": "2026-04-01",
  "notes": "April salary"
}
```

---

### Dashboard

| Method | Path | Role | Description |
|---|---|---|---|
| GET | `/dashboard/summary` | Viewer+ | Total income, expenses, net, count |
| GET | `/dashboard/weekly` | Viewer+ | Last 7 days summary |
| GET | `/dashboard/recent` | Viewer+ | Last N transactions |
| GET | `/dashboard/categories` | Analyst+ | Totals grouped by category + type |
| GET | `/dashboard/trends` | Analyst+ | Monthly income/expense/net |

**Examples:**
```
GET /api/dashboard/summary?date_from=2026-01-01&date_to=2026-03-31
GET /api/dashboard/recent?limit=5
GET /api/dashboard/trends?months=6
```

---

## Logging

Every request prints a full trace to the console:

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
➡️  [Request] POST /api/auth/login
   Body: { "email": "admin@finance.dev", "password": "[REDACTED]" }
🔐 [Auth Middleware] authenticate() called
🔑 [JWT] Token valid — userId=abc role=admin
💸 [TransactionService] createTransaction() called...
✅ [Response] 201 SUCCESS — Transaction created
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

Log files: `logs/combined.log` and `logs/error.log`

---

## Assumptions & Decisions

- **Amount is always stored as a positive number.** Sign is derived from `type` (income/expense).
- **Soft delete** is used for transactions (sets `deleted_at`). Admin can restore. Users are hard-deleted.
- **Service-role key** is used server-side to bypass Supabase RLS. RLS policies are set to deny-all as a safety net against direct DB access via anon key.
- **Password validation** requires minimum 8 chars, 1 uppercase, 1 number.
- **Self-role-change** and **self-deletion** are blocked for admins to prevent lockout.
- **Dashboard aggregation** is done in-memory from DB rows rather than raw SQL `SUM()` — this keeps the code readable and easily testable. For very large datasets, a DB-level aggregate view would be preferred.
- **JWT** expires in 7 days. No refresh token mechanism (out of scope for this assignment).
- **Pagination** defaults to page 1, limit 20.

---

## Default Admin Credentials

```
Email:    admin@finance.dev
Password: Admin@1234
```

> ⚠️ These need to be changed immediately in any non-local environment.
