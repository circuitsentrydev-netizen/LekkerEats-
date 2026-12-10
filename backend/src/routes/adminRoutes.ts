
import { Request, Response, Router } from "express";
import { z } from "zod";
import sql from "../config/db";
import { sendOrderPushNotification } from "../services/pushNotificationService";
import {
    AuthenticatedRequest,
    authenticateToken,
    authorizeRoles,
} from "../middleware/authMiddleware";

const router = Router();

router.use(authenticateToken, authorizeRoles("admin"));

const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).optional(),
  imageUrl: z.string().trim().url().optional().or(z.literal("")),
});

const foodItemSchema = z.object({
  categoryId: z.string().uuid().optional().nullable(),
  name: z.string().trim().min(2).max(150),
  description: z.string().trim().max(1000).default(""),
  price: z.number().positive(),
  imageUrl: z.string().trim().refine((value) => value === "" || z.url().safeParse(value).success || /^data:image[/](?:jpeg|png|webp);base64,/i.test(value), "Image must be a valid URL or uploaded image").optional().or(z.literal("")),
  isAvailable: z.boolean().default(true),
  isPopular: z.boolean().default(false),
  extraOptions: z.array(z.object({ id: z.string().trim().min(1).max(80), name: z.string().trim().min(1).max(100), price: z.number().min(0).max(10000) })).max(30).default([]),
  removableIngredients: z.array(z.string().trim().min(1).max(100)).max(50).default([]),
});

const orderStatusSchema = z.object({
  status: z.enum([
    "pending",
    "confirmed",
    "preparing",
    "ready",
    "out_for_delivery",
    "delivered",
    "cancelled",
  ]),
  note: z.string().trim().max(500).optional(),
});

router.get(
  "/dashboard",
  async (_req: Request, res: Response) => {
    try {
      const [orders, revenue, customers, menuItems] =
        await Promise.all([
          sql`
            SELECT
              COUNT(*)::integer AS total_orders,
              COUNT(*) FILTER (
                WHERE status = 'pending'
              )::integer AS pending_orders,
              COUNT(*) FILTER (
                WHERE status = 'preparing'
              )::integer AS preparing_orders,
              COUNT(*) FILTER (
                WHERE status = 'delivered'
              )::integer AS completed_orders
            FROM orders
          `,
          sql`
            SELECT COALESCE(SUM(total), 0) AS total_revenue
            FROM orders
            WHERE payment_status = 'paid'
          `,
          sql`
            SELECT COUNT(*)::integer AS total_customers
            FROM users
            WHERE role = 'customer'
          `,
          sql`
            SELECT COUNT(*)::integer AS total_menu_items
            FROM food_items
          `,
        ]);

      return res.status(200).json({
        success: true,
        data: {
          ...orders[0],
          total_revenue: revenue[0].total_revenue,
          total_customers: customers[0].total_customers,
          total_menu_items: menuItems[0].total_menu_items,
        },
      });
    } catch (error) {
      console.error("Admin dashboard error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load dashboard statistics",
      });
    }
  }
);

router.get(
  "/analytics",
  async (_req: Request, res: Response) => {
    try {
      const [monthly, statuses, popularItems, delivery] = await Promise.all([
        sql`
          SELECT
            TO_CHAR(months.month_start, 'Mon') AS month,
            COALESCE(COUNT(orders.id), 0)::integer AS orders,
            COALESCE(SUM(orders.total) FILTER (WHERE orders.payment_status = 'paid'), 0) AS revenue
          FROM generate_series(
            DATE_TRUNC('month', NOW()) - INTERVAL '5 months',
            DATE_TRUNC('month', NOW()),
            INTERVAL '1 month'
          ) AS months(month_start)
          LEFT JOIN orders
            ON DATE_TRUNC('month', orders.created_at) = months.month_start
          GROUP BY months.month_start
          ORDER BY months.month_start
        `,
        sql`
          SELECT status, COUNT(*)::integer AS count
          FROM orders
          GROUP BY status
          ORDER BY count DESC
        `,
        sql`
          SELECT item_name, SUM(quantity)::integer AS quantity
          FROM order_items
          GROUP BY item_name
          ORDER BY quantity DESC
          LIMIT 5
        `,
        sql`
          SELECT delivery_status AS status, COUNT(*)::integer AS count
          FROM order_deliveries
          GROUP BY delivery_status
          ORDER BY count DESC
        `,
      ]);

      return res.status(200).json({
        success: true,
        data: {
          monthly: monthly.map((row) => ({
            month: String(row.month),
            orders: Number(row.orders || 0),
            revenue: Number(row.revenue || 0),
          })),
          statuses: statuses.map((row) => ({
            status: String(row.status),
            count: Number(row.count || 0),
          })),
          popularItems: popularItems.map((row) => ({
            item: String(row.item_name),
            quantity: Number(row.quantity || 0),
          })),
          delivery: delivery.map((row) => ({
            status: String(row.status),
            count: Number(row.count || 0),
          })),
        },
      });
    } catch (error) {
      console.error("Admin analytics error:", error);
      return res.status(500).json({
        success: false,
        message: "Unable to load analytics",
      });
    }
  }
);

