# Architecture Overview

## 1. System context

```mermaid
flowchart LR
  subgraph Web["apps/web (Next.js)"]
    SF[Storefront]
    RV[Restaurant view]
    OPS[Ops dashboard]
  end

  subgraph Services["NestJS services"]
    ORD[order-service<br/>saga orchestrator]
    PAY[payment-service<br/>fake gateway]
    RES[restaurant-service<br/>+ restaurant bot]
    DEL[delivery-service<br/>+ rider simulator]
    NOT[notification-service]
  end

  subgraph Infra
    PG[(PostgreSQL<br/>db per service)]
    MQ{{RabbitMQ<br/>aos.commands / aos.events / aos.retry}}
    RD[(Redis<br/>BullMQ)]
  end

  SF -- HTTP --> ORD
  RV -- HTTP --> RES
  OPS -- HTTP --> ORD
  ORD & PAY & RES & DEL & NOT --- PG
  ORD & PAY & RES & DEL & NOT <--> MQ
  ORD & DEL & NOT --- RD
```

## 2. Services and what they own

| Service                  | Owns (DB)                                                        | Consumes                                                   | Produces                       | BullMQ jobs                                         |
| ------------------------ | ---------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------ | --------------------------------------------------- |
| **order-service**        | orders, order_events (timeline), idempotency_keys, outbox, inbox | all `payment.*`, `restaurant.order.*`, `delivery.*` events | all commands; `order.*` events | `payment-auth-timeout`, `restaurant-accept-timeout` |
| **payment-service**      | payments (auth/capture/void/refund ledger), outbox, inbox        | `payment.*` commands                                       | `payment.*` events             | —                                                   |
| **restaurant-service**   | restaurant_orders, menu, outbox, inbox                           | `restaurant.order.*` commands                              | `restaurant.order.*` events    | `bot-decide`, `bot-prepare` (simulation)            |
| **delivery-service**     | riders, deliveries, outbox, inbox                                | `delivery.*` commands, `restaurant.order.ready` event      | `delivery.*` events            | `rider-search` (retrying), `rider-simulate`         |
| **notification-service** | notifications (sent log), inbox                                  | `order.*` events                                           | —                              | `send-notification`                                 |
| **web**                  | —                                                                | HTTP + polling/SSE                                         | HTTP                           | —                                                   |

**Why this split:** each service maps to a real independent party that can fail on its own.
That gives us real failure boundaries to test, not artificial ones.

## 3. Order state machine (owned by order-service)

```mermaid
stateDiagram-v2
  [*] --> PLACED: POST /orders
  PLACED --> AWAITING_RESTAURANT: payment.authorized
  PLACED --> CANCELLED: payment.authorization_failed / auth timeout
  AWAITING_RESTAURANT --> PREPARING: restaurant.order.accepted<br/>(capture payment, request rider)
  AWAITING_RESTAURANT --> CANCELLED: rejected / accept timeout<br/>(void authorization)
  PREPARING --> OUT_FOR_DELIVERY: delivery.picked_up
  PREPARING --> CANCELLED: delivery.rider.unavailable<br/>(refund, cancel restaurant order)
  OUT_FOR_DELIVERY --> DELIVERED: delivery.delivered
  DELIVERED --> [*]
  CANCELLED --> [*]
```

Inside `PREPARING`, two milestones are tracked as columns and can arrive in any order:
`rider_assigned_at` (from `delivery.rider.assigned`) and `food_ready_at` (from `restaurant.order.ready`).
The rider simulator picks up only when both are true.

`CANCELLED` always carries a `cancel_reason`: `PAYMENT_FAILED`, `PAYMENT_TIMEOUT`,
`RESTAURANT_REJECTED`, `RESTAURANT_TIMEOUT`, `NO_RIDER_AVAILABLE`.

**Transitions are guarded**: a handler applies a transition only if the current state allows it
(`UPDATE ... WHERE id = $1 AND status = $expected`). A late or duplicate event, e.g. `restaurant.order.accepted`
after the accept-timeout already cancelled the order, is a no-op plus a compensation
(cancel the restaurant order). This is how we handle _races_, not just duplicates.

## 4. Reliability building blocks

| Block                        | Protects against                                                | ADR                                                        |
| ---------------------------- | --------------------------------------------------------------- | ---------------------------------------------------------- |
| Transactional outbox + relay | Lost events (DB commit succeeded, publish failed)               | [0002](../adr/0002-transactional-outbox.md)                |
| Idempotency key on API       | Client retry / double-click creating two orders                 | [0005](../adr/0005-idempotency-strategy.md)                |
| Inbox table per consumer     | Redelivered message applying a side effect twice                | [0005](../adr/0005-idempotency-strategy.md)                |
| Manual ack after commit      | Worker crash mid-processing losing the message                  | [0006](../adr/0006-retry-and-dlq-topology.md)              |
| Retry tiers + DLQ            | Transient failures (retry) vs poison messages (park for humans) | [0006](../adr/0006-retry-and-dlq-topology.md)              |
| BullMQ delayed jobs          | Waiting forever for a party that never answers                  | [0003](../adr/0003-rabbitmq-vs-bullmq-responsibilities.md) |
| Guarded state transitions    | Out-of-order / late events                                      | [0004](../adr/0004-orchestrated-saga.md)                   |

## 5. Repository layout

```
apps/            order-service, payment-service, restaurant-service, delivery-service,
                 notification-service (NestJS), web (Next.js)
packages/        contracts (envelope, catalog, schemas), messaging (outbox/inbox/consumer lib, Phase 2)
infra/           docker-compose + init scripts
load-tests/      k6 scenarios, chaos scripts, reconciliation
docs/            brief, engagement, progress, architecture, ADRs, contracts, runbooks, load-testing
.claude/skills/  reusable AI recipes
```

See [event-flow.md](event-flow.md) for message-level sequences and [failure-modes.md](failure-modes.md)
for the "what if X crashes at step Y" matrix.
