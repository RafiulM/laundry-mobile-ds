import { z } from "zod";

const phone = z
  .string()
  .trim()
  .min(8, "Nomor WhatsApp minimal 8 digit.")
  .max(20)
  .regex(/^[0-9+\-\s()]+$/, "Nomor WhatsApp hanya boleh berisi angka.");

export const updateSettingsSchema = z
  .object({
    outletName: z.string().trim().min(2).max(80).optional(),
    address: z.string().trim().min(4).max(300).optional(),
    phone: phone.optional(),
    receiptTemplate: z.string().trim().min(1).max(2000).optional(),
    defaultDiscount: z.coerce
      .number()
      .finite()
      .min(0)
      .max(100_000_000)
      .optional(),
  })
  .strict()
  .refine((value) => Object.values(value).some((item) => item !== undefined), {
    message: "Isi minimal satu pengaturan outlet.",
  });

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
