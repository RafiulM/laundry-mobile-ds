import { Router } from "express";
import {
  createCustomerSchema,
  customerIdSchema,
  listCustomersSchema,
  updateCustomerSchema,
} from "@starter/shared/validators/customers";
import { HttpError } from "../lib/http-error";
import { requireAuth } from "../middleware/auth";
import { jsonBody } from "../middleware/body";
import { requireTrustedOrigin } from "../middleware/origin";
import {
  createCustomer,
  getCustomer,
  listCustomers,
  updateCustomer,
} from "../services/customers.service";

export const customersRouter = Router();
customersRouter.use(requireAuth, requireTrustedOrigin);

customersRouter.get("/", async (req, res) => {
  const query = listCustomersSchema.parse(req.query);
  res.json(await listCustomers(query));
});

customersRouter.post("/", jsonBody, async (req, res) => {
  const input = createCustomerSchema.parse(req.body);
  const customer = await createCustomer(input);
  res
    .status(201)
    .location(`/api/customers/${customer.id}`)
    .json({ data: customer });
});

customersRouter.get("/:id", async (req, res) => {
  const id = customerIdSchema.parse(req.params.id);
  const customer = await getCustomer(id);
  if (!customer)
    throw new HttpError(404, "NOT_FOUND", "Pelanggan tidak ditemukan.");
  res.json({ data: customer });
});

customersRouter.patch("/:id", jsonBody, async (req, res) => {
  const id = customerIdSchema.parse(req.params.id);
  const input = updateCustomerSchema.parse(req.body);
  const customer = await updateCustomer(id, input);
  if (!customer)
    throw new HttpError(404, "NOT_FOUND", "Pelanggan tidak ditemukan.");
  res.json({ data: customer });
});
