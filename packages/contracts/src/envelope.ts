import { z } from 'zod';

/**
 * Every message on RabbitMQ is wrapped in this envelope (see docs/contracts/README.md).
 *
 * - messageId     consumers' idempotency key: recorded in their inbox table (ADR-0005)
 * - correlationId the orderId; ties every message of one order together for tracing
 * - causationId   messageId of the message that caused this one (builds the causal chain)
 * - version       payload schema version; a breaking change means a new version, never an edit
 */
export const EnvelopeSchema = z.object({
  messageId: z.uuid(),
  type: z.string().min(1),
  version: z.number().int().positive(),
  occurredAt: z.iso.datetime(),
  producer: z.string().min(1),
  correlationId: z.string().min(1),
  causationId: z.uuid().optional(),
  payload: z.unknown(),
});

export type Envelope<TPayload = unknown> = Omit<z.infer<typeof EnvelopeSchema>, 'payload'> & {
  payload: TPayload;
};
