import { Router } from "express";
import {
  createUserSchema,
  updateUserSchema,
  userIdSchema,
} from "@starter/shared/validators/users";
import { getAuth, requireAuth, requirePermission } from "../middleware/auth";
import { jsonBody } from "../middleware/body";
import { requireTrustedOrigin } from "../middleware/origin";
import {
  createStaff,
  listUsers,
  updateUser,
} from "../services/users.service";

export const usersRouter = Router();
usersRouter.use(
  requireAuth,
  requireTrustedOrigin,
  requirePermission({ laundry: ["manage-users"] }),
);

usersRouter.get("/", async (_req, res) => {
  res.json({ data: await listUsers() });
});

usersRouter.post("/", jsonBody, async (req, res) => {
  const input = createUserSchema.parse(req.body);
  const created = await createStaff(input);
  res.status(201).location(`/api/users/${created.id}`).json({ data: created });
});

usersRouter.patch("/:id", jsonBody, async (req, res) => {
  const id = userIdSchema.parse(req.params.id);
  const input = updateUserSchema.parse(req.body);
  const updated = await updateUser(getAuth(req).user.id, id, input);
  res.json({ data: updated });
});
