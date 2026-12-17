# 0006. Retry tier queues + DLQ per consumer

- **Status:** Accepted
- **Date:** 2026-11-04
- **Deciders:** Tanvi Jain, AI agent
- **Related:** ADR-0003, ADR-0005, [event-flow § Flow 5](../architecture/event-flow.md)

## Context

Handlers fail for two different reasons:

- **transient** (DB timeout, gateway 503): likely to succeed later;
- **permanent** (schema validation, bug): will never succeed.

`nack(requeue=true)` retries immediately and forever, which hot-loops and blocks the queue.
Plain DLX-on-reject has no delay.

## Decision

Per consumer queue `<svc>.q` (quorum queue, durable):

| Queue                              | Purpose                                                                                                                                         |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `<svc>.q`                          | Main queue, bound to the commands/events it handles                                                                                             |
| `<svc>.q.retry.1s`, `.10s`, `.60s` | No consumers; `x-message-ttl` = tier; `x-dead-letter-exchange=""` with routing key `<svc>.q`, so an expired message goes back to the main queue |
| `<svc>.q.dlq`                      | Parked messages for humans                                                                                                                      |

Consumer behaviour:

1. **Manual ack**, `prefetch = 10`. Ack only after the DB transaction commits.
2. Errors are classified: `RetryableError` (default for infrastructure errors) vs `NonRetryableError` (validation, unknown type, invariant violation).
3. Retryable and `x-attempt < 3`: publish a copy to the next retry tier with `x-attempt + 1` and the original headers. **Wait for the confirm, then ack the original.**
4. Non-retryable or attempts exhausted: publish to `<svc>.q.dlq` with `x-error`, `x-failed-at`, `x-attempt`, confirm, ack.
5. Process crash means no ack, so RabbitMQ redelivers (doesn't count against attempts; quorum queues track `x-delivery-count` and dead-letter after a limit as a final guard).
6. **Replay:** ops dashboard / CLI moves DLQ messages back to `<svc>.q` with `x-attempt` reset. Messages keep their `messageId`, so inboxes still dedupe.

Republish-then-ack isn't atomic. A crash between the two creates a duplicate, which the inbox absorbs (ADR-0005).

## Alternatives considered

| Option                                        | Pros             | Cons                                                | Why not chosen                          |
| --------------------------------------------- | ---------------- | --------------------------------------------------- | --------------------------------------- |
| `nack(requeue)`                               | Trivial          | Hot loop, no delay, poison message blocks the queue | Unsafe                                  |
| Delayed-message plugin                        | Arbitrary delays | Non-core plugin, delays not replicated              | Core TTL+DLX is standard and observable |
| In-memory retry with `setTimeout` in consumer | Simple           | Lost on crash, holds prefetch slots                 | Unsafe under chaos                      |

## Consequences

**Positive:** transient failures self-heal with backoff; poison messages are isolated and visible; replay is safe.
**Negative:** 5 queues per consumer, so topology is declared in code by `@aos/messaging` (not by hand); retries can reorder messages, so state guards are required (ADR-0004).
