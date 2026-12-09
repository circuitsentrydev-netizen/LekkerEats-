
import { Response } from "express";
import { AuthenticatedRequest } from "../middleware/authMiddleware";
import { getCustomerOrderTracking } from "../services/customerTrackingService";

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

export async function getMyOrderTracking(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const customerId = req.user?.userId;
    const orderId = getParam(req.params.orderId);

    if (!customerId) {
      res.status(401).json({
        success: false,
        message: "Customer authentication is required",
      });
      return;
    }

    if (!orderId) {
      res.status(400).json({
        success: false,
        message: "Order ID is required",
      });
      return;
    }

    const tracking = await getCustomerOrderTracking(
      customerId,
      orderId
    );

    if (!tracking) {
      res.status(404).json({
        success: false,
        message: "Order not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Order tracking retrieved successfully",
      data: tracking,
    });
  } catch (error) {
    console.error("Customer order tracking error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve order tracking",
    });
  }
}
