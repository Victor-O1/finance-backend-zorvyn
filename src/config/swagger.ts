// src/config/swagger.ts
import swaggerJsdoc from 'swagger-jsdoc';
import logger from '../utils/logger';

logger.debug('[Swagger] Building OpenAPI spec...');

const DESCRIPTION = `
## Finance Data Processing and Access Control Backend

---

## How to Test (Follow These Steps in Order)

### Step 1 — Verify Server is Running
Hit \`GET /health\` at the top. You should get \`200 OK\`.

---

### Step 2 — Create an Admin Account
Go to **Auth → POST /api/auth/register**, click **Try it out**, paste this and Execute:
\`\`\`json
{ "email": "admin@finance.dev", "password": "Admin@1234", "full_name": "System Admin", "role": "admin" }
\`\`\`
Copy the \`token\` from the response.

---

### Step 3 — Authorize (DO THIS BEFORE ANYTHING ELSE)
Click the green **Authorize** button at the top right of this page.
Paste your token in the **Value** field (just the token, no "Bearer" prefix).
Click **Authorize → Close**.
All protected routes will now work automatically.

---

### Step 4 — Create Analyst and Viewer Accounts
\`\`\`json
{ "email": "analyst@finance.dev", "password": "Analyst@1234", "full_name": "Priya Sharma", "role": "analyst" }
\`\`\`
\`\`\`json
{ "email": "viewer@finance.dev", "password": "Viewer@1234", "full_name": "Rahul Verma", "role": "viewer" }
\`\`\`

---

### Step 5 — Populate the DB with Transactions
Go to **Transactions → POST /api/transactions** and create several records:
\`\`\`json
{ "amount": 75000, "type": "income",  "category": "Salary",    "date": "2026-01-01", "notes": "January salary" }
{ "amount": 18000, "type": "expense", "category": "Rent",      "date": "2026-01-05", "notes": "January rent" }
{ "amount": 25000, "type": "income",  "category": "Freelance", "date": "2026-02-10", "notes": "Web project" }
{ "amount": 4500,  "type": "expense", "category": "Groceries", "date": "2026-02-15", "notes": "Monthly groceries" }
{ "amount": 75000, "type": "income",  "category": "Salary",    "date": "2026-03-01", "notes": "March salary" }
{ "amount": 8000,  "type": "expense", "category": "Travel",    "date": "2026-03-20", "notes": "Weekend trip" }
{ "amount": 5000,  "type": "income",  "category": "Investments","date": "2026-03-25","notes": "Dividend" }
{ "amount": 1200,  "type": "expense", "category": "Utilities", "date": "2026-04-01", "notes": "Electricity" }
\`\`\`

---

### Step 6 — Test Dashboard Endpoints
Try all five dashboard routes:
- \`GET /api/dashboard/summary\` — totals and net balance
- \`GET /api/dashboard/weekly\` — last 7 days snapshot
- \`GET /api/dashboard/recent\` — last 10 transactions
- \`GET /api/dashboard/categories\` — breakdown by category *(Analyst/Admin only)*
- \`GET /api/dashboard/trends\` — month-by-month chart data *(Analyst/Admin only)*

---

### Step 7 — Test Role-Based Access Control
Login as viewer: \`POST /api/auth/login\` with viewer credentials. Re-authorize with that token.
- \`POST /api/transactions\` → should return **403 Forbidden** ❌
- \`GET /api/dashboard/categories\` → **403 Forbidden** ❌
- \`GET /api/transactions\` → **200 OK** ✅ (viewers can read)

---

### Step 8 — Test Soft Delete & Restore (Admin token)
Re-authorize with admin token.
1. \`DELETE /api/transactions/{id}\` — soft deletes it
2. \`GET /api/transactions\` — record is gone
3. \`GET /api/transactions?include_deleted=true\` — reappears with \`deleted_at\` set
4. \`POST /api/transactions/{id}/restore\` — brings it back

---

### Step 9 — Test User Management (Admin only)
- \`GET /api/users\` — list all users
- \`PATCH /api/users/{id}/status\` — deactivate a user, then try logging in as them → **403 inactive**
- Hit status again to reactivate

---

### Step 10 — Test Validation Errors
- \`amount: -500\` → **422**
- \`type: "revenue"\` → **422**
- \`date: "01-01-2026"\` (wrong format) → **422**
- Login with wrong password → **401**
- No token on protected route → **401**

---

## Roles & Permissions

| Role | Transactions | Dashboard | Users |
|------|-------------|-----------|-------|
| **viewer** | Read only | Summary, Weekly, Recent | ❌ |
| **analyst** | Read + Create + Update | Full access | ❌ |
| **admin** | Full (incl. delete/restore) | Full access | Full CRUD |
`;

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Finance Dashboard API',
      version: '1.0.0',
      description: DESCRIPTION,
      contact: { name: 'Priyesh Jha', email: 'priyeshkumarjha0@gmail.com' },
    },
    servers: [
      { url: 'http://localhost:3005', description: 'Local development' },
      { url: 'https://finance-backend-zorvyn-6m6c.onrender.com/', description: 'Production' },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Get your token from POST /api/auth/login or /api/auth/register, then paste it here.',
        },
      },
      schemas: {
        UserRole:        { type: 'string', enum: ['viewer', 'analyst', 'admin'], example: 'analyst' },
        UserStatus:      { type: 'string', enum: ['active', 'inactive'], example: 'active' },
        TransactionType: { type: 'string', enum: ['income', 'expense'], example: 'income' },
        User: {
          type: 'object',
          properties: {
            id:         { type: 'string', format: 'uuid' },
            email:      { type: 'string', format: 'email', example: 'jane@example.com' },
            full_name:  { type: 'string', example: 'Jane Doe' },
            role:       { $ref: '#/components/schemas/UserRole' },
            status:     { $ref: '#/components/schemas/UserStatus' },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' },
          },
        },
        Transaction: {
          type: 'object',
          properties: {
            id:         { type: 'string', format: 'uuid' },
            user_id:    { type: 'string', format: 'uuid' },
            amount:     { type: 'number', example: 5000.00 },
            type:       { $ref: '#/components/schemas/TransactionType' },
            category:   { type: 'string', example: 'Salary' },
            date:       { type: 'string', format: 'date', example: '2026-04-01' },
            notes:      { type: 'string', nullable: true },
            deleted_at: { type: 'string', format: 'date-time', nullable: true },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' },
          },
        },
        DashboardSummary: {
          type: 'object',
          properties: {
            total_income:      { type: 'number', example: 15000 },
            total_expenses:    { type: 'number', example: 6200 },
            net_balance:       { type: 'number', example: 8800 },
            transaction_count: { type: 'integer', example: 24 },
          },
        },
        CategoryTotal: {
          type: 'object',
          properties: {
            category: { type: 'string', example: 'Salary' },
            type:     { $ref: '#/components/schemas/TransactionType' },
            total:    { type: 'number', example: 10000 },
            count:    { type: 'integer', example: 2 },
          },
        },
        MonthlyTrend: {
          type: 'object',
          properties: {
            year:    { type: 'integer', example: 2026 },
            month:   { type: 'integer', example: 4 },
            income:  { type: 'number', example: 5000 },
            expense: { type: 'number', example: 2000 },
            net:     { type: 'number', example: 3000 },
          },
        },
        RegisterBody: {
          type: 'object',
          required: ['email', 'password', 'full_name'],
          properties: {
            email:     { type: 'string', format: 'email', example: 'admin@finance.dev' },
            password:  { type: 'string', example: 'Admin@1234', description: 'Min 8 chars, 1 uppercase, 1 number' },
            full_name: { type: 'string', example: 'System Admin' },
            role:      { $ref: '#/components/schemas/UserRole' },
          },
        },
        LoginBody: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email:    { type: 'string', format: 'email', example: 'admin@finance.dev' },
            password: { type: 'string', example: 'Admin@1234' },
          },
        },
        CreateTransactionBody: {
          type: 'object',
          required: ['amount', 'type', 'category', 'date'],
          properties: {
            amount:   { type: 'number', minimum: 0.01, example: 75000 },
            type:     { $ref: '#/components/schemas/TransactionType' },
            category: { type: 'string', example: 'Salary' },
            date:     { type: 'string', format: 'date', example: '2026-04-01' },
            notes:    { type: 'string', example: 'April salary' },
          },
        },
        UpdateTransactionBody: {
          type: 'object',
          properties: {
            amount:   { type: 'number', minimum: 0.01, example: 80000 },
            type:     { $ref: '#/components/schemas/TransactionType' },
            category: { type: 'string', example: 'Freelance' },
            date:     { type: 'string', format: 'date', example: '2026-04-05' },
            notes:    { type: 'string', example: 'Updated note' },
          },
        },
        UpdateUserBody: {
          type: 'object',
          properties: {
            full_name: { type: 'string', example: 'Jane Smith' },
            role:      { $ref: '#/components/schemas/UserRole' },
            status:    { $ref: '#/components/schemas/UserStatus' },
          },
        },
        ApiSuccess: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string', example: 'Operation successful' },
            data:    { type: 'object' },
          },
        },
        ApiError: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string', example: 'Error description' },
            errors:  { type: 'array', items: { type: 'object' } },
          },
        },
      },
    },
    tags: [
      { name: 'Health',       description: 'Server health check — no auth required' },
      { name: 'Auth',         description: 'Register, login, get current user' },
      { name: 'Users',        description: 'User management — Admin only' },
      { name: 'Transactions', description: 'Financial records CRUD with filtering' },
      { name: 'Dashboard',    description: 'Aggregated analytics and summaries' },
    ],
    security: [{ BearerAuth: [] }],
    paths: {

      // ── HEALTH ────────────────────────────────────────────────
      '/health': {
        get: {
          tags: ['Health'],
          summary: 'Health check',
          description: 'Confirms the server is running. No authentication required.',
          security: [],
          responses: {
            200: {
              description: 'Server is healthy',
              content: {
                'application/json': {
                  example: {
                    success: true,
                    message: 'Finance Dashboard API is running',
                    timestamp: '2026-04-06T10:00:00.000Z',
                    env: 'development',
                    version: '1.0.0',
                  },
                },
              },
            },
          },
        },
      },

      // ── AUTH ──────────────────────────────────────────────────
      '/api/auth/register': {
        post: {
          tags: ['Auth'],
          summary: 'Register a new user',
          security: [],
          description: 'Creates a new account and returns a JWT token. **Start here.**',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/RegisterBody' } } },
          },
          responses: {
            201: { description: 'User created — token returned in data.token' },
            409: { description: 'Email already exists' },
            422: { description: 'Validation failed' },
          },
        },
      },

      '/api/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Login',
          security: [],
          description: 'Returns a JWT token valid for 7 days. Paste the token into the Authorize button.',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginBody' } } },
          },
          responses: {
            200: { description: 'Login successful — copy the token from data.token' },
            401: { description: 'Invalid credentials' },
            403: { description: 'Account is inactive' },
          },
        },
      },

      '/api/auth/me': {
        get: {
          tags: ['Auth'],
          summary: 'Get my profile',
          description: 'Returns the profile of the currently authenticated user.',
          responses: {
            200: { description: 'Profile returned' },
            401: { description: 'No or invalid token' },
          },
        },
      },

      // ── USERS ─────────────────────────────────────────────────
      '/api/users': {
        get: {
          tags: ['Users'],
          summary: 'List all users',
          description: '**Admin only.** Paginated list of all registered users.',
          parameters: [
            { in: 'query', name: 'page',  schema: { type: 'integer', default: 1 } },
            { in: 'query', name: 'limit', schema: { type: 'integer', default: 20 } },
          ],
          responses: {
            200: { description: 'User list returned' },
            403: { description: 'Admin role required' },
          },
        },
      },

      '/api/users/{id}': {
        get: {
          tags: ['Users'],
          summary: 'Get user by ID',
          description: '**Admin only.**',
          parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string', format: 'uuid' }, description: 'User UUID' }],
          responses: {
            200: { description: 'User found' },
            404: { description: 'User not found' },
          },
        },
        patch: {
          tags: ['Users'],
          summary: 'Update a user',
          description: '**Admin only.** Change name, role, or status.',
          parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string', format: 'uuid' } }],
          requestBody: {
            content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateUserBody' } } },
          },
          responses: {
            200: { description: 'User updated' },
            403: { description: 'Cannot change your own role' },
            404: { description: 'User not found' },
          },
        },
        delete: {
          tags: ['Users'],
          summary: 'Delete a user (hard)',
          description: '**Admin only.** Permanently deletes. Cannot delete yourself.',
          parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string', format: 'uuid' } }],
          responses: {
            200: { description: 'User deleted' },
            403: { description: 'Cannot delete yourself' },
            404: { description: 'User not found' },
          },
        },
      },

      '/api/users/{id}/status': {
        patch: {
          tags: ['Users'],
          summary: 'Toggle user active/inactive',
          description: '**Admin only.** Flips status between active ↔ inactive. Inactive users cannot login.',
          parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string', format: 'uuid' } }],
          responses: {
            200: { description: 'Status toggled' },
            404: { description: 'User not found' },
          },
        },
      },

      // ── TRANSACTIONS ──────────────────────────────────────────
      '/api/transactions': {
        get: {
          tags: ['Transactions'],
          summary: 'List transactions',
          description: 'Paginated + filtered list. Soft-deleted records excluded by default. **Viewer, Analyst, Admin.**',
          parameters: [
            { in: 'query', name: 'type',             schema: { type: 'string', enum: ['income', 'expense'] } },
            { in: 'query', name: 'category',         schema: { type: 'string' }, description: 'Partial match, case-insensitive' },
            { in: 'query', name: 'date_from',        schema: { type: 'string', format: 'date' }, example: '2026-01-01' },
            { in: 'query', name: 'date_to',          schema: { type: 'string', format: 'date' }, example: '2026-03-31' },
            { in: 'query', name: 'page',             schema: { type: 'integer', default: 1 } },
            { in: 'query', name: 'limit',            schema: { type: 'integer', default: 20 } },
            { in: 'query', name: 'include_deleted',  schema: { type: 'boolean', default: false }, description: 'Show soft-deleted records too' },
          ],
          responses: {
            200: { description: 'Transactions returned with pagination meta' },
            401: { description: 'Not authenticated' },
          },
        },
        post: {
          tags: ['Transactions'],
          summary: 'Create a transaction',
          description: '**Analyst and Admin only.**',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateTransactionBody' } } },
          },
          responses: {
            201: { description: 'Transaction created' },
            400: { description: 'Amount must be positive' },
            403: { description: 'Viewer role cannot create transactions' },
            422: { description: 'Validation error' },
          },
        },
      },

      '/api/transactions/{id}': {
        get: {
          tags: ['Transactions'],
          summary: 'Get single transaction',
          description: '**Viewer, Analyst, Admin.**',
          parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string', format: 'uuid' } }],
          responses: {
            200: { description: 'Transaction returned' },
            404: { description: 'Not found' },
          },
        },
        patch: {
          tags: ['Transactions'],
          summary: 'Update a transaction',
          description: '**Analyst and Admin only.** All fields optional.',
          parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string', format: 'uuid' } }],
          requestBody: {
            content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateTransactionBody' } } },
          },
          responses: {
            200: { description: 'Updated' },
            403: { description: 'Forbidden' },
            404: { description: 'Not found' },
          },
        },
        delete: {
          tags: ['Transactions'],
          summary: 'Soft-delete a transaction',
          description: '**Admin only.** Sets deleted_at. Record is hidden but not gone — can be restored.',
          parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string', format: 'uuid' } }],
          responses: {
            200: { description: 'Soft-deleted' },
            403: { description: 'Admin only' },
            404: { description: 'Not found' },
          },
        },
      },

      '/api/transactions/{id}/restore': {
        post: {
          tags: ['Transactions'],
          summary: 'Restore a soft-deleted transaction',
          description: '**Admin only.** Clears deleted_at, making the record active again.',
          parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string', format: 'uuid' } }],
          responses: {
            200: { description: 'Restored' },
            400: { description: 'Transaction is not deleted' },
            404: { description: 'Not found' },
          },
        },
      },

      // ── DASHBOARD ─────────────────────────────────────────────
      '/api/dashboard/summary': {
        get: {
          tags: ['Dashboard'],
          summary: 'Overall summary',
          description: 'Total income, expenses, net balance, count. Optional date range. **All roles.**',
          parameters: [
            { in: 'query', name: 'date_from', schema: { type: 'string', format: 'date' } },
            { in: 'query', name: 'date_to',   schema: { type: 'string', format: 'date' } },
          ],
          responses: { 200: { description: 'Summary object' } },
        },
      },

      '/api/dashboard/weekly': {
        get: {
          tags: ['Dashboard'],
          summary: 'Last 7 days summary',
          description: 'Pre-filtered to the past 7 days. Same shape as /summary. **All roles.**',
          responses: { 200: { description: 'Weekly summary' } },
        },
      },

      '/api/dashboard/recent': {
        get: {
          tags: ['Dashboard'],
          summary: 'Recent transactions',
          description: 'Returns the N most recently created transactions. **All roles.**',
          parameters: [
            { in: 'query', name: 'limit', schema: { type: 'integer', default: 10 } },
          ],
          responses: { 200: { description: 'Recent activity list' } },
        },
      },

      '/api/dashboard/categories': {
        get: {
          tags: ['Dashboard'],
          summary: 'Category-wise totals',
          description: 'Totals grouped by category + type, sorted by amount. **Analyst and Admin only.**',
          parameters: [
            { in: 'query', name: 'date_from', schema: { type: 'string', format: 'date' } },
            { in: 'query', name: 'date_to',   schema: { type: 'string', format: 'date' } },
          ],
          responses: {
            200: { description: 'Category breakdown' },
            403: { description: 'Viewer cannot access this' },
          },
        },
      },

      '/api/dashboard/trends': {
        get: {
          tags: ['Dashboard'],
          summary: 'Monthly income/expense trends',
          description: 'Month-by-month income, expense, net for the last N months. **Analyst and Admin only.**',
          parameters: [
            { in: 'query', name: 'months', schema: { type: 'integer', default: 12 }, description: 'How many months back' },
          ],
          responses: {
            200: { description: 'Monthly trend array' },
            403: { description: 'Viewer cannot access this' },
          },
        },
      },
    },
  },
  apis: [],
};

const swaggerSpec = swaggerJsdoc(options);
logger.info('[Swagger] OpenAPI spec built successfully');
export default swaggerSpec;