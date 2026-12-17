# 0005. Idempotency: API keys + consumer inbox

- **Status:** Accepted
- **Date:** 2026-11-04
- **Deciders:** Tanvi Jain, AI agent
- **Related:** ADR-0002, [failure-modes F1, F4, F7, F15, F17](../architecture/failure-modes.md)

## Context

We deliberately accept **at-least-once** delivery everywhere: client retries, relay re-publishes,
broker redeliveries. Exactly-once _delivery_ is impossible across a network. We need exactly-once _effects_.

## Decision

### A. API layer: `Idempotency-Key` header (required on `POST /orders`)

Table `idempotency_keys(key pk, request_hash, status, response_code, response_body, created_at)`.

1. In the same transaction as the order insert: `INSERT ... (key, request_hash, status='COMPLETED', response)`.
2. Key exists with the same hash → return the stored response (same status and body).
3. Key exists with a different hash → `422` (key reused for a different request).
4. Concurrent duplicate → the unique-constraint conflict waits on the first transaction, then returns the stored response.
5. Keys expire after 24 h.

Postgres is the source of truth. A Redis fast-path cache can come later if load tests show a need.

### B. Consumer layer: inbox table

Table `inbox(message_id, consumer, processed_at, pk(message_id, consumer))`.
Each handler runs in **one transaction**: `INSERT inbox` → business change → outbox inserts → `COMMIT` → **ack**.
Unique violation on the inbox insert means it was already processed, so we ack and skip.

### C. Business-level uniqueness (defence in depth)

Natural unique keys where they exist: one capture per payment, one active delivery per order,
notification jobId = `orderId:status`.

## Alternatives considered

| Option                               | Pros      | Cons                                                           | Why not chosen                      |
| ------------------------------------ | --------- | -------------------------------------------------------------- | ----------------------------------- |
| Redis-only dedupe (SETNX)            | Fast      | Not atomic with the Postgres side effect, and lost on eviction | Can't guarantee exactly-once effect |
| "Naturally idempotent" handlers only | No tables | Not every operation is (capture, notify)                       | Fragile                             |

## Consequences

**Positive:** duplicates are harmless at every layer, which is what makes F6/F7 chaos safe.
**Negative:** one extra insert per message; inbox and key cleanup jobs needed.
