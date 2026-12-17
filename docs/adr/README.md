# Architecture Decision Records

An ADR records **one significant decision**: its context, the options considered, and the consequences.
ADRs are immutable once `Accepted`. To change a decision, write a new ADR that supersedes the old one.
Create new ones with the `write-adr` skill, starting from [0000-template.md](0000-template.md).

| #                                                   | Title                                                            | Status   | Date       |
| --------------------------------------------------- | ---------------------------------------------------------------- | -------- | ---------- |
| [0001](0001-monorepo-pnpm-turborepo.md)             | Monorepo with pnpm workspaces + Turborepo                        | Accepted | 2026-11-04 |
| [0002](0002-transactional-outbox.md)                | Transactional outbox with a polling relay                        | Accepted | 2026-11-04 |
| [0003](0003-rabbitmq-vs-bullmq-responsibilities.md) | RabbitMQ for inter-service messaging, BullMQ for in-service jobs | Accepted | 2026-11-04 |
| [0004](0004-orchestrated-saga.md)                   | Orchestrated saga in order-service; commands vs events           | Accepted | 2026-11-04 |
| [0005](0005-idempotency-strategy.md)                | Idempotency: API keys + consumer inbox                           | Accepted | 2026-11-04 |
| [0006](0006-retry-and-dlq-topology.md)              | Retry tier queues + DLQ per consumer                             | Accepted | 2026-11-04 |
| [0007](0007-database-per-service.md)                | Database per service on one Postgres instance                    | Accepted | 2026-11-04 |
| [0008](0008-drizzle-orm.md) | Drizzle ORM for database access | Accepted | 2026-11-04 |
| [0009](0009-vitest.md) | Vitest as the test runner, real Postgres for integration tests | Accepted | 2026-11-04 |

Statuses: `Proposed` → `Accepted` → (`Deprecated` | `Superseded by NNNN`)
