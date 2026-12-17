---
name: add-event-contract
description: Add a new command or event (or a new version of one) to the messaging contracts. Updates the zod schema in @aos/contracts, the routing catalog, AsyncAPI, and the contracts catalog doc.
---

# Add / change a message contract

Decide first: **command** (asks one service to act, `<service>.<entity?>.<verb>`) or **event** (a fact, `<service>.<entity?>.<past_participle>`). See ADR-0004.

## Steps

1. **Catalog**: add the type to `Commands` or `Events` in `packages/contracts/src/routing.ts` if it isn't there.
2. **Schema**: create `packages/contracts/src/messages/<type-with-dashes>.v<N>.ts`:
   ```ts
   import { z } from 'zod';
   export const PaymentAuthorizedV1 = z.object({
     orderId: z.uuid(),
     paymentId: z.uuid(),
     amount: z.number().int().positive(), // minor units
     currency: z.string().length(3),
   });
   export type PaymentAuthorizedV1 = z.infer<typeof PaymentAuthorizedV1>;
   ```
   Payloads must carry everything the consumer needs without calling the producer back.
   Register it in the message registry (type + version → schema) and export it from `src/index.ts`.
3. **Breaking change?** (remove, rename or retype a field) → create `.v<N+1>.ts`; never edit a released version.
4. **AsyncAPI**: add the message under the right channel in `docs/contracts/events/asyncapi.yaml`.
5. **Catalog doc**: update the table in `docs/contracts/README.md` (producer, consumers, status ✅).
6. **Event flow**: if this changes a flow, update `docs/architecture/event-flow.md`.
7. Run `pnpm --filter @aos/contracts build` and `pnpm typecheck` (consumers must still compile).
8. Explain to the user: what the message means, who produces and consumes it, and which failure path it supports.
