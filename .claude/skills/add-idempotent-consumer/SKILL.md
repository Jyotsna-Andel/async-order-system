---
name: add-idempotent-consumer
description: Wire a NestJS service to consume a RabbitMQ command or event safely, with inbox dedupe, a single transaction, outbox for follow-up messages, manual ack, error classification, retry tiers and DLQ, plus tests for duplicates and crashes.
---

# Add an idempotent consumer

Prerequisite: the message has a contract (`add-event-contract`). Invariants: CLAUDE.md #1–#5.

## Handler shape (one transaction, always)

```ts
// pseudo-code: real helpers come from @aos/messaging
async handle(env: Envelope<PaymentCaptureV1>, tx: Tx) {
  // 1. inbox insert first: a conflict means already processed → return (wrapper acks)
  // 2. load aggregate, apply a GUARDED change: UPDATE ... WHERE status = $expected
  //    0 rows → stale or duplicate → decide: no-op, or emit a compensation via outbox
  // 3. insert follow-up messages into the outbox (same tx), causationId = env.messageId
}
// the wrapper commits, then acks. On error: classify → retry tier or DLQ (ADR-0006)
```

## Steps

1. Bind the routing key to the service's main queue in its topology declaration (`<svc>.q`; retry tiers and DLQ are created by the library).
2. Validate the payload with the contract schema. A failure is a `NonRetryableError`.
3. Implement the handler as shown above. Business rules that can never succeed throw `NonRetryableError`.
4. If it needs a timer (e.g. "if no answer in N s"), schedule a BullMQ job with a **deterministic jobId**
   from the handler, and make the job re-check state (ADR-0003).
5. **Tests (required):**
   - happy path → state changed + expected outbox rows;
   - **same message twice** → one side effect, second is a no-op;
   - **stale message** (state already moved on) → no change, compensation if specified;
   - invalid payload → `NonRetryableError`;
   - transient failure (mock throws) → retried, not DLQ'd.
6. Add or update the failure-mode row in `docs/architecture/failure-modes.md` (Test column).
7. Explain to the user which failure each part of the handler protects against.
