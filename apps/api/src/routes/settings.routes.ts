import { Router } from "express";
import { updateSettingsSchema } from "@starter/shared/validators/settings";
import { requireAuth, requirePermission } from "../middleware/auth";
import { jsonBody } from "../middleware/body";
import { requireTrustedOrigin } from "../middleware/origin";
import { getSettings, updateSettings } from "../services/settings.service";

export const settingsRouter = Router();
settingsRouter.use(requireAuth, requireTrustedOrigin);

settingsRouter.get("/", async (_req, res) => {
  res.json({ data: await getSettings() });
});

settingsRouter.patch(
  "/",
  requirePermission({ laundry: ["manage-settings"] }),
  jsonBody,
  async (req, res) => {
    const input = updateSettingsSchema.parse(req.body);
    res.json({ data: await updateSettings(input) });
  },
);
