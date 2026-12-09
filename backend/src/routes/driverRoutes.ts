import { Router } from "express";
import {
    getMyAssignment,
    getMyAssignments,
    sendDriverLocation,
    updateMyDeliveryStatus,
} from "../controllers/driverController";
import {
    authenticateToken,
    authorizeRoles,
} from "../middleware/authMiddleware";

const router = Router();

router.use(
  authenticateToken,
  authorizeRoles("driver")
);

router.get(
  "/assignments",
  getMyAssignments
);

router.get(
  "/assignments/:orderId",
  getMyAssignment
);

router.patch(
  "/assignments/:orderId/location",
  sendDriverLocation
);

router.patch(
  "/assignments/:orderId/status",
  updateMyDeliveryStatus
);

export default router;