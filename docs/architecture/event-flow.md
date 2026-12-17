# Event Flow

All arrows between services go through RabbitMQ, and every "publish" really means
**"insert into the outbox in the same transaction; the relay publishes later"** (ADR-0002).
That's left out of most diagrams to keep them readable. Flow 0 shows it once in full.

## Flow 0 — Anatomy of one hop (outbox → broker → inbox)

```mermaid
sequenceDiagram
  autonumber
  participant H as Handler (service A)
  participant DBA as DB A
  participant RL as Outbox relay (A)
  participant MQ as RabbitMQ
  participant C as Consumer (service B)
  participant DBB as DB B

  H->>DBA: BEGIN; update business row; INSERT outbox(msg); COMMIT
  loop every ~200ms
    RL->>DBA: SELECT unsent FROM outbox FOR UPDATE SKIP LOCKED
    RL->>MQ: publish(msg) and wait for confirm
    MQ-->>RL: confirm
    RL->>DBA: UPDATE outbox SET sent_at = now()
  end
  MQ->>C: deliver(msg), manual ack mode
  C->>DBB: BEGIN; INSERT inbox(messageId) (duplicate means skip); side effect; INSERT outbox(next); COMMIT
  C->>MQ: ack
```

Crash points and why each one is safe:

- **Handler crashes before COMMIT:** nothing was written and nothing published. The client or upstream retries.
- **Relay crashes after publish, before `sent_at`:** the message is published again later, and B's inbox drops the duplicate.
- **Consumer crashes before COMMIT:** no ack, so RabbitMQ redelivers to another worker.
- **Consumer crashes after COMMIT, before ack:** redelivered, and the inbox insert conflicts, so B skips it and acks.

## Flow 1 — Happy path

```mermaid
sequenceDiagram
  autonumber
  actor Cu as Customer
  participant O as order-service
  participant P as payment-service
  participant R as restaurant-service
  participant D as delivery-service
  participant N as notification-service

  Cu->>O: POST /orders (Idempotency-Key)
  O->>O: order PLACED + outbox[payment.authorize]<br/>schedule payment-auth-timeout (30s)
  O-->>Cu: 202 Accepted {orderId, status: PLACED}
  O->>P: cmd payment.authorize
  P-->>O: evt payment.authorized
  O->>O: AWAITING_RESTAURANT<br/>schedule restaurant-accept-timeout (120s)
  O->>R: cmd restaurant.order.request
  R-->>O: evt restaurant.order.accepted
  O->>O: PREPARING, cancel accept-timeout
  par capture money
    O->>P: cmd payment.capture
    P-->>O: evt payment.captured
  and find rider
    O->>D: cmd delivery.rider.assign
    D-->>O: evt delivery.rider.assigned
  and cook
    R-->>O: evt restaurant.order.ready
    R-->>D: evt restaurant.order.ready
  end
  D-->>O: evt delivery.picked_up
  O->>O: OUT_FOR_DELIVERY
  D-->>O: evt delivery.delivered
  O->>O: DELIVERED
  O-->>N: evt order.status_changed (every transition)
  N->>N: BullMQ send-notification (jobId = orderId:status)
```

## Flow 2 — Payment declined or timed out

```mermaid
sequenceDiagram
  participant O as order-service
  participant P as payment-service
  O->>P: cmd payment.authorize
  alt declined
    P-->>O: evt payment.authorization_failed
    O->>O: CANCELLED (PAYMENT_FAILED)
  else no answer within 30s (payment-service down)
    O->>O: BullMQ payment-auth-timeout fires<br/>CANCELLED (PAYMENT_TIMEOUT)
    O->>P: cmd payment.void (a late authorization must be released)
  end
```

## Flow 3 — Restaurant rejects or never answers

```mermaid
sequenceDiagram
  participant O as order-service
  participant R as restaurant-service
  participant P as payment-service
  O->>R: cmd restaurant.order.request
  alt rejected
    R-->>O: evt restaurant.order.rejected
  else no answer within 120s
    O->>O: BullMQ restaurant-accept-timeout fires
    O->>R: cmd restaurant.order.cancel
  end
  O->>O: CANCELLED (RESTAURANT_REJECTED / RESTAURANT_TIMEOUT)
  O->>P: cmd payment.void
  Note over O,R: A late "accepted" after cancellation fails the state guard,<br/>so order-service sends restaurant.order.cancel again
```

## Flow 4 — No rider available

```mermaid
sequenceDiagram
  participant O as order-service
  participant D as delivery-service
  participant P as payment-service
  participant R as restaurant-service
  O->>D: cmd delivery.rider.assign
  loop BullMQ rider-search, backoff 15s, up to 10 min
    D->>D: try to assign a free rider
  end
  D-->>O: evt delivery.rider.unavailable
  O->>O: CANCELLED (NO_RIDER_AVAILABLE)
  O->>P: cmd payment.refund (already captured)
  O->>R: cmd restaurant.order.cancel
```

## Flow 5 — Retry and DLQ topology (per consumer queue)

```mermaid
flowchart LR
  EX[aos.commands / aos.events] --> Q[payment.q]
  Q -->|success, commit then ack| OK((done))
  Q -->|transient error, attempt below max| RX[aos.retry]
  RX -->|attempt 1| T1[payment.q.retry.1s<br/>TTL 1s]
  RX -->|attempt 2| T2[payment.q.retry.10s<br/>TTL 10s]
  RX -->|attempt 3| T3[payment.q.retry.60s<br/>TTL 60s]
  T1 & T2 & T3 -->|TTL expires, dead-letter back| Q
  Q -->|permanent error or attempts exhausted| DLQ[payment.q.dlq]
  DLQ -->|ops replay from dashboard| Q
```

Details and the reasoning behind them are in [ADR-0006](../adr/0006-retry-and-dlq-topology.md).