router.get(
  "/categories",
  async (_req: Request, res: Response) => {
    try {
      const categories = await sql`
        SELECT id, name, description, image_url, is_active, created_at
        FROM food_categories
        ORDER BY created_at DESC
      `;

      return res.status(200).json({
        success: true,
        data: categories,
      });
    } catch (error) {
      console.error("Admin categories error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch categories",
      });
    }
  }
);

router.post(
  "/categories",
  async (req: Request, res: Response) => {
    const validation = categorySchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid category details",
        errors: validation.error.issues.map((issue) => issue.message),
      });
    }

    try {
      const { name, description, imageUrl } = validation.data;

      const category = await sql`
        INSERT INTO food_categories (
          name,
          description,
          image_url,
          is_active
        )
        VALUES (
          ${name},
          ${description || null},
          ${imageUrl || null},
          true
        )
        RETURNING *
      `;

      return res.status(201).json({
        success: true,
        message: "Category created successfully",
        data: category[0],
      });
    } catch (error) {
      console.error("Create category error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to create category",
      });
    }
  }
);

router.patch(
  "/categories/:id",
  async (req: Request, res: Response) => {
    const validation = categorySchema.partial().extend({
      isActive: z.boolean().optional(),
    }).safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid category details",
      });
    }

    try {
      const { name, description, imageUrl, isActive } =
        validation.data;

      const updated = await sql`
        UPDATE food_categories
        SET
          name = COALESCE(${name ?? null}, name),
          description = COALESCE(${description ?? null}, description),
          image_url = COALESCE(${imageUrl ?? null}, image_url),
          is_active = COALESCE(${isActive ?? null}, is_active)
        WHERE id = ${req.params.id}
        RETURNING *
      `;

      if (updated.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Category not found",
        });
      }

      return res.status(200).json({
        success: true,
        data: updated[0],
      });
    } catch (error) {
      console.error("Update category error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update category",
      });
    }
  }
);

router.get(
  "/food-items",
  async (_req: Request, res: Response) => {
    try {
      const items = await sql`
        SELECT
          food_items.*,
          food_categories.name AS category_name
        FROM food_items
        LEFT JOIN food_categories
          ON food_categories.id = food_items.category_id
        ORDER BY food_items.created_at DESC
      `;

      return res.status(200).json({
        success: true,
        data: items,
      });
    } catch (error) {
      console.error("Admin food items error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch menu items",
      });
    }
  }
);

router.post(
  "/food-items/upload-image",
  async (req: Request, res: Response) => {
    const payloadSchema = z.object({
      base64: z.string().min(1).max(5_500_000),
      mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
    });
    const validation = payloadSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Choose a JPEG, PNG, or WebP image smaller than 4 MB.",
      });
    }

    const { base64, mimeType } = validation.data;
    const cleanedBase64 = base64.replace(/^data:image[/](?:jpeg|png|webp);base64,/i, "");
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(cleanedBase64) || cleanedBase64.length % 4 !== 0) {
      return res.status(400).json({ success: false, message: "The selected image data is invalid." });
    }

    const estimatedBytes = Math.floor((cleanedBase64.length * 3) / 4);
    if (estimatedBytes > 4 * 1024 * 1024) {
      return res.status(413).json({ success: false, message: "Image must be smaller than 4 MB." });
    }

    return res.status(200).json({
      success: true,
      data: { imageUrl: `data:${mimeType};base64,${cleanedBase64}` },
    });
  }
);

router.post(
  "/food-items",
  async (req: Request, res: Response) => {
    const validation = foodItemSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid menu item details",
        errors: validation.error.issues.map((issue) => issue.message),
      });
    }

    try {
      const item = validation.data;

      const created = await sql`
        INSERT INTO food_items (
          category_id,
          name,
          description,
          price,
          image_url,
          is_available,
          is_popular,
          extra_options,
          removable_ingredients
        )
        VALUES (
          ${item.categoryId || null},
          ${item.name},
          ${item.description},
          ${item.price},
          ${item.imageUrl || null},
          ${item.isAvailable},
          ${item.isPopular},
          ${JSON.stringify(item.extraOptions)}::jsonb,
          ${item.removableIngredients}
        )
        RETURNING *
      `;

      return res.status(201).json({
        success: true,
        message: "Menu item created successfully",
        data: created[0],
      });
    } catch (error) {
      console.error("Create food item error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to create menu item",
      });
    }
  }
);

