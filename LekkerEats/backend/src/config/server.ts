
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { testDatabaseConnection } from "../config/db";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3002;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (_req, res) => {
  res.json({
    message: "LekkerEats API is running",
    status: "success",
  });
});

app.get("/api/health", (_req, res) => {
  res.json({
    status: "healthy",
    application: "LekkerEats",
  });
});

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
