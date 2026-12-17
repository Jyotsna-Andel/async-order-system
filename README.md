# Async Order System: Food Delivery

An event-driven food delivery order pipeline that **survives worker failures without losing or
duplicating orders**. Built to learn and demonstrate the transactional outbox, idempotency,
retries with DLQ, and sagas, and to prove them under load with chaos testing.

**Stack:** NestJS · PostgreSQL · Redis + BullMQ · RabbitMQ · Next.js · TypeScript · pnpm + Turborepo · k6

```
Customer ──POST /orders──▶ order-service ──(outbox)──▶ RabbitMQ ──▶ payment / restaurant / delivery / notification
                              ▲  saga orchestrator                      │
                              └────────────── events ◀──────────────────┘
```

## Quick start

Prerequisites: Node 24+, Docker Desktop.

```bash
corepack enable          # once; makes the pinned pnpm available (or prefix commands with `corepack`)
pnpm install
cp .env.example .env
pnpm infra:up            # Postgres, Redis, RabbitMQ (UI: http://localhost:15672, aos/aos)
pnpm build
```

## Documentation map

| Doc                                                                                | What's in it                                                |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| [Project brief](docs/00-project-brief.md)                                          | Problem, goals, non-goals, measurable success criteria      |
| [Progress](docs/PROGRESS.md)                                                       | Current phase, roadmap, session log                         |
| [Architecture](docs/architecture/overview.md)                                      | Services, order state machine, reliability building blocks  |
| [Event flow](docs/architecture/event-flow.md)                                      | Sequence diagrams for the happy path and every failure path |
| [Failure modes](docs/architecture/failure-modes.md)                                | "What if X crashes at step Y?" matrix                       |
| [ADRs](docs/adr/README.md)                                                         | Why each architectural decision was made                    |
| [Contracts](docs/contracts/README.md)                                              | Message envelope, catalog, AsyncAPI + OpenAPI               |
| [Load testing](docs/load-testing/README.md)                                        | k6 + chaos scenarios and reconciliation                     |
| [Runbooks](docs/runbooks/README.md)                                                | Operating procedures                                        |
| [Glossary](docs/GLOSSARY.md)                                                       | Every term in plain words                                   |
| [Engagement](docs/ENGAGEMENT.md) · [CLAUDE.md](CLAUDE.md) · [AGENTS.md](AGENTS.md) | How humans and AI agents work in this repo                  |
