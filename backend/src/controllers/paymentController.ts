import { Response } from "express";
import { AuthenticatedRequest } from "../middleware/authMiddleware";
import {
    initializeOrderPayment,
    verifyOrderPayment,
} from "../services/paymentService";
import {
    initializePaymentSchema,
    verifyPaymentSchema,
} from "../types/payment.types";

export async function initializePayment(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const validation = initializePaymentSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid payment initialization details",
        errors: validation.error.issues.map((issue) => issue.message),
      });
      return;
    }

    const payment = await initializeOrderPayment(
      req.user.userId,
      validation.data
    );

    res.status(200).json({
      success: true,
      message: "Paystack checkout initialized successfully",
      data: payment,
    });
  } catch (error) {
    console.error("Initialize payment error:", error);

    const message =
      error instanceof Error ? error.message : "Unable to initialize payment";

    const clientErrors = [
      "Order not found",
      "This order is not configured for online payment",
      "This order has already been paid",
      "Cancelled orders cannot be paid",
      "Order total is invalid",
    ];

    res.status(clientErrors.includes(message) ? 400 : 500).json({
      success: false,
      message:
        clientErrors.includes(message)
          ? message
          : "Unable to initialize Paystack payment",
      ...(process.env.NODE_ENV !== "production" && {
        error: message,
      }),
    });
  }
}

export async function verifyPayment(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const validation = verifyPaymentSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid payment reference",
        errors: validation.error.issues.map((issue) => issue.message),
      });
      return;
    }

    const payment = await verifyOrderPayment(
      req.user.userId,
      validation.data
    );

    res.status(200).json({
      success: true,
      message: "Payment verified successfully",
      data: payment,
    });
  } catch (error) {
    console.error("Verify payment error:", error);

    const message =
      error instanceof Error ? error.message : "Unable to verify payment";

    const clientErrors = [
      "Payment reference not found",
      "Paystack reference does not match",
      "Payment was not successful",
      "Verified payment amount does not match order amount",
      "Verified payment currency is invalid",
      "Verified payment order does not match",
    ];

    res.status(clientErrors.includes(message) ? 400 : 500).json({
      success: false,
      message:
        clientErrors.includes(message)
          ? message
          : "Unable to verify Paystack payment",
      ...(process.env.NODE_ENV !== "production" && {
        error: message,
      }),
    });
  }
}