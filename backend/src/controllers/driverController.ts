
import { Response } from "express";
import { AuthenticatedRequest } from "../middleware/authMiddleware";
import {
  getDriverAssignments,
  getDriverAssignment,
  updateDriverLocation,
  updateDriverDeliveryStatus,
} from "../services/driverService";
import {
  driverLocationSchema,
  driverDeliveryStatusSchema,
} from "../types/driver.types";

const getParam = (value: string | string[] | undefined): string => {
  if (typeof value === "string") {
    return value;
  }

  if (Array.isArray(value)) {
    return value[0] ?? "";
  }

  return "";
};

export const getMyAssignments = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const driverId = req.user?.userId;

    if (!driverId) {
      res.status(401).json({
        success: false,
        message: "Driver authentication is required",
      });
      return;
    }

    const assignments = await getDriverAssignments(driverId);

    res.status(200).json({
      success: true,
      data: assignments,
    });
  } catch (error) {
    console.error("Get driver assignments error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve driver assignments",
    });
  }
};

export const getMyAssignment = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const driverId = req.user?.userId;
    const orderId = getParam(req.params.orderId);

    if (!driverId) {
      res.status(401).json({
        success: false,
        message: "Driver authentication is required",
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

    const assignment = await getDriverAssignment(driverId, orderId);

    if (!assignment) {
      res.status(404).json({
        success: false,
        message: "Delivery assignment not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: assignment,
    });
  } catch (error) {
    console.error("Get driver assignment error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve delivery assignment",
    });
  }
};

export const sendDriverLocation = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const driverId = req.user?.userId;
    const orderId = getParam(req.params.orderId);

    if (!driverId) {
      res.status(401).json({
        success: false,
        message: "Driver authentication is required",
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

    const validation = driverLocationSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid location data",
        errors: validation.error.flatten(),
      });
      return;
    }

    const location = await updateDriverLocation(
      driverId,
      orderId,
      validation.data
    );

    res.status(200).json({
      success: true,
      message: "Driver location updated",
      data: location,
    });
  } catch (error) {
    console.error("Update driver location error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update driver location",
    });
  }
};

export const updateMyDeliveryStatus = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const driverId = req.user?.userId;
    const orderId = getParam(req.params.orderId);

    if (!driverId) {
      res.status(401).json({
        success: false,
        message: "Driver authentication is required",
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

    const validation = driverDeliveryStatusSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid delivery status",
        errors: validation.error.flatten(),
      });
      return;
    }

    const result = await updateDriverDeliveryStatus(
      driverId,
      orderId,
      validation.data
    );

    res.status(200).json({
      success: true,
      message: "Delivery status updated successfully",
      data: result,
    });
  } catch (error) {
    console.error("Update delivery status error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update delivery status",
    });
  }
};
