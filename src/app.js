import express from "express";
import cors from "cors";
import helmet from "helmet";

import userRoutes from "./modules/users/user.routes.js";
import equipmentTypeRoutes from "./modules/equipment-types/equipmentType.routes.js";
import serviceRoutes from "./modules/services/service.routes.js";
import authRoutes from "./modules/auth/auth.routes.js";
import uploadRoutes from "./modules/uploads/upload.routes.js";
import notificationRoutes from "./modules/notifications/notification.routes.js";
import clientRoutes from "./modules/clients/client.routes.js";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { errorMiddleware } from "./middlewares/error.middleware.js";

const app = express();

app.use(helmet());

app.use(express.json());

app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  })
);

// Conectar MongoDB antes de utilizar las rutas
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    console.error("Error de conexión con MongoDB:", error);

    res.status(500).json({
      message: "Error de conexión con la base de datos",
    });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/equipment-types", equipmentTypeRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/clients", clientRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/notifications", notificationRoutes);

app.get("/", (req, res) => {
  res.status(200).json({
    message: "API funcionando",
  });
});

app.use(errorMiddleware);

export default app;