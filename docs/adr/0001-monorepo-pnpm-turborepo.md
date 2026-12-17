# 0001. Monorepo with pnpm workspaces + Turborepo

- **Status:** Accepted
- **Date:** 2026-11-04
- **Deciders:** Tanvi Jain, AI agent
- **Related:** —

## Context

We have five NestJS services, a Next.js app, and shared code (message contracts, messaging library).
The contracts must stay in sync across all services. A change to an event schema should update
producer and consumers in **one commit**, typechecked together.

## Decision

- One git repo. **pnpm workspaces** link local packages (`apps/*`, `packages/*`) under the `@aos/` scope.
- **Turborepo** runs `build`, `typecheck`, `lint`, `test` and `dev` in dependency order, in parallel, with caching.
- pnpm is pinned via `packageManager` and run through Corepack (`corepack pnpm ...`), so no global install is needed.
- Each app keeps its native tooling (Nest CLI, Next.js). Turbo only orchestrates.

## Alternatives considered

| Option              | Pros                                           | Cons                                                                   | Why not chosen                                |
| ------------------- | ---------------------------------------------- | ---------------------------------------------------------------------- | --------------------------------------------- |
| Nx                  | Generators, project graph UI, affected-only CI | Heavier and opinionated, wraps native CLIs with plugins, more to learn | Its extra features aren't needed at this size |
| Polyrepo            | Strong isolation                               | Contracts drift, versioning and publishing overhead                    | Defeats the shared-contract goal              |
| npm/yarn workspaces | No extra tool                                  | Slower, weaker strictness (phantom dependencies)                       | pnpm's strict linking catches missing deps    |

## Consequences

**Positive:** atomic contract changes; one `pnpm dev` starts everything; cached builds.
**Negative:** everyone needs Node 24 + Corepack; Docker images need monorepo-aware builds (`turbo prune`) in Phase 6.
**Follow-ups:** add `turbo prune`-based Dockerfiles when services get containers.
