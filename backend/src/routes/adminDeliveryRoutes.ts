
import { Router } from "express";
import {
    assignOrderDriver,
    listAvailableDrivers,
} from "../controllers/adminDeliveryController";
import {
    authenticateToken,
    authorizeRoles,
} from "../middleware/authMiddleware";

const router = Router();

router.use(
  authenticateToken,
  authorizeRoles("admin")
);

router.get(
  "/drivers",
  listAvailableDrivers
);

router.patch(
  "/orders/:orderId/assign",
  assignOrderDriver
);

export default router;
