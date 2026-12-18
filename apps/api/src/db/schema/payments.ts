import {
  index,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { orders } from "./orders";
import { user } from "./user";

export const paymentMethodEnum = pgEnum("payment_method", [
  "cash",
  "transfer",
]);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    method: paymentMethodEnum("method").notNull(),
    receivedBy: text("received_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    paidAt: timestamp("paid_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    notes: text("notes").default("").notNull(),
  },
  (table) => [index("payments_order_idx").on(table.orderId)],
);
