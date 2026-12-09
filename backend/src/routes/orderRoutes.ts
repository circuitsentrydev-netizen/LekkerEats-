
import { Router } from "express";
import { authenticateToken } from "../middleware/authMiddleware";
import {
  getMyOrders,
  placeOrder,
} from "../controllers/orderController";

const router = Router();

router.get("/my-orders", authenticateToken, getMyOrders);

router.post("/", authenticateToken, placeOrder);

export default router;
