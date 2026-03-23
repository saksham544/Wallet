import { pgTable, text, timestamp, numeric, uuid, check } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { user } from './auth-schema.js';

export const wallets = pgTable(
  'wallets',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .unique()
      .references(() => user.id, { onDelete: 'cascade' }),
    balance: numeric('balance', { precision: 12, scale: 2 }).notNull().default('0'),
    eseswaId: text('esewa_id').notNull().unique(),
    pinHash: text('pin_hash').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check('balance_non_negative', sql`${table.balance}::numeric >= 0`),
  ]
);

export const transactions = pgTable(
  'transactions',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    senderWalletId: text('sender_wallet_id').references(() => wallets.id, { onDelete: 'set null' }),
    receiverWalletId: text('receiver_wallet_id').references(() => wallets.id, { onDelete: 'set null' }),
    type: text('type').notNull(),
    amount: numeric('amount', { precision: 12, scale: 2 }).notNull(),
    description: text('description'),
    status: text('status').notNull().default('completed'),
    referenceId: text('reference_id').notNull().unique(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check('type_check', sql`${table.type} IN ('send', 'receive', 'load', 'payment', 'mobile_recharge', 'electricity', 'internet', 'ticket')`),
    check('status_check', sql`${table.status} IN ('pending', 'completed', 'failed')`),
    check('amount_positive', sql`${table.amount}::numeric > 0`),
  ]
);

export const contacts = pgTable(
  'contacts',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    eseswaId: text('esewa_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  }
);
