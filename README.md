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

## Main endpoints (foundation)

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

### Health
- `GET /api/v1/health`

## Scripts

```bash
npm run start:dev
npm run build
npm test
npm run prisma:migrate
npm run prisma:seed
```

## Notes for next wave

Prisma already includes forward-looking models for jobs/queue, cash payments, and memberships. Application modules for those domains are intentionally not implemented in this foundation PR.
