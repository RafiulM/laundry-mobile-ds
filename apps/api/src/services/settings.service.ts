import { eq } from "drizzle-orm";
import type { OutletSettingsDto } from "@starter/shared/types";
import type { UpdateSettingsInput } from "@starter/shared/validators/settings";
import { db } from "../db";
import { outletSettings } from "../db/schema";
import { toNumber } from "../lib/money";

export const DEFAULT_RECEIPT_TEMPLATE = [
  "Halo {pelanggan} 👋",
  "",
  "Cucian kamu di {outlet} sudah siap diambil.",
  "Kode order: {kode}",
  "Layanan: {layanan}",
  "Total: {total}",
  "Status bayar: {status_bayar}",
  "Estimasi selesai: {estimasi}",
  "",
  "Terima kasih!",
].join("\n");

type SettingsRow = typeof outletSettings.$inferSelect;

function mapSettings(row: SettingsRow): OutletSettingsDto {
  return {
    id: row.id,
    outletName: row.outletName,
    address: row.address,
    phone: row.phone,
    receiptTemplate: row.receiptTemplate || DEFAULT_RECEIPT_TEMPLATE,
    defaultDiscount: toNumber(row.defaultDiscount),
    updatedAt: row.updatedAt.toISOString(),
  };
}

// One outlet only: create the single row on first use.
export async function ensureSettings() {
  const [existing] = await db.select().from(outletSettings).limit(1);
  if (existing) return existing;
  const [created] = await db
    .insert(outletSettings)
    .values({
      outletName: "Kelola Laundry",
      address: "Jl. Merpati No. 21, Depok",
      phone: "0812-9000-1234",
      receiptTemplate: DEFAULT_RECEIPT_TEMPLATE,
    })
    .returning();
  return created;
}

export async function getSettings(): Promise<OutletSettingsDto> {
  return mapSettings(await ensureSettings());
}

export async function updateSettings(input: UpdateSettingsInput) {
  const current = await ensureSettings();
  const values: Partial<typeof outletSettings.$inferInsert> = {};
  if (input.outletName !== undefined) values.outletName = input.outletName;
  if (input.address !== undefined) values.address = input.address;
  if (input.phone !== undefined) values.phone = input.phone;
  if (input.receiptTemplate !== undefined)
    values.receiptTemplate = input.receiptTemplate;
  if (input.defaultDiscount !== undefined)
    values.defaultDiscount = String(input.defaultDiscount);
  const [row] = await db
    .update(outletSettings)
    .set(values)
    .where(eq(outletSettings.id, current.id))
    .returning();
  return mapSettings(row);
}
