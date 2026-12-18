import { z } from "zod";

export const resolveLoginSchema = z
  .object({
    identifier: z.string().trim().min(3).max(254),
    password: z.string().min(1).max(128),
  })
  .strict();

export type ResolveLoginInput = z.infer<typeof resolveLoginSchema>;
