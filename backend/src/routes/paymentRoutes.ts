import { Router } from "express";
import {
    initializePayment,
    verifyPayment,
} from "../controllers/paymentController";
import { authenticateToken } from "../middleware/authMiddleware";

const router = Router();

router.post("/initialize", authenticateToken, initializePayment);
router.post("/verify", authenticateToken, verifyPayment);

export default router;