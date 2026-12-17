# Contracts

Contracts are the **source of truth** for what crosses a service boundary. Code is checked
against them, not the other way round.

| Contract                     | Spec                                         | Code                                                                   |
| ---------------------------- | -------------------------------------------- | ---------------------------------------------------------------------- |
| Messages (commands + events) | [events/asyncapi.yaml](events/asyncapi.yaml) | `packages/contracts/src` (zod schemas → TS types + runtime validation) |
| HTTP APIs                    | [http/openapi.yaml](http/openapi.yaml)       | NestJS DTOs (Phase 1)                                                  |

## Message envelope (all messages)

```json
{
  "messageId": "5f0c…uuid", // idempotency key for consumers (inbox)
  "type": "payment.authorized", // routing key = type
  "version": 1, // payload schema version
  "occurredAt": "2026-11-04T10:00:00.000Z",
  "producer": "payment-service",
  "correlationId": "<orderId>", // every message of one order shares it
  "causationId": "<messageId that caused this>",
  "payload": {}
}
```

Also set as AMQP properties: `messageId`, `type`, `correlationId`, `contentType=application/json`,
`deliveryMode=2` (persistent), plus header `x-version`.

## Rules

1. **Validate on consume.** A payload that fails its schema is a `NonRetryableError`, so it goes straight to the DLQ.
2. **Versioning:** additive optional fields are OK in the same version. Removing, renaming or retyping a field
   requires a **new version** (`OrderPlacedV2`). The producer emits both during migration, consumers move over, then V1 is removed.
3. **Money** = integer minor units (paise) + `currency` (ISO 4217). **Time** = ISO-8601 UTC strings. **IDs** = UUIDs.
4. Payloads carry what consumers need to act **without calling back** to the producer.
5. New message? Use the `add-event-contract` skill. It updates the zod schema, the catalog, AsyncAPI, and this list.

## Message catalog

Status: 📝 named in catalog · ✅ schema defined

| Type                                                                                   | Kind    | Producer   | Consumers         | Status |
| -------------------------------------------------------------------------------------- | ------- | ---------- | ----------------- | ------ |
| `payment.authorize`                                                                    | command | order      | payment           | 📝     |
| `payment.capture`                                                                      | command | order      | payment           | 📝     |
| `payment.void`                                                                         | command | order      | payment           | 📝     |
| `payment.refund`                                                                       | command | order      | payment           | 📝     |
| `restaurant.order.request`                                                             | command | order      | restaurant        | 📝     |
| `restaurant.order.cancel`                                                              | command | order      | restaurant        | 📝     |
| `delivery.rider.assign`                                                                | command | order      | delivery          | 📝     |
| `delivery.cancel`                                                                      | command | order      | delivery          | 📝     |
| `order.placed`                                                                         | event   | order      | notification      | 📝     |
| `order.status_changed`                                                                 | event   | order      | notification, web | 📝     |
| `order.cancelled`                                                                      | event   | order      | notification      | 📝     |
| `order.delivered`                                                                      | event   | order      | notification      | 📝     |
| `payment.authorized` / `.authorization_failed` / `.captured` / `.voided` / `.refunded` | event   | payment    | order             | 📝     |
| `restaurant.order.accepted` / `.rejected`                                              | event   | restaurant | order             | 📝     |
| `restaurant.order.ready`                                                               | event   | restaurant | order, delivery   | 📝     |
| `delivery.rider.assigned` / `.rider.unavailable` / `.picked_up` / `.delivered`         | event   | delivery   | order             | 📝     |
