# Multi-Tenant SaaS Dashboard

Production-ready multi-tenant SaaS dashboard: tenants are organizations, users have a global identity, and all business data is tenant-scoped with role-based access control.

## Tech Stack

- **Frontend:** React 18, Vite, TypeScript, React Router
- **Backend:** Node.js, Express, TypeScript
- **Database:** PostgreSQL with Prisma ORM
- **Auth:** Email/password with JWT; tenant selection via `x-tenant-id` header

## Concepts

- **Tenant:** Organization/workspace that owns data
- **User:** Global identity across tenants
- **Tenant membership:** Role-based access — `admin`, `member`, `viewer`
- **Tenant isolation:** All tenant-scoped queries include `tenant_id`; indexes on `tenant_id` columns

## Setup

### Prerequisites

- Node.js 18+
- PostgreSQL 13+ (for `gen_random_uuid()`)

### 1. Database

Create a PostgreSQL database and set `DATABASE_URL` in `server/.env`:

```bash
cp server/.env.example server/.env
# Edit server/.env: DATABASE_URL, JWT_SECRET (min 32 chars for production), PORT
```

### 2. Backend

```bash
cd server
npm install
npx prisma generate
npx prisma migrate deploy   # or: npx prisma migrate dev
npm run dev                 # http://localhost:3001
```

### 3. Frontend

```bash
cd client
npm install
npm run dev                 # http://localhost:5173, proxies /api to backend
```

### 4. Run both (from repo root)

```bash
npm install
npm run dev                 # server + client concurrently
```

## API Routes

| Method | Route | Auth | Tenant header | Role | Description |
|--------|-------|------|----------------|------|-------------|
| POST | `/auth/register` | — | — | — | Register user |
| POST | `/auth/login` | — | — | — | Login, returns JWT |
| GET | `/auth/me` | JWT | — | — | Current user |
| POST | `/tenants` | JWT | — | — | Create tenant (caller = admin) |
| GET | `/tenants` | JWT | — | — | List user's tenants |
| GET | `/tenants/:tenantId/users` | JWT | x-tenant-id | viewer+ | List tenant users |
| POST | `/tenants/:tenantId/users/invite` | JWT | x-tenant-id | admin | Invite user |
| GET | `/projects` | JWT | x-tenant-id | viewer+ | List projects |
| POST | `/projects` | JWT | x-tenant-id | member+ | Create project |
| PATCH | `/projects/:id` | JWT | x-tenant-id | member+ | Update project |
| DELETE | `/projects/:id` | JWT | x-tenant-id | member+ | Delete project |
| GET | `/activity` | JWT | x-tenant-id | viewer+ | Tenant activity feed |

## Role Rules

- **Admin:** Full access (invite users, CRUD projects)
- **Member:** Create and update projects
- **Viewer:** Read-only (projects, activity, tenant users)

## Implementation Notes

- **UUIDs:** All primary keys are UUIDs (`@db.Uuid`, `gen_random_uuid()`).
- **Tenant isolation:** Middleware validates `x-tenant-id` and membership; every tenant-scoped query filters by `tenant_id`.
- **Indexes:** `tenant_id` (and composite where needed) indexed for tenant-scoped queries and activity feed.
