# Motodash NestJS API

Backend for the Motodash multi-branch car & motorcycle wash operations platform.

Clean Architecture layers:

```
src/
  domain/           # entities, enums, repository ports, domain errors
  application/      # use-cases
  infrastructure/   # Prisma, JWT, bcrypt, repository adapters
  presentation/     # controllers, DTOs, guards, filters
  modules/          # Nest feature module wiring
```

## Requirements

- Node.js 20+
- PostgreSQL 14+

## Setup

```bash
cp .env.example .env
# edit DATABASE_URL and JWT secrets

npm install
npx prisma migrate dev --name init
npm run prisma:seed
npm run start:dev
```

- API base: `http://localhost:3000/api/v1`
- Swagger: `http://localhost:3000/docs`

## Seed accounts

Password for all seeded users: `Password123!`

| Role   | Email                         | Phone         |
|--------|-------------------------------|---------------|
| OWNER  | `owner@motodash.local`        | +628111000001 |
| WASHER | `washer.andi@motodash.local`  | +628111000002 |
| WASHER | `washer.budi@motodash.local`  | +628111000003 |

Seed also creates **2 branches** and a shared catalog (basic car/motorcycle wash, detailing, wax) per branch.

## Environment variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_ACCESS_SECRET` | Access token signing secret |
| `JWT_REFRESH_SECRET` | Refresh token signing secret |
| `JWT_ACCESS_EXPIRES_IN` | e.g. `15m` |
| `JWT_REFRESH_EXPIRES_IN` | e.g. `7d` |
| `PORT` | HTTP port (default `3000`) |

## Main endpoints

### Auth
- `POST /api/v1/auth/login` — email/phone + password
- `POST /api/v1/auth/refresh` — rotate refresh token
- `POST /api/v1/auth/logout` — revoke session(s) (Bearer)
- `GET /api/v1/auth/me` — current profile (Bearer)

### Branches
- `GET /api/v1/branches` — owner: owned; washer: assigned
- `GET /api/v1/branches/:id`
- `POST /api/v1/branches/:id/switch` — validate branch context

### Services
- `GET /api/v1/services?branchId=` — washer: active only
- `POST /api/v1/services` — owner CRUD create
- `PATCH /api/v1/services/:id` — owner update
- `DELETE /api/v1/services/:id` — owner soft-deactivate

### Jobs / queue
- `POST /api/v1/branches/:branchId/jobs` — add walk-in (plate unique in active queue)
- `GET /api/v1/branches/:branchId/queue` — active queue
- `POST /api/v1/branches/:branchId/queue/reorder` — reorder WAITING jobs
- `POST /api/v1/branches/:branchId/queue/call-next` — first WAITING → WASHING
- `GET /api/v1/jobs/my-today?branchId=&status=` — washer today’s jobs
- `GET /api/v1/jobs/:id`
- `PATCH /api/v1/jobs/:id/services` — services + notes; auto `totalCents` / `payableCents`
- `PATCH /api/v1/jobs/:id/status` — forward-only or CANCELLED; cash required on COMPLETED
- `POST /api/v1/jobs/:jobId/membership` — apply membership (adjusts payable)

### Memberships
- `GET|POST /api/v1/membership-packages` — owner package CRUD list/create
- `PATCH|DELETE /api/v1/membership-packages/:id`
- `POST /api/v1/memberships` — issue membership to customer
- `GET /api/v1/branches/:branchId/memberships` — active members
- `GET /api/v1/branches/:branchId/memberships/lookup?code=&phone=`
- `PATCH /api/v1/memberships/:id` — manual adjust
- `POST /api/v1/memberships/:id/cancel`

### Owner ops
- `GET /api/v1/owner/dashboard?branchId=` — today revenue / jobs / active queue
- `GET /api/v1/owner/analytics?preset=today|7d|30d|custom&from=&to=&branchId=`
- `GET /api/v1/owner/accounting/export?...` — CSV download
- `GET|POST /api/v1/owner/employees`
- `PATCH /api/v1/owner/employees/:id` — deactivate / reassign branches
- `GET /api/v1/owner/employees/:id/productivity?...`

### Health
- `GET /api/v1/health`

## WebSocket realtime

- Namespace: `/realtime`
- Auth: `auth.token` (access JWT), or `Authorization: Bearer`, or `?token=`
- Client → server: `branch.subscribe` / `branch.unsubscribe` with `{ branchId }`
- Server → client (room `branch:{id}`):
  - `queue.updated` `{ type, branchId, queue }`
  - `job.updated` `{ type, branchId, job }`
  - `job.status_changed` `{ type, branchId, job, fromStatus, toStatus }`

## Scripts

```bash
npm run start:dev
npm run build
npm test
npm run prisma:migrate
npm run prisma:seed
```

## Notes

MVP foundation waves covered: auth/branches/services → queue/jobs/cash/WS → membership → owner dashboard/analytics/employees/CSV.

Seed memberships: `MD-VISIT01` (5-wash), `MD-MONTH01` (monthly unlimited motorcycle).
