
import { Router } from "express";
import { authenticateToken } from "../middleware/authMiddleware";
import {
  getMyOrders,
  placeOrder,
} from "../controllers/orderController";
import { getMyOrderTracking } from "../controllers/customerTrackingController";

const router = Router();

router.get(
  "/my-orders",
  authenticateToken,
  getMyOrders
);

router.get(
  "/:orderId/tracking",
  authenticateToken,
  getMyOrderTracking
);

router.post(
  "/",
  authenticateToken,
  placeOrder
);

export default router;
