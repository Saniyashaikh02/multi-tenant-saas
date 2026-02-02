import "express-async-errors";
import express from "express";
import cors from "cors";
import { config } from "./config.js";
import { errorHandler } from "./middleware/errorHandler.js";
import authRoutes from "./routes/auth.js";
import tenantRoutes from "./routes/tenants.js";
import tenantUserRoutes from "./routes/tenant-users.js";
import projectRoutes from "./routes/projects.js";
import activityRoutes from "./routes/activity.js";

const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.use("/auth", authRoutes);
app.use("/tenants", tenantRoutes);
app.use("/tenants", tenantUserRoutes);
app.use("/projects", projectRoutes);
app.use("/activity", activityRoutes);

app.use(errorHandler);

app.listen(config.port, () => {
  console.log(`Server listening on http://localhost:${config.port}`);
});
