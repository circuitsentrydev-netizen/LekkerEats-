
import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { testDatabaseConnection } from "./config/db";
import adminCustomerRoutes from "./routes/adminCustomerRoutes";
import adminRoutes from "./routes/adminRoutes";
import adminDeliveryRoutes from "./routes/adminDeliveryRoutes";
import authRoutes from "./routes/authRoutes";
import driverRoutes from "./routes/driverRoutes";
import menuRoutes from "./routes/menuRoutes";
import orderRoutes from "./routes/orderRoutes";
import paymentRoutes from "./routes/paymentRoutes";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3002;

app.use(cors());
app.use(express.json({ limit: "8mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/", (_req, res) => {
  res.json({
    success: true,
    message: "LekkerEats API is running",
  });
});

app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    status: "healthy",
    application: "LekkerEats",
  });
});

app.use("/api/menu", menuRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/admin/customers", adminCustomerRoutes);
app.use("/api/admin/deliveries", adminDeliveryRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/driver", driverRoutes);

async function startServer(): Promise<void> {
  try {
    await testDatabaseConnection();

    app.listen(PORT, () => {
      console.log(`LekkerEats API running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start LekkerEats API:", error);
    process.exit(1);
  }
}

startServer();
