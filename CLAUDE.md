# CLAUDE.md — Agent Guide

Async food delivery order pipeline: NestJS services + Postgres + Redis/BullMQ + RabbitMQ + Next.js,
built to **survive worker failures without losing or duplicating orders**.
This is a learning-oriented project, so **explain what you are doing and why** as you work.

## Read first (in this order)

1. [docs/PROGRESS.md](docs/PROGRESS.md): current phase, what's done, what's next
2. [docs/ENGAGEMENT.md](docs/ENGAGEMENT.md): working loop, Definition of Done, when to stop and ask
3. [docs/architecture/overview.md](docs/architecture/overview.md): services, state machine, building blocks
4. ADRs relevant to the task in [docs/adr/](docs/adr/README.md)

## Commands

pnpm is pinned and run via Corepack. Use `corepack pnpm` if `pnpm` isn't on PATH.

| Task                            | Command                                                                   |
| ------------------------------- | ------------------------------------------------------------------------- |
| Install                         | `pnpm install`                                                            |
| Infra up / down / wipe          | `pnpm infra:up` / `pnpm infra:down` / `pnpm infra:reset` (⚠ deletes data) |
| Build / typecheck / test / lint | `pnpm build` / `pnpm typecheck` / `pnpm test` / `pnpm lint`               |
| One package                     | `pnpm --filter @aos/<name> <script>`                                      |
| RabbitMQ UI                     | http://localhost:15672 (aos / aos)                                        |

## Reliability invariants (non-negotiable)

1. **Never publish to RabbitMQ directly** from handlers or controllers. Insert into the `outbox` in the same DB transaction as the business change (ADR-0002).
2. **Every consumer is idempotent:** insert into `inbox` in the same transaction as the side effect. A conflict means skip and ack (ADR-0005).
3. **Manual ack only, after commit.** Never auto-ack. Never `nack(requeue=true)` (ADR-0006).
4. **Classify errors:** throw `NonRetryableError` for bad input or invariant violations (goes to DLQ); everything else retries.
5. **Guarded state transitions:** `UPDATE ... WHERE status = $expected`; 0 rows means stale or duplicate, handle explicitly (ADR-0004).
6. **No cross-service DB access.** Each service uses only its own `*_DATABASE_URL` (ADR-0007).
7. **BullMQ jobs** use deterministic `jobId`s, re-check state before acting, and never message other services except via the outbox (ADR-0003).
8. **Messages** use the `Envelope` and a versioned schema from `@aos/contracts`. Breaking change means a new version.
9. Money = integer minor units + currency. Time = UTC ISO-8601. IDs = UUID.

If a task seems to need breaking one of these, **stop and ask**. It needs a new ADR.

## Conventions

- Packages are scoped `@aos/*`. Apps live in `apps/`, shared libraries in `packages/`.
- Commands: `<service>.<entity?>.<verb>`. Events: `<service>.<entity?>.<past_participle>`. Catalog: `packages/contracts/src/routing.ts`.
- Comments explain _why_ (which failure it prevents), not _what_.
- Conventional Commits. Don't commit or push unless asked.
- Config via env vars, documented in `.env.example`.

## Skills (in `.claude/skills/`)

| Skill                     | Use when                                        |
| ------------------------- | ----------------------------------------------- |
| `write-adr`               | Making a significant / hard-to-reverse decision |
| `add-event-contract`      | Adding or changing a command/event              |
| `add-idempotent-consumer` | Wiring a service to consume a message           |
| `update-progress`         | Finishing a slice or session                    |

## Definition of Done

See [ENGAGEMENT.md § 3](docs/ENGAGEMENT.md#3-definition-of-done-every-slice). In short: typecheck and tests green,
invariants respected, contracts/diagrams/ADRs updated, PROGRESS.md updated, summary given (what, why, how verified, next).
