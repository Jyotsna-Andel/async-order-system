import { z } from 'zod';

/** Event: a customer's order was accepted by the API. Carries everything subscribers need. */
export const OrderPlacedV1 = z.object({
  orderId: z.uuid(),
  customerId: z.uuid(),
  restaurantId: z.uuid(),
  items: z
    .array(
      z.object({
        menuItemId: z.uuid(),
        name: z.string(),
        /** minor units (paise) */
        unitPrice: z.number().int().nonnegative(),
        quantity: z.number().int().positive(),
      }),
    )
    .min(1),
  /** minor units (paise) */
  totalAmount: z.number().int().positive(),
  currency: z.string().length(3),
  deliveryAddress: z.string(),
  placedAt: z.iso.datetime(),
});
export type OrderPlacedV1 = z.infer<typeof OrderPlacedV1>;
