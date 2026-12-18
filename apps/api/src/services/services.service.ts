import { asc, eq } from "drizzle-orm";
import type { ServiceDto, ServiceUnit } from "@starter/shared/types";
import type {
  CreateServiceInput,
  UpdateServiceInput,
} from "@starter/shared/validators/services";
import { db } from "../db";
import { services } from "../db/schema";
import { toNumber } from "../lib/money";

type ServiceRow = typeof services.$inferSelect;

function mapService(row: ServiceRow): ServiceDto {
  return {
    id: row.id,
    name: row.name,
    unit: row.unit as ServiceUnit,
    pricePerUnit: toNumber(row.pricePerUnit),
    estimatedDays: row.estimatedDays,
    isExpress: row.isExpress,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listServices() {
  const rows = await db
    .select()
    .from(services)
    .orderBy(asc(services.createdAt), asc(services.id));
  return rows.map(mapService);
}

export async function getService(id: string) {
  const [row] = await db
    .select()
    .from(services)
    .where(eq(services.id, id))
    .limit(1);
  return row ? mapService(row) : undefined;
}

export async function createService(input: CreateServiceInput) {
  const [row] = await db
    .insert(services)
    .values({
      name: input.name,
      unit: input.unit,
      pricePerUnit: String(input.pricePerUnit),
      estimatedDays: input.estimatedDays,
      isExpress: input.isExpress,
      isActive: input.isActive,
    })
    .returning();
  return mapService(row);
}

export async function updateService(id: string, input: UpdateServiceInput) {
  const values: Partial<typeof services.$inferInsert> = {};
  if (input.name !== undefined) values.name = input.name;
  if (input.unit !== undefined) values.unit = input.unit;
  if (input.pricePerUnit !== undefined)
    values.pricePerUnit = String(input.pricePerUnit);
  if (input.estimatedDays !== undefined)
    values.estimatedDays = input.estimatedDays;
  if (input.isExpress !== undefined) values.isExpress = input.isExpress;
  if (input.isActive !== undefined) values.isActive = input.isActive;
  const [row] = await db
    .update(services)
    .set(values)
    .where(eq(services.id, id))
    .returning();
  return row ? mapService(row) : undefined;
}
