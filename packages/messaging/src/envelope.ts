import { randomUUID } from 'node:crypto';
import {
  getPayloadSchema,
  type Envelope,
  type PayloadOf,
  type RegisteredMessageType,
  type RegisteredVersion,
} from '@aos/contracts';

export interface EnvelopeInput<T extends RegisteredMessageType, V extends RegisteredVersion<T>> {
  type: T;
  version: V;
  producer: string;
  /** the orderId */
  correlationId: string;
  /** messageId of the message being handled, when this one is a reaction to it */
  causationId?: string;
  payload: PayloadOf<T, V>;
}

/**
 * Builds an envelope and validates the payload against its registered contract.
 * Failing here (inside the producer's transaction) is far cheaper than a poison message downstream.
 */
export function createEnvelope<T extends RegisteredMessageType, V extends RegisteredVersion<T>>(
  input: EnvelopeInput<T, V>,
): Envelope<PayloadOf<T, V>> {
  const schema = getPayloadSchema(input.type, input.version);
  if (!schema) throw new Error(`No contract registered for ${input.type} v${input.version}`);
  schema.parse(input.payload);

  return {
    messageId: randomUUID(),
    occurredAt: new Date().toISOString(),
    ...input,
  };
}
