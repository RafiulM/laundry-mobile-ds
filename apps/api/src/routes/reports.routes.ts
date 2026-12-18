import { Router } from "express";
import { reportQuerySchema } from "@starter/shared/validators/reports";
import { requireAuth, requirePermission } from "../middleware/auth";
import { requireTrustedOrigin } from "../middleware/origin";
import { getDashboard, getReport } from "../services/reports.service";

export const reportsRouter = Router();
reportsRouter.use(requireAuth, requireTrustedOrigin);

reportsRouter.get(
  "/dashboard",
  requirePermission({ laundry: ["read-reports"] }),
  async (_req, res) => {
    res.json({ data: await getDashboard() });
  },
);

reportsRouter.get(
  "/reports",
  requirePermission({ laundry: ["read-reports"] }),
  async (req, res) => {
    const query = reportQuerySchema.parse(req.query);
    res.json({ data: await getReport(query) });
  },
);
