# Load & Chaos Testing Plan (Phase 6)

Goal: prove the [success criteria](../00-project-brief.md#5-success-criteria-acceptance-for-the-whole-project).

## Scenarios (k6, `load-tests/`)

| Scenario        | Load                                                  | Chaos                                              | Proves                       |
| --------------- | ----------------------------------------------------- | -------------------------------------------------- | ---------------------------- |
| `baseline`      | Ramp to 50 orders/s, 10 min                           | none                                               | Throughput, p95 latency (S6) |
| `duplicates`    | 20 orders/s, 30% resent with the same Idempotency-Key | none                                               | S7, F1                       |
| `worker-kill`   | 50 orders/s, 10 min                                   | `docker kill` a random service container every 30s | S1–S4, F6, F7                |
| `broker-outage` | 20 orders/s                                           | stop RabbitMQ for 60s mid-run                      | F3 (outbox absorbs)          |
| `flaky-deps`    | 30 orders/s                                           | `CHAOS_FAIL_RATE=0.2` on payment                   | F8 retries                   |
| `poison`        | baseline                                              | inject N invalid messages                          | S5, F9                       |

## Reconciliation (after load stops + drain window)

A script queries every service DB and checks:

1. every order from k6's log exists exactly once and is `DELIVERED` or `CANCELLED` (S1, S4);
2. captures per order ≤ 1; every cancelled-after-capture order has a refund (S2);
3. no duplicate side-effect rows (rider assignments, notifications per `orderId:status`) (S3);
4. DLQ count == injected poison count (S5).

## Report

Each run writes `docs/load-testing/results/<date>-<scenario>.md`: config, k6 summary, reconciliation output,
queue-depth and outbox-lag graphs, findings.
