import { z } from "zod";

export const serviceUnitSchema = z.enum(["kg", "pcs", "paket"]);

const name = z.string().trim().min(2).max(80);
const pricePerUnit = z.coerce.number().finite().min(0).max(100_000_000);
const estimatedDays = z.coerce.number().int().min(0).max(60);

export const createServiceSchema = z
  .object({
    name,
    unit: serviceUnitSchema,
    pricePerUnit,
    estimatedDays,
    isExpress: z.boolean().default(false),
    isActive: z.boolean().default(true),
  })
  .strict();

export const updateServiceSchema = z
  .object({
    name: name.optional(),
    unit: serviceUnitSchema.optional(),
    pricePerUnit: pricePerUnit.optional(),
    estimatedDays: estimatedDays.optional(),
    isExpress: z.boolean().optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((value) => Object.values(value).some((item) => item !== undefined), {
    message: "Isi minimal satu field layanan.",
  });

export const serviceIdSchema = z.string().uuid();

export type CreateServiceInput = z.infer<typeof createServiceSchema>;
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;
