import { z } from "zod";

export const reportPeriodSchema = z.enum(["day", "week", "month"]);

export const reportQuerySchema = z
  .object({
    period: reportPeriodSchema.default("week"),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD.")
      .optional(),
  })
  .strict();

export type ReportQueryInput = z.infer<typeof reportQuerySchema>;
