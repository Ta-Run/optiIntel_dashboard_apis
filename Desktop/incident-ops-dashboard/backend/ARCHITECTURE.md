# Incident & File Operations Platform — Backend Architecture

## Overview

Event-driven microservice architecture in a **monorepo**. The React frontend talks only to the **API Gateway** via REST (`/api/v1`). Internal services communicate asynchronously through **SQS events**.

## Service Responsibilities

| Service | Responsibility | Sync vs Async |
|---------|---------------|---------------|
| **api-gateway** | REST APIs, auth, rate limiting, request routing to domain services | Sync (HTTP) |
| **file-service** | Upload, S3 storage, file metadata, duplicate detection, publish `FILE_UPLOADED` | Sync upload + Async events |
| **validation-service** | Consume `FILE_UPLOADED`, validate format/structure, publish `FILE_VALIDATED` / `FILE_VALIDATION_FAILED` | Async (SQS consumer) |
| **processing-service** | Consume `FILE_VALIDATED`, run processing jobs, retries, publish `PROCESSING_*` | Async (SQS consumer) |
| **incident-service** | Auto-create incidents from failure rules, assignment, resolution, timeline | Async + Sync (API via gateway) |
| **notification-service** | Generate user notifications from system events | Async (SQS consumer) |
| **audit-service** | Record operational actions, expose audit log queries | Async write + Sync read |

## Event Flow

```
Upload → FILE_UPLOADED → Validation → FILE_VALIDATED → Processing → PROCESSING_COMPLETED
                              ↓ fail                    ↓ fail
                    FILE_VALIDATION_FAILED      PROCESSING_FAILED → retry → DLQ
                                                              ↓
                                                    INCIDENT_CREATED
                                                              ↓
                                                    NOTIFICATION + AUDIT
```

## SQS Queues

| Queue | Consumer | DLQ |
|-------|----------|-----|
| `file-uploaded-queue` | validation-service | `file-uploaded-dlq` |
| `file-validation-queue` | processing-service | `file-validation-dlq` |
| `file-processing-queue` | processing-service | `file-processing-dlq` |
| `incident-queue` | incident-service | `incident-dlq` |
| `notification-queue` | notification-service | `notification-dlq` |

**Retry:** Max 5 attempts with exponential backoff via SQS visibility timeout (not blocking sleep).

## Redis Usage

| Key Pattern | Purpose | Invalidation |
|-------------|---------|--------------|
| `dashboard:summary` | Dashboard metrics | On file/incident status change |
| `files:list:{hash}` | Paginated file lists | On file create/update |
| `incident:{id}` | Incident detail cache | On incident update |
| `services:health` | Service health snapshot | TTL 30s |
| `ratelimit:{user}:{endpoint}` | Rate limiting counters | TTL per window |

## Database Indexes

See `prisma/schema.prisma` — indexes on `File.status`, `File.createdAt`, `File.checksum`, `Incident.status/severity/createdAt`, `ProcessingJob.status`, `DLQMessage.status`.

## Frontend API Mapping

| Frontend Page | Backend Endpoints |
|---------------|-------------------|
| Dashboard | `GET /reports/summary`, `GET /files` (recent), `GET /incidents` (active) |
| Files | `GET/POST /files`, `GET /files/:id`, `POST /files/:id/retry|reprocess` |
| Incidents | `GET /incidents`, `GET /incidents/:id`, `POST /incidents/:id/resolve|assign` |
| Jobs | `GET /jobs` |
| Operations | `GET /operations/services` |
| DLQ | `GET/POST/DELETE /dlq`, `GET /dlq/:id` |
| Audit Logs | `GET /audit-logs` |
| Reports | `GET /reports/summary` |
| Notifications | `GET /notifications`, `POST /notifications/:id/read` |

## Implementation Phases

1. **Foundation** — NestJS, Prisma, Docker, logging, Swagger, error handling
2. **Authentication** — JWT, roles, guards, seed users
3. **File Management** — Upload, S3, listing, pagination
4. **Event System** — SQS abstraction, idempotency, correlation ID propagation
5. **Processing** — Validation + processing services, jobs, retry
6. **Incidents** — Auto-creation rules, timeline, APIs
7. **DLQ** — Persistence, manual retry, resolution
8. **Redis** — Caching, rate limiting, locks
9. **Operations** — Health monitoring, reports, notifications
10. **Observability & Testing** — Metrics, unit/integration tests
