import { z } from 'zod';

/** Command: order-service asks payment-service to place a hold on the customer's money. */
export const PaymentAuthorizeV1 = z.object({
  orderId: z.uuid(),
  customerId: z.uuid(),
  /** minor units (paise) */
  amount: z.number().int().positive(),
  currency: z.string().length(3),
});
export type PaymentAuthorizeV1 = z.infer<typeof PaymentAuthorizeV1>;
