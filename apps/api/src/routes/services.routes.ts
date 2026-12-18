import { Router } from "express";
import {
  createServiceSchema,
  serviceIdSchema,
  updateServiceSchema,
} from "@starter/shared/validators/services";
import { HttpError } from "../lib/http-error";
import { requireAuth, requirePermission } from "../middleware/auth";
import { jsonBody } from "../middleware/body";
import { requireTrustedOrigin } from "../middleware/origin";
import {
  createService,
  listServices,
  updateService,
} from "../services/services.service";

export const servicesRouter = Router();
servicesRouter.use(requireAuth, requireTrustedOrigin);

servicesRouter.get("/", async (_req, res) => {
  res.json({ data: await listServices() });
});

servicesRouter.post(
  "/",
  requirePermission({ laundry: ["manage-services"] }),
  jsonBody,
  async (req, res) => {
    const input = createServiceSchema.parse(req.body);
    const service = await createService(input);
    res
      .status(201)
      .location(`/api/services/${service.id}`)
      .json({ data: service });
  },
);

servicesRouter.patch(
  "/:id",
  requirePermission({ laundry: ["manage-services"] }),
  jsonBody,
  async (req, res) => {
    const id = serviceIdSchema.parse(req.params.id);
    const input = updateServiceSchema.parse(req.body);
    const service = await updateService(id, input);
    if (!service)
      throw new HttpError(404, "NOT_FOUND", "Layanan tidak ditemukan.");
    res.json({ data: service });
  },
);
