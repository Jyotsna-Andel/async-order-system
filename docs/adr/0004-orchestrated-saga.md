# 0004. Orchestrated saga in order-service; commands vs events

- **Status:** Accepted
- **Date:** 2026-11-04
- **Deciders:** Tanvi Jain, AI agent
- **Related:** [overview § state machine](../architecture/overview.md), [event-flow](../architecture/event-flow.md)

## Context

An order spans payment, restaurant and delivery, each with its own database. There's no
distributed transaction, so we need a saga: local steps plus compensations. Steps can arrive
late, out of order, or duplicated.

## Decision

1. **Orchestration:** `order-service` owns the order state machine and decides every next step.
2. **Two message kinds:**
   - **Commands** (`payment.capture`) go to the `aos.commands` _direct_ exchange and are consumed by exactly one owning service.
   - **Events** (`payment.captured`) go to the `aos.events` _topic_ exchange, and any service may subscribe.
     Naming: commands are `<service>.<entity?>.<verb>`; events are `<service>.<entity?>.<past_participle>`.
3. **Guarded transitions:** every state change is `UPDATE orders SET status=$new WHERE id=$id AND status=$expected`.
   0 rows updated means the event is stale or a duplicate, so we skip it and compensate if needed (e.g. late accept → `restaurant.order.cancel`).
4. **Compensations:** before capture → `payment.void`; after capture → `payment.refund`; restaurant engaged → `restaurant.order.cancel`.
5. **Timeline:** every handled message is appended to `order_events` (the ops dashboard timeline).
6. One permitted choreography shortcut: delivery-service subscribes to `restaurant.order.ready` directly,
   because it's a pure fact the rider simulator needs, not a decision.

## Alternatives considered

| Option                                      | Pros                             | Cons                                                                               | Why not chosen                            |
| ------------------------------------------- | -------------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------- |
| Choreography (services react to each other) | No central coordinator           | Flow is implicit and spread across services; hard to see, test and add timeouts to | We want a visible, testable state machine |
| Workflow engine (Temporal)                  | Durable timers, retries built in | Hides exactly the mechanics this project should teach                              | Out of scope                              |

## Consequences

**Positive:** one place to read the whole flow; timeouts and compensations are explicit; easy timeline.
**Negative:** order-service is central and must be highly available (it's stateless apart from the DB, so we scale it horizontally).
