
import { Response } from "express";
import { AuthenticatedRequest } from "../middleware/authMiddleware";
import {
    createCustomerOrder,
    getCustomerOrders,
} from "../services/orderService";
import { createOrderSchema } from "../types/order.types";

export async function getMyOrders(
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

    const orders = await getCustomerOrders(req.user.userId);

    res.status(200).json({
      success: true,
      message: "Your orders retrieved successfully",
      data: orders,
    });
  } catch (error) {
    console.error("Get customer orders error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve your orders",
    });
  }
}

export async function placeOrder(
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

    const validation = createOrderSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid order details",
        errors: validation.error.issues.map((issue) => issue.message),
      });
      return;
    }

    const order = await createCustomerOrder(
      req.user.userId,
      validation.data
    );

    if (!order) {
      res.status(500).json({
        success: false,
        message: "Order was not created",
      });
      return;
    }

    res.status(201).json({
      success: true,
      message: "Order placed successfully",
      data: order,
    });
  } catch (error) {
    console.error("Create order error:", error);

    const databaseError = error as {
      code?: string;
      message?: string;
    };

    const invalidOrderSelection =
      databaseError.message === "One or more menu items are unavailable or invalid" ||
      databaseError.message === "One or more selected extras are invalid for this menu item" ||
      databaseError.message === "One or more ingredient removal choices are invalid for this menu item";

    res.status(invalidOrderSelection ? 400 : 500).json({
      success: false,
      message: invalidOrderSelection
        ? databaseError.message
        : "Unable to place order",
      ...(process.env.NODE_ENV !== "production" && {
        error: databaseError.message,
        code: databaseError.code,
      }),
    });
  }
}
