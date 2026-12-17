# 0002. Transactional outbox with a polling relay

- **Status:** Accepted
- **Date:** 2026-11-04
- **Deciders:** Tanvi Jain, AI agent
- **Related:** ADR-0005, ADR-0006, [failure-modes F2–F5](../architecture/failure-modes.md)

## Context

Every state change in a service must be followed by a message (e.g. order `PLACED` → `payment.authorize`).
Postgres and RabbitMQ can't share a transaction. Writing to one and then the other (the _dual-write_)
fails in two ways:

- commit, then crash before publishing: the order is stuck forever;
- publish, then the commit fails: a phantom event for an order that doesn't exist.

## Decision

1. Every service has an `outbox` table:
   `id uuid pk, message_id uuid unique, exchange, routing_key, payload jsonb, headers jsonb, created_at, sent_at null, attempts int, last_error`.
2. Business code **never publishes directly**. It inserts outbox rows **in the same transaction** as the business change.
3. A **polling relay** (shared library `@aos/messaging`, running inside each service process):
   - claims a batch: `SELECT ... WHERE sent_at IS NULL ORDER BY created_at LIMIT 100 FOR UPDATE SKIP LOCKED`;
   - publishes each with **publisher confirms**, persistent delivery mode, `messageId` set;
   - sets `sent_at` only after the confirm. On error it increments `attempts` and backs off.
4. Polls every ~200 ms when idle, and immediately again when a batch was full.
5. Sent rows are purged after 7 days by a cleanup job.

Guarantee: **at-least-once publishing**. Duplicates are expected and removed by consumer inboxes (ADR-0005).

## Alternatives considered

| Option                             | Pros                       | Cons                                                                                   | Why not chosen                                                          |
| ---------------------------------- | -------------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Publish directly after commit      | Simple                     | Loses events on crash (F2)                                                             | Unsafe, which is the whole point of the project                         |
| CDC (Debezium on WAL)              | No polling, lowest latency | Kafka Connect / extra infra, heavy for local dev                                       | Too much ops for the learning value                                     |
| `LISTEN/NOTIFY` instead of polling | Lower latency              | Notifications are lost if the relay is down, so polling is needed as a fallback anyway | Can be added later as an optimization                                   |
| Separate relay process             | Independent scaling        | One more process to deploy and kill                                                    | In-process is simpler; SKIP LOCKED makes multiple instances safe anyway |

## Consequences

**Positive:** no lost events; RabbitMQ outages only delay messages (F3); multiple instances are safe (F5).
**Negative:** up to ~200 ms extra latency per hop; outbox table needs cleanup; per-order message ordering is
best-effort (consumers must use state guards, ADR-0004).
**Follow-ups:** Phase 2 builds `@aos/messaging` outbox + relay; metrics for outbox lag (oldest unsent row age).
