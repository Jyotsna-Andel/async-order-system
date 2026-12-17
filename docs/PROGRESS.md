# Progress Log

> Living document. Agents: read this first, update it at the end of every slice (skill: `update-progress`).

## Current state

**Phase:** 0 — Foundation · **Status:** ⏳ Awaiting infra verification + review · **Next:** Phase 1 — Order API

⚠️ **Blocker:** `pnpm infra:up` not yet verified — Docker Desktop was paused. Unpause it, run `pnpm infra:up`, confirm all 3 containers are healthy and the 5 databases exist.

## Phase overview

| #   | Phase              | Goal                                                                                    | Status  |
| --- | ------------------ | --------------------------------------------------------------------------------------- | ------- |
| 0   | Foundation         | Monorepo, infra, design docs, ADRs, AI standards                                        | ✅ Done |
| 1   | Order API          | `POST /orders` with idempotency key; order + outbox row in one transaction              | ⏳ Next |
| 2   | Outbox relay       | `@aos/messaging`: relay with SKIP LOCKED + publisher confirms → RabbitMQ                | ⬜      |
| 3   | Reliable consumers | Inbox dedupe, manual ack, retry tiers, DLQ, error classification                        | ⬜      |
| 4   | Saga               | payment / restaurant / delivery / notification services; compensations; BullMQ timeouts | ⬜      |
| 5   | Web                | Next.js storefront, restaurant view, ops dashboard (timeline, DLQ, replay)              | ⬜      |
| 6   | Chaos + load       | Failure injection, k6 + worker kills, reconciliation script, results report             | ⬜      |
| 7   | Final docs         | Diagrams final, runbooks, demo script                                                   | ⬜      |

## Phase 0 — Foundation ✅

- [x] pnpm workspaces + Turborepo monorepo (ADR-0001)
- [x] `pnpm install`, `pnpm build`, `pnpm typecheck`, `pnpm format:check` pass
- [ ] `infra/docker-compose.yml` written (Postgres 17, Redis 7.4 AOF/noeviction, RabbitMQ 4.1 + mgmt) — **not yet started/verified** (Docker paused)
- [x] Database-per-service init script (ADR-0007)
- [x] `@aos/contracts`: message envelope + routing catalog
- [x] Project brief with measurable success criteria
- [x] Architecture overview, order state machine, event flows, failure-mode matrix
- [x] ADRs 0001–0007
- [x] Contracts docs: AsyncAPI + OpenAPI skeletons
- [x] AI standards: `CLAUDE.md`, `AGENTS.md`, `ENGAGEMENT.md`, `.claude/skills/*`
- [x] CI workflow + PR template

## Open decisions (to be ADR'd when reached)

| Topic           | Phase | Options                                                               |
| --------------- | ----- | --------------------------------------------------------------------- |
| DB access layer | 1     | Drizzle vs Prisma vs TypeORM (need raw SQL control for `SKIP LOCKED`) |
| Test runner     | 1     | Vitest (with SWC for Nest decorators) vs Jest                         |
| AMQP client     | 2     | `amqplib` directly vs `amqp-connection-manager` (auto-reconnect)      |
| Observability   | 5     | Structured logs + correlationId only, or add OpenTelemetry            |

## Session log

| Date       | Summary                                                                                 |
| ---------- | --------------------------------------------------------------------------------------- |
| 2026-11-04 | Chose food delivery domain. Phase 0 scaffolding + design docs + ADRs 0001–0007 created. |
