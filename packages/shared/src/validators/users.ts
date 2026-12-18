import { z } from "zod";

const name = z.string().trim().min(2).max(80);
const phone = z
  .string()
  .trim()
  .max(20)
  .regex(/^[0-9+\-\s()]*$/, "Nomor HP hanya boleh berisi angka.");

export const createUserSchema = z
  .object({
    name,
    email: z.string().trim().email("Email tidak valid.").max(254),
    phone: phone.default(""),
    password: z
      .string()
      .min(8, "Kata sandi minimal 8 karakter.")
      .max(128, "Kata sandi terlalu panjang."),
    role: z.literal("staff").default("staff"),
  })
  .strict();

export const updateUserSchema = z
  .object({
    name: name.optional(),
    phone: phone.optional(),
    role: z.enum(["owner", "staff"]).optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((value) => Object.values(value).some((item) => item !== undefined), {
    message: "Isi minimal satu field pengguna.",
  });

export const userIdSchema = z.string().uuid();

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
