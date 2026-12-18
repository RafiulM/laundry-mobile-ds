import {
  boolean,
  integer,
  numeric,
  pgEnum,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const serviceUnitEnum = pgEnum("service_unit", ["kg", "pcs", "paket"]);

export const services = pgTable("services", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 80 }).notNull(),
  unit: serviceUnitEnum("unit").notNull(),
  pricePerUnit: numeric("price_per_unit", {
    precision: 12,
    scale: 2,
  }).notNull(),
  estimatedDays: integer("estimated_days").notNull(),
  isExpress: boolean("is_express").default(false).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});
