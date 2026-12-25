import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { listUsers } from "./controllers/authController.js";
import * as dashboardController from "./controllers/dashboardController.js";
import { requireAdmin, requireAuth } from "./middleware/auth.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import { authRoutes } from "./routes/authRoutes.js";
import { incidentRoutes } from "./routes/incidentRoutes.js";
import { serviceRoutes } from "./routes/serviceRoutes.js";

// Express 5 forwards errors from async handlers to errorHandler automatically.
export const app = express();

// Behind a hosting proxy, this lets the rate limiter see the real client address.
app.set("trust proxy", env.trustProxyHops);

app.use(helmet());
app.use(cors({ origin: env.clientOrigin }));
app.use(express.json({ limit: "50kb" }));

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.get("/api/users", requireAuth, requireAdmin, listUsers);
app.use("/api/services", requireAuth, serviceRoutes);
app.use("/api/incidents", requireAuth, incidentRoutes);
app.get("/api/dashboard", requireAuth, dashboardController.get);

app.use(notFound);
app.use(errorHandler);
