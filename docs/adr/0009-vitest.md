# 0009. Vitest as the test runner, real Postgres for integration tests

- **Status:** Accepted
- **Date:** 2026-11-04
- **Deciders:** Tanvi Jain, AI agent
- **Related:** ADR-0008, [failure-modes](../architecture/failure-modes.md)

## Context

Our most important tests check behaviour that only a real database shows: unique-constraint
conflicts under concurrency, transaction rollback, row locks. Mocks would make those tests meaningless.
We also need one runner for NestJS services, shared packages and (later) Next.js.

## Decision

- **Vitest** everywhere. NestJS needs decorator metadata, which esbuild doesn't emit, so service
  packages use **`unplugin-swc`** in `vitest.config.ts`.
- **Integration tests hit a real Postgres**: a separate `<service>_test` database on the local
  infra (created automatically by the test global setup and migrated with the real migrations).
  Tables are truncated between tests. Test files run serially (`fileParallelism: false`) because they share the DB.
- Unit tests (pure functions) live next to the integration tests in `test/` and need no infra.
- CI provides Postgres as a service container.

## Alternatives considered

| Option                 | Pros                          | Cons                                                            | Why not chosen                  |
| ---------------------- | ----------------------------- | --------------------------------------------------------------- | ------------------------------- |
| Jest + ts-jest         | NestJS default                | Slow, awkward with ESM packages (zod, vitest-era libraries)     | Vitest is faster and simpler    |
| Testcontainers         | Fully isolated DB per run     | Slower start, needs Docker API access from tests                | Compose infra already exists    |
| Mocked DB / in-memory  | Fast, no infra                | Can't reproduce constraint races or locking                     | Would test nothing that matters |

## Consequences

**Positive:** tests prove the real concurrency and atomicity guarantees.
**Negative:** `pnpm test` for services requires `pnpm infra:up` (or CI's Postgres service).