router.patch(
  "/food-items/:id",
  async (req: Request, res: Response) => {
    const validation = foodItemSchema.partial().safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid menu item details",
      });
    }

    try {
      const item = validation.data;

      const updated = await sql`
        UPDATE food_items
        SET
          category_id = COALESCE(${item.categoryId ?? null}, category_id),
          name = COALESCE(${item.name ?? null}, name),
          description = COALESCE(${item.description ?? null}, description),
          price = COALESCE(${item.price ?? null}, price),
          image_url = COALESCE(${item.imageUrl ?? null}, image_url),
          is_available = COALESCE(${item.isAvailable ?? null}, is_available),
          is_popular = COALESCE(${item.isPopular ?? null}, is_popular),
          extra_options = COALESCE(${item.extraOptions === undefined ? null : JSON.stringify(item.extraOptions)}::jsonb, extra_options),
          removable_ingredients = COALESCE(${item.removableIngredients ?? null}, removable_ingredients),
          updated_at = NOW()
        WHERE id = ${req.params.id}
        RETURNING *
      `;

      if (updated.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Menu item not found",
        });
      }

      return res.status(200).json({
        success: true,
        data: updated[0],
      });
    } catch (error) {
      console.error("Update food item error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update menu item",
      });
    }
  }
);

router.delete(
  "/food-items/:id",
  async (req: Request, res: Response) => {
    try {
      const archived = await sql`
        UPDATE food_items
        SET is_available = false, updated_at = NOW()
        WHERE id = ${req.params.id}
        RETURNING id, name, is_available
      `;
      if (!archived.length) return res.status(404).json({ success: false, message: "Menu item not found" });
      return res.status(200).json({ success: true, message: "Menu item removed from the active menu", data: archived[0] });
    } catch (error) {
      console.error("Archive food item error:", error);
      return res.status(500).json({ success: false, message: "Unable to remove menu item" });
    }
  }
);

router.get(
  "/orders",
  async (_req: Request, res: Response) => {
    try {
      const orders = await sql`
        SELECT
          o.*,
          u.first_name,
          u.last_name,
          u.email,
          u.phone,
          COALESCE(
            (
              SELECT jsonb_agg(
                jsonb_build_object(
                  'id', oi.id,
                  'item_name', oi.item_name,
                  'unit_price', oi.unit_price,
                  'quantity', oi.quantity,
                  'customization', oi.customization,
                  'selected_extras', oi.selected_extras,
                  'removed_ingredients', oi.removed_ingredients,
                  'line_total', oi.line_total
                )
                ORDER BY oi.created_at
              )
              FROM order_items oi
              WHERE oi.order_id = o.id
            ),
            '[]'::jsonb
          ) AS items
        FROM orders o
        JOIN users u ON u.id = o.user_id
        ORDER BY o.created_at DESC
        LIMIT 100
      `;

      return res.status(200).json({
        success: true,
        data: orders,
      });
    } catch (error) {
      console.error("Admin orders error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch orders",
      });
    }
  }
);

router.patch(
  "/orders/:id/status",
  async (
    req: AuthenticatedRequest,
    res: Response
  ) => {
    const validation = orderStatusSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status",
      });
    }

    try {
      const { status, note } = validation.data;

      const updated = await sql`
        WITH changed_order AS (
          UPDATE orders
          SET status = ${status}, updated_at = NOW()
          WHERE id = ${req.params.id}
          RETURNING id, order_number, status, payment_status, total
        ),
        history_entry AS (
          INSERT INTO order_status_history (
            order_id,
            status,
            changed_by,
            note
          )
          SELECT
            id,
            ${status},
            ${req.user?.userId || null},
            ${note || null}
          FROM changed_order
          RETURNING order_id
        )
        SELECT * FROM changed_order
      `;

      if (updated.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Order not found",
        });
      }

      const pushBody = note || `Your LekkerEats order is now ${status.replace(/_/g, " ")}.`;
      await sendOrderPushNotification(
        updated[0].id,
        "LekkerEats order update",
        pushBody
      );

      return res.status(200).json({
        success: true,
        message: "Order status updated successfully",
        data: updated[0],
      });
    } catch (error) {
      console.error("Update order status error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update order status",
      });
    }
  }
);

export default router;
