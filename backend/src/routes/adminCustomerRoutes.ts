import { Request, Response, Router } from "express";
import sql from "../config/db";
import {
    authenticateToken,
    authorizeRoles,
} from "../middleware/authMiddleware";

const router = Router();

router.use(authenticateToken, authorizeRoles("admin"));

router.get("/", async (_req: Request, res: Response) => {
  try {
    const customers = await sql`
      SELECT
        u.id,
        u.first_name,
        u.last_name,
        u.email,
        u.phone,
        u.role,
        u.created_at,
        COALESCE(order_summary.total_orders, 0)::integer AS total_orders,
        COALESCE(order_summary.total_spent, 0) AS total_spent,
        order_summary.last_order_at
      FROM users u
      LEFT JOIN (
        SELECT
          user_id,
          COUNT(*)::integer AS total_orders,
          SUM(total) AS total_spent,
          MAX(created_at) AS last_order_at
        FROM orders
        GROUP BY user_id
      ) order_summary ON order_summary.user_id = u.id
      WHERE u.role = 'customer'
      ORDER BY u.created_at DESC
    `;

    return res.status(200).json({
      success: true,
      data: customers,
    });
  } catch (error) {
    console.error("Admin customers error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch customers",
    });
  }
});

export default router;