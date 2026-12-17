import type { Envelope } from '@aos/contracts';
import type { PgDatabase } from 'drizzle-orm/pg-core';
import { outbox } from './schema';

/** A Drizzle Postgres database *or transaction* handle. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type PgExecutor = PgDatabase<any, any, any>;

export interface OutgoingMessage {
  exchange: string;
  envelope: Envelope;
}

/**
 * Queues messages for publishing. Always pass the *transaction* that makes the business change:
 * that is what makes "state changed" and "message will be sent" a single atomic fact (ADR-0002).
 */
export async function enqueue(tx: PgExecutor, ...messages: OutgoingMessage[]): Promise<void> {
  if (messages.length === 0) return;
  await tx.insert(outbox).values(
    messages.map(({ exchange, envelope }) => ({
      messageId: envelope.messageId,
      exchange,
      routingKey: envelope.type,
      payload: envelope,
      headers: { 'x-version': envelope.version },
    })),
  );
}
