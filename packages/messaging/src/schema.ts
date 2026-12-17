import { sql } from 'drizzle-orm';
import {
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

/**
 * Transactional outbox (ADR-0002). Rows are inserted in the same transaction as the business
 * change; the relay publishes them and sets sent_at only after a broker confirm.
 * Each service re-exports this from its own schema, so it gets its own copy in its own database.
 */
export const outbox = pgTable(
  'outbox',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    messageId: uuid('message_id').notNull().unique(),
    exchange: text('exchange').notNull(),
    routingKey: text('routing_key').notNull(),
    /** the full Envelope */
    payload: jsonb('payload').notNull(),
    headers: jsonb('headers').$type<Record<string, unknown>>().notNull().default({}),
    // clock_timestamp(), not now(): now() is fixed per transaction, so rows inserted together
    // would tie and the relay could publish them out of insertion order.
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .default(sql`clock_timestamp()`),
    sentAt: timestamp('sent_at', { withTimezone: true }),
    attempts: integer('attempts').notNull().default(0),
    lastError: text('last_error'),
  },
  // The relay only ever scans unsent rows; a partial index keeps that scan small as sent rows pile up.
  (t) => [index('outbox_unsent_idx').on(t.createdAt).where(sql`${t.sentAt} is null`)],
);

/**
 * Consumer inbox (ADR-0005). Inserted in the same transaction as a handler's side effect;
 * a primary-key conflict means this consumer already processed the message.
 */
export const inbox = pgTable(
  'inbox',
  {
    messageId: uuid('message_id').notNull(),
    consumer: text('consumer').notNull(),
    processedAt: timestamp('processed_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.messageId, t.consumer] })],
);
