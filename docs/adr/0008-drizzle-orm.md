# 0008. Drizzle ORM for database access

- **Status:** Accepted
- **Date:** 2026-11-04
- **Deciders:** Tanvi Jain, AI agent
- **Related:** ADR-0002, ADR-0004, ADR-0005

## Context

The reliability of this system lives in a handful of SQL patterns: multi-row transactions
(business change + outbox), guarded updates (`WHERE status = $expected`), row locking with
`FOR UPDATE SKIP LOCKED` (outbox relay), and unique-constraint conflicts (inbox, idempotency keys).
The DB layer must make these explicit and typed, not hide them.

## Decision

- Use **Drizzle ORM** (`drizzle-orm` + `pg` driver) in every service. Tables are defined in
  TypeScript (`src/db/schema.ts`), and types are inferred from them.
- Migrations are generated as plain SQL files by **drizzle-kit** (`pnpm db:generate`) and committed.
  They're applied with `pnpm db:migrate` (dev) or the programmatic migrator (tests).
- Shared tables (`outbox`, `inbox`) are defined once in `@aos/messaging` and re-exported by each
  service's schema, so every service gets identical tables in its own database.
- `drizzle-orm` is a **peer dependency** of shared packages, so there's one copy per app and the types line up.
- NestJS integration is a small `DbModule` providing a `DB` token (no third-party Nest adapter).

## Alternatives considered

| Option  | Pros                                                | Cons                                                                     | Why not chosen                                     |
| ------- | --------------------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------- |
| Prisma  | Best DX and docs, strongest types                   | No `SKIP LOCKED` / row locks in its API; generated SQL is hidden         | The critical queries would all be raw SQL           |
| TypeORM | NestJS default, lots of examples                    | Decorator entities, weaker types, surprising generated SQL               | Least explicit about the SQL we depend on          |
| Raw `pg` | Total control                                      | No types, hand-written migrations                                        | Too much boilerplate                               |

## Consequences

**Positive:** reliability-critical queries read like the SQL in our ADRs; full typing; migrations are reviewable SQL.
**Negative:** fewer NestJS examples online; we maintain a ~20-line `DbModule`; Drizzle is pre-1.0, so minor versions may have breaking changes (pin and upgrade deliberately).
