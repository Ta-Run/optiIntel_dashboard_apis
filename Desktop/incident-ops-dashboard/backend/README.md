# Incident & File Operations — Backend

NestJS monorepo backend for the Incident & File Operations Management Platform.

## Quick Start

```bash
# 1. Start infrastructure (Postgres + Redis)
docker run -d --name incident-ops-postgres \
  -e POSTGRES_USER=incident_ops \
  -e POSTGRES_PASSWORD=incident_ops_dev \
  -e POSTGRES_DB=incident_ops \
  -p 5433:5432 postgres:16-alpine

docker run -d --name incident-ops-redis -p 6380:6379 redis:7-alpine

# Or use docker compose (if compose plugin is installed):
# npm run docker:up

# 2. Install & configure
cp .env.example .env
npm install

# 3. Database setup
npm run prisma:push

# 4. Development
npm run start:dev

# 5. Production build
npm run build
npm run start:prod
```

## Endpoints (Phase 1)

| URL | Description |
|-----|-------------|
| `GET /api/v1/health` | Health check (database connectivity) |
| `GET /docs` | Swagger API documentation |

## Project Structure

```
backend/
├── apps/
│   ├── api-gateway/       ← REST API entry point (Phase 1 ✓)
│   ├── file-service/        ← Phase 3
│   ├── validation-service/  ← Phase 5
│   ├── processing-service/  ← Phase 5
│   ├── incident-service/    ← Phase 6
│   ├── notification-service/← Phase 9
│   └── audit-service/       ← Phase 9
├── libs/
│   ├── common/              ← Shared filters, interceptors, DTOs (Phase 1 ✓)
│   ├── config/              ← Environment configuration (Phase 1 ✓)
│   ├── database/            ← Prisma ORM (Phase 1 ✓)
│   ├── messaging/           ← SQS abstraction (Phase 4)
│   ├── storage/             ← S3 abstraction (Phase 3)
│   └── redis/               ← Caching & rate limiting (Phase 8)
├── prisma/schema.prisma     ← Full data model (Phase 1 ✓)
└── ARCHITECTURE.md          ← Architecture reference
```

See [ARCHITECTURE.md](./ARCHITECTURE.md) for event flows, queue design, and implementation phases.
