
import { Router, Response } from "express";
import { z } from "zod";
import sql from "../config/db";
import {
  authenticateToken,
  AuthenticatedRequest,
} from "../middleware/authMiddleware";

const router = Router();

const createOrderSchema = z.object({
  items: z.array(
    z.object({
      foodItemId: z.string().uuid(),
      quantity: z.number().int().min(1).max(50),
      customization: z.string().trim().max(500).optional(),
    })
  ).min(1).max(50),
  paymentMethod: z.enum(["yoco", "cash", "eft"]),
  deliveryAddress: z.string().trim().min(5).max(500),
  customerNote: z.string().trim().max(1000).optional(),
});

router.get(
  "/my-orders",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
      }

      const orders = await sql`
        SELECT
          o.id,
          o.order_number,
          o.status,
          o.payment_status,
          o.payment_method,
          o.subtotal,
          o.delivery_fee,
          o.total,
          o.delivery_address,
          o.customer_note,
          o.created_at,
          o.updated_at,
          COALESCE(
            (
              SELECT jsonb_agg(
                jsonb_build_object(
                  'id', oi.id,
                  'food_item_id', oi.food_item_id,
                  'item_name', oi.item_name,
                  'unit_price', oi.unit_price,
                  'quantity', oi.quantity,
                  'customization', oi.customization,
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
        WHERE o.user_id = ${req.user.userId}
        ORDER BY o.created_at DESC
        LIMIT 50
      `;

      return res.status(200).json({
        success: true,
        message: "Your orders retrieved successfully",
        data: orders,
      });
    } catch (error) {
      console.error("Get customer orders error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to retrieve your orders",
      });
    }
  }
);

router.post(
  "/",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const validation = createOrderSchema.safeParse(req.body);

      if (!validation.success) {
        return res.status(400).json({
          success: false,
          message: "Invalid order details",
          errors: validation.error.issues.map((issue) => issue.message),
        });
      }

      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
      }

      const { items, paymentMethod, deliveryAddress, customerNote } =
        validation.data;

      const requestedItems = JSON.stringify(items);

      const menuItems = await sql`
        SELECT
          food_items.id,
          food_items.name,
          food_items.price,
          food_items.is_available,
          (requested.item->>'quantity')::integer AS quantity,
          requested.item->>'customization' AS customization
        FROM food_items
        JOIN jsonb_array_elements(${requestedItems}::jsonb)
          AS requested(item)
          ON food_items.id =
            (requested.item->>'foodItemId')::uuid
        WHERE food_items.is_available = true
      `;

      if (menuItems.length !== items.length) {
        return res.status(400).json({
          success: false,
          message: "One or more menu items are unavailable or invalid",
        });
      }

      const subtotal = menuItems.reduce(
        (sum, item) =>
          sum + Number(item.price) * Number(item.quantity),
        0
      );

      const deliveryFee = 0;
      const total = subtotal + deliveryFee;

      const orderItems = menuItems.map((item) => ({
        food_item_id: item.id,
        item_name: item.name,
        unit_price: Number(item.price),
        quantity: Number(item.quantity),
        customization: item.customization || null,
        line_total: Number(item.price) * Number(item.quantity),
      }));

      const orderItemsJson = JSON.stringify(orderItems);

      const createdOrders = await sql`
        WITH new_order AS (
          INSERT INTO orders (
            user_id,
            order_number,
            status,
            payment_status,
            payment_method,
            subtotal,
            delivery_fee,
            total,
            delivery_address,
            customer_note
          )
          VALUES (
            ${req.user.userId},
            nextval('public.orders_order_number_seq'),
            'pending',
            'pending',
            ${paymentMethod},
            ${subtotal},
            ${deliveryFee},
            ${total},
            ${deliveryAddress},
            ${customerNote || null}
          )
          RETURNING id, order_number, status, payment_status, total, created_at
        ),
        inserted_items AS (
          INSERT INTO order_items (
            order_id,
            food_item_id,
            item_name,
            unit_price,
            quantity,
            customization,
            line_total
          )
          SELECT
            new_order.id,
            (item->>'food_item_id')::uuid,
            item->>'item_name',
            (item->>'unit_price')::numeric,
            (item->>'quantity')::integer,
            item->>'customization',
            (item->>'line_total')::numeric
          FROM new_order
          CROSS JOIN jsonb_array_elements(${orderItemsJson}::jsonb) AS item
          RETURNING order_id
        ),
        initial_history AS (
          INSERT INTO order_status_history (
            order_id,
            status,
            changed_by,
            note
          )
          SELECT
            new_order.id,
            'pending',
            ${req.user.userId},
            'Order placed'
          FROM new_order
          RETURNING order_id
        )
        SELECT
          new_order.id,
          new_order.order_number,
          new_order.status,
          new_order.payment_status,
          new_order.total,
          new_order.created_at
        FROM new_order
      `;

      return res.status(201).json({
        success: true,
        message: "Order placed successfully",
        data: {
          ...createdOrders[0],
          payment_method: paymentMethod,
          subtotal,
          delivery_fee: deliveryFee,
          items: orderItems,
        },
      });
    } catch (error) {
      console.error("Create order error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to place order",
      });
    }
  }
);

router.get(
  "/my-orders",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
      }

      const orders = await sql`
        SELECT
          orders.id,
          orders.order_number,
          orders.status,
          orders.payment_status,
          orders.payment_method,
          orders.subtotal,
          orders.delivery_fee,
          orders.total,
          orders.delivery_address,
          orders.customer_note,
          orders.created_at,
          orders.updated_at,
          COALESCE(
            json_agg(
              json_build_object(
                'item_name', order_items.item_name,
                'unit_price', order_items.unit_price,
                'quantity', order_items.quantity,
                'customization', order_items.customization,
                'line_total', order_items.line_total
              )
            ) FILTER (WHERE order_items.id IS NOT NULL),
            '[]'::json
          ) AS items
        FROM orders
        LEFT JOIN order_items
          ON order_items.order_id = orders.id
        WHERE orders.user_id = ${req.user.userId}
        GROUP BY orders.id
        ORDER BY orders.created_at DESC
      `;

      return res.status(200).json({
        success: true,
        data: orders,
      });
    } catch (error) {
      console.error("Fetch customer orders error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to retrieve orders",
      });
    }
  }
);
export default router;
