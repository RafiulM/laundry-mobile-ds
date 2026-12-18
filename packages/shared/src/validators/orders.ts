import { z } from "zod";

export const orderStatusSchema = z.enum([
  "received",
  "washing",
  "ironing",
  "ready",
  "picked_up",
  "cancelled",
]);

export const paymentStatusSchema = z.enum(["unpaid", "partial", "paid"]);
export const paymentMethodSchema = z.enum(["cash", "transfer"]);

const notes = z.string().trim().max(500);
const uuid = z.string().uuid();

export const orderItemInputSchema = z
  .object({
    serviceId: uuid,
    quantity: z.coerce.number().finite().positive().max(10_000),
    notes: notes.default(""),
  })
  .strict();

export const createOrderSchema = z
  .object({
    customerId: uuid,
    items: z.array(orderItemInputSchema).min(1).max(30),
    discount: z.coerce.number().finite().min(0).max(100_000_000).default(0),
    notes: z.string().trim().max(1000).default(""),
  })
  .strict();

export const orderIdSchema = uuid;

export const listOrdersSchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    status: orderStatusSchema.optional(),
    customerId: uuid.optional(),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD.")
      .optional(),
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).max(1_000_000).default(0),
  })
  .strict();

export const updateOrderStatusSchema = z
  .object({ status: orderStatusSchema })
  .strict();

export const createPaymentSchema = z
  .object({
    amount: z.coerce.number().finite().positive().max(100_000_000),
    method: paymentMethodSchema,
    notes: z.string().trim().max(300).default(""),
  })
  .strict();

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type ListOrdersInput = z.infer<typeof listOrdersSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
