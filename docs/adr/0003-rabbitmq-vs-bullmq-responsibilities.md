# 0003. RabbitMQ for inter-service messaging, BullMQ for in-service jobs

- **Status:** Accepted
- **Date:** 2026-11-04
- **Deciders:** Tanvi Jain, AI agent
- **Related:** ADR-0002, ADR-0006

## Context

We have two queueing technologies. Without a clear rule, the same kind of work ends up on both,
and failure handling becomes inconsistent.

## Decision

| Use **RabbitMQ** for                                  | Use **BullMQ (Redis)** for                                 |
| ----------------------------------------------------- | ---------------------------------------------------------- |
| Messages **between services** (commands and events)   | Work **inside one service**                                |
| Fan-out: one event, many subscribers (topic exchange) | **Delayed / scheduled** jobs: timeouts, "try again in 15s" |
| Durable, routed, broker-level retry/DLQ (ADR-0006)    | Jobs with built-in attempts, backoff, concurrency limits   |
|                                                       | Rate-limited work (sending notifications)                  |

Concrete jobs: `payment-auth-timeout`, `restaurant-accept-timeout` (order-service);
`rider-search` (delivery-service); `send-notification` (notification-service); restaurant bot simulation.

Rules:

- A BullMQ job never sends to another service directly. If it needs to, it **writes to the outbox**.
- Every job uses a **deterministic `jobId`** (e.g. `restaurant-timeout:{orderId}`), so scheduling twice creates one job.
- Job handlers must be idempotent and re-check state (the timeout handler checks the order is _still_ `AWAITING_RESTAURANT`).
- Redis runs with AOF persistence and `maxmemory-policy noeviction` (BullMQ requirement).

## Alternatives considered

| Option                                   | Pros           | Cons                                                              | Why not chosen                                          |
| ---------------------------------------- | -------------- | ----------------------------------------------------------------- | ------------------------------------------------------- |
| RabbitMQ only (delayed-message plugin)   | One technology | Plugin isn't core and has limits at scale; no job UI or progress  | BullMQ is better suited to job semantics                |
| BullMQ only                              | One technology | No real pub/sub fan-out or routing; Redis as the only event store | Weak fit for inter-service events                       |
| DB-polled timeouts (`timeout_at` column) | No Redis       | Builds a scheduler by hand                                        | Kept as the **reconciliation sweeper** fallback for F16 |

## Consequences

**Positive:** each tool does what it's best at; the "where does this go?" rule is easy to apply.
**Negative:** two systems to run and monitor; Redis loss can drop timers, mitigated by AOF and a sweeper that re-schedules missing timeouts.
