
import { Response } from "express";
import { AuthenticatedRequest } from "../middleware/authMiddleware";
import {
    assignDriverToOrder,
    getAvailableDrivers,
} from "../services/adminDeliveryService";
import { assignDriverSchema } from "../types/adminDelivery.types";

const getParam = (
  value: string | string[] | undefined
): string => {
  if (typeof value === "string") {
    return value;
  }

  if (Array.isArray(value)) {
    return value[0] ?? "";
  }

  return "";
};

export async function listAvailableDrivers(
  _req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const drivers = await getAvailableDrivers();

    res.status(200).json({
      success: true,
      data: drivers,
    });
  } catch (error) {
    console.error("List available drivers error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve available drivers",
    });
  }
}

export async function assignOrderDriver(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const orderId = getParam(req.params.orderId);
    const adminId = req.user?.userId;

    if (!orderId) {
      res.status(400).json({
        success: false,
        message: "Order ID is required",
      });
      return;
    }

    if (!adminId) {
      res.status(401).json({
        success: false,
        message: "Admin authentication is required",
      });
      return;
    }

    const validation = assignDriverSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid driver assignment details",
        errors: validation.error.flatten(),
      });
      return;
    }

    const assignment = await assignDriverToOrder(
      orderId,
      validation.data,
      adminId
    );

    if (!assignment) {
      res.status(404).json({
        success: false,
        message:
          "Order not found, order is not ready for delivery, or driver does not exist",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Driver assigned successfully",
      data: assignment,
    });
  } catch (error) {
    console.error("Assign driver to order error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to assign driver to order",
    });
  }
}
