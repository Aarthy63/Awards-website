import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.js";
import awardRoutes from "./routes/awards.js";
import nominationRoutes, { adminNominationsRouter } from "./routes/nominations.js";
import adminRoutes from "./routes/admin.js";
import { authenticate, requireAdmin } from "./middleware/auth.js";
import { errorHandler, notFound } from "./middleware/errors.js";

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL?.split(",") ?? true }));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (req, res) => res.json({ success: true, data: { status: "ok" } }));
app.use("/api/auth", authRoutes);
app.use("/api/awards", (req, res, next) => {
  if (req.headers.authorization) return authenticate(req, res, next);
  next();
}, awardRoutes);
app.use("/api/admin/awards", authenticate, requireAdmin, awardRoutes);
app.use("/api/nominations", nominationRoutes);
app.use("/api/admin/nominations", adminNominationsRouter);
app.use("/api/admin", adminRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;
