import { Router } from "express";
import {
  createOrderSchema,
  createPaymentSchema,
  listOrdersSchema,
  orderIdSchema,
  updateOrderStatusSchema,
} from "@starter/shared/validators/orders";
import { HttpError } from "../lib/http-error";
import { getAuth, requireAuth } from "../middleware/auth";
import { jsonBody } from "../middleware/body";
import { requireTrustedOrigin } from "../middleware/origin";
import {
  createOrder,
  getOrderById,
  getOrderReceipt,
  listOrders,
  recordPayment,
  updateOrderStatus,
} from "../services/orders.service";

export const ordersRouter = Router();
ordersRouter.use(requireAuth, requireTrustedOrigin);

ordersRouter.get("/", async (req, res) => {
  const query = listOrdersSchema.parse(req.query);
  res.json(await listOrders(query));
});

ordersRouter.post("/", jsonBody, async (req, res) => {
  const input = createOrderSchema.parse(req.body);
  const order = await createOrder(getAuth(req).user.id, input);
  res.status(201).location(`/api/orders/${order.id}`).json({ data: order });
});

ordersRouter.get("/:id/receipt", async (req, res) => {
  const id = orderIdSchema.parse(req.params.id);
  res.json({ data: await getOrderReceipt(id) });
});

ordersRouter.get("/:id", async (req, res) => {
  const id = orderIdSchema.parse(req.params.id);
  const order = await getOrderById(id);
  if (!order) throw new HttpError(404, "NOT_FOUND", "Order tidak ditemukan.");
  res.json({ data: order });
});

ordersRouter.patch("/:id/status", jsonBody, async (req, res) => {
  const id = orderIdSchema.parse(req.params.id);
  const input = updateOrderStatusSchema.parse(req.body);
  const order = await updateOrderStatus(getAuth(req).user.id, id, input.status);
  res.json({ data: order });
});

ordersRouter.post("/:id/payments", jsonBody, async (req, res) => {
  const id = orderIdSchema.parse(req.params.id);
  const input = createPaymentSchema.parse(req.body);
  const order = await recordPayment(getAuth(req).user.id, id, input);
  res.status(201).json({ data: order });
});
