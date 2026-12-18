import {
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const outletSettings = pgTable("outlet_settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  outletName: varchar("outlet_name", { length: 80 }).notNull(),
  address: text("address").default("").notNull(),
  phone: varchar("phone", { length: 30 }).default("").notNull(),
  receiptTemplate: text("receipt_template").default("").notNull(),
  defaultDiscount: numeric("default_discount", { precision: 12, scale: 2 })
    .default("0")
    .notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});
