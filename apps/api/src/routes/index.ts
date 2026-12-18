import { Router } from "express";
import { noStore } from "../middleware/no-store";
import { customersRouter } from "./customers.routes";
import { healthRouter } from "./health.routes";
import { loginRouter } from "./login.routes";
import { ordersRouter } from "./orders.routes";
import { reportsRouter } from "./reports.routes";
import { servicesRouter } from "./services.routes";
import { settingsRouter } from "./settings.routes";
import { usersRouter } from "./users.routes";

// Mounted at /api. Add a router per resource and register it here.
export const apiRouter = Router();

apiRouter.use(noStore);
apiRouter.use("/health", healthRouter);
apiRouter.use("/login", loginRouter);
apiRouter.use("/settings", settingsRouter);
apiRouter.use("/services", servicesRouter);
apiRouter.use("/customers", customersRouter);
apiRouter.use("/orders", ordersRouter);
apiRouter.use("/users", usersRouter);
apiRouter.use("/", reportsRouter);
