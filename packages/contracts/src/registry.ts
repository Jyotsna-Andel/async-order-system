import type { z } from 'zod';
import { OrderPlacedV1 } from './messages/order-placed.v1';
import { PaymentAuthorizeV1 } from './messages/payment-authorize.v1';
import { Commands, Events, type MessageType } from './routing';

/**
 * type → version → payload schema. Producers validate before writing to the outbox and
 * consumers validate on receipt, so a message that breaks its contract never travels silently.
 */
export const MessageSchemas = {
  [Commands.PaymentAuthorize]: { 1: PaymentAuthorizeV1 },
  [Events.OrderPlaced]: { 1: OrderPlacedV1 },
} as const satisfies Partial<Record<MessageType, Record<number, z.ZodType>>>;

type Registry = typeof MessageSchemas;
export type RegisteredMessageType = keyof Registry;
export type RegisteredVersion<T extends RegisteredMessageType> = keyof Registry[T] & number;
export type PayloadOf<T extends RegisteredMessageType, V extends RegisteredVersion<T>> =
  Registry[T][V] extends z.ZodType ? z.infer<Registry[T][V]> : never;

export function getPayloadSchema(type: string, version: number): z.ZodType | undefined {
  const versions = (MessageSchemas as Record<string, Record<number, z.ZodType>>)[type];
  return versions?.[version];
}
