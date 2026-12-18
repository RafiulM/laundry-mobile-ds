import { and, asc, desc, eq, ilike, or, sql } from "drizzle-orm";
import type { CustomerDto } from "@starter/shared/types";
import type {
  CreateCustomerInput,
  ListCustomersInput,
  UpdateCustomerInput,
} from "@starter/shared/validators/customers";
import { db } from "../db";
import { customers, orders } from "../db/schema";
import { toNumber } from "../lib/money";

type CustomerAggregateRow = {
  id: string;
  name: string;
  phone: string;
  address: string;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
  orderCount: number;
  totalSpent: string;
  lastOrderAt: Date | string | null;
};

function mapCustomer(row: CustomerAggregateRow): CustomerDto {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    address: row.address,
    notes: row.notes,
    orderCount: Number(row.orderCount),
    totalSpent: toNumber(row.totalSpent),
    lastOrderAt: row.lastOrderAt
      ? new Date(row.lastOrderAt).toISOString()
      : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

const aggregateFields = {
  id: customers.id,
  name: customers.name,
  phone: customers.phone,
  address: customers.address,
  notes: customers.notes,
  createdAt: customers.createdAt,
  updatedAt: customers.updatedAt,
  orderCount: sql<number>`count(distinct ${orders.id})::int`,
  totalSpent: sql<string>`coalesce(sum(case when ${orders.status} <> 'cancelled' then ${orders.totalAmount} else 0 end), 0)::text`,
  lastOrderAt: sql<Date | null>`max(${orders.receivedAt})`,
};

export async function listCustomers(input: ListCustomersInput) {
  const conditions = [];
  if (input.q) {
    const pattern = `%${input.q}%`;
    conditions.push(
      or(ilike(customers.name, pattern), ilike(customers.phone, pattern)),
    );
  }
  const rows = await db
    .select(aggregateFields)
    .from(customers)
    .leftJoin(orders, eq(orders.customerId, customers.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .groupBy(customers.id)
    .orderBy(desc(sql`max(${orders.receivedAt})`), asc(customers.name))
    .limit(input.limit + 1)
    .offset(input.offset);
  return {
    data: rows.slice(0, input.limit).map(mapCustomer),
    meta: {
      limit: input.limit,
      offset: input.offset,
      hasMore: rows.length > input.limit,
    },
  };
}

export async function getCustomer(id: string) {
  const [row] = await db
    .select(aggregateFields)
    .from(customers)
    .leftJoin(orders, eq(orders.customerId, customers.id))
    .where(eq(customers.id, id))
    .groupBy(customers.id)
    .limit(1);
  return row ? mapCustomer(row) : undefined;
}

export async function createCustomer(input: CreateCustomerInput) {
  const [created] = await db
    .insert(customers)
    .values({
      name: input.name,
      phone: input.phone,
      address: input.address,
      notes: input.notes,
    })
    .returning({ id: customers.id });
  return (await getCustomer(created.id))!;
}

export async function updateCustomer(id: string, input: UpdateCustomerInput) {
  const values: Partial<typeof customers.$inferInsert> = {};
  if (input.name !== undefined) values.name = input.name;
  if (input.phone !== undefined) values.phone = input.phone;
  if (input.address !== undefined) values.address = input.address;
  if (input.notes !== undefined) values.notes = input.notes;
  const [row] = await db
    .update(customers)
    .set(values)
    .where(eq(customers.id, id))
    .returning({ id: customers.id });
  if (!row) return undefined;
  return getCustomer(row.id);
}
