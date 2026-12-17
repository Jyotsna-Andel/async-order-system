# 0007. Database per service on one Postgres instance

- **Status:** Accepted
- **Date:** 2026-11-04
- **Deciders:** Tanvi Jain, AI agent
- **Related:** ADR-0002, ADR-0004

## Context

If services share tables, they can bypass messaging. One service reading another's tables
couples them and hides the real failure boundaries we want to test.

## Decision

- Each service has its **own database** (`orders`, `payments`, `restaurants`, `deliveries`, `notifications`)
  on a single local Postgres 17 instance, created by `infra/postgres/init/01-create-databases.sql`.
- A service connects only with its own `*_DATABASE_URL`. **No cross-database queries.** Data from other
  services arrives only through messages (or is copied into a local read model).
- Each service owns its migrations.

## Alternatives considered

| Option               | Pros           | Cons                                                   | Why not chosen                                                     |
| -------------------- | -------------- | ------------------------------------------------------ | ------------------------------------------------------------------ |
| One shared database  | Easy joins     | Tight coupling, breaks the saga's purpose              | Defeats the architecture                                           |
| Schema per service   | One DB         | Cross-schema queries are too easy to write by accident | A separate DB enforces the boundary                                |
| Instance per service | Real isolation | Heavy for local dev                                    | Doesn't add learning value; separate DBs already give the boundary |

## Consequences

**Positive:** enforced boundaries; any one service's DB can be "broken" in chaos tests.
**Negative:** the ops dashboard can't join across services, so it uses order-service's `order_events` timeline (fed by messages).
