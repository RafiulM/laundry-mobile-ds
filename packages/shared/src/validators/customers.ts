import { z } from "zod";

export const customerPhoneSchema = z
  .string()
  .trim()
  .min(8, "Nomor WhatsApp minimal 8 digit.")
  .max(20, "Nomor WhatsApp terlalu panjang.")
  .regex(/^[0-9+\-\s()]+$/, "Nomor WhatsApp hanya boleh berisi angka.");

export const customerNameSchema = z
  .string()
  .trim()
  .min(2, "Nama pelanggan minimal 2 karakter.")
  .max(100);

export const createCustomerSchema = z
  .object({
    name: customerNameSchema,
    phone: customerPhoneSchema,
    address: z.string().trim().max(300).default(""),
    notes: z.string().trim().max(1000).default(""),
  })
  .strict();

export const updateCustomerSchema = z
  .object({
    name: customerNameSchema.optional(),
    phone: customerPhoneSchema.optional(),
    address: z.string().trim().max(300).optional(),
    notes: z.string().trim().max(1000).optional(),
  })
  .strict()
  .refine((value) => Object.values(value).some((item) => item !== undefined), {
    message: "Isi minimal satu field pelanggan.",
  });

export const customerIdSchema = z.string().uuid();

export const listCustomersSchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).max(1_000_000).default(0),
  })
  .strict();

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
export type ListCustomersInput = z.infer<typeof listCustomersSchema>;
