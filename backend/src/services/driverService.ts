import sql from "../config/db";
import { sendOrderPushNotification } from "./pushNotificationService";
import {
    DriverDeliveryStatusInput,
    DriverLocationInput,
} from "../types/driver.types";

export async function getDriverAssignments(
  driverId: string
) {
  return sql`
    SELECT
      od.id,
      od.order_id,
      o.order_number,
      o.status AS order_status,
      o.payment_status,
      o.payment_method,
      o.total,
      o.delivery_address,
      o.customer_note,

      u.first_name AS customer_first_name,
      u.last_name AS customer_last_name,
      u.phone AS customer_phone,

      od.vehicle_type,
      od.delivery_status,
      od.latitude,
      od.longitude,
      od.heading,
      od.speed,
      od.assigned_at,
      od.location_updated_at,
      od.started_at,
      od.completed_at,

      COALESCE(
        (
          SELECT jsonb_agg(
            jsonb_build_object(
              'id', oi.id,
              'item_name', oi.item_name,
              'quantity', oi.quantity,
              'customization', oi.customization
            )
            ORDER BY oi.created_at
          )
          FROM order_items oi
          WHERE oi.order_id = o.id
        ),
        '[]'::jsonb
      ) AS items

    FROM order_deliveries od
    JOIN orders o
      ON o.id = od.order_id
    JOIN users u
      ON u.id = o.user_id

    WHERE od.driver_id = ${driverId}

    ORDER BY
      CASE
        WHEN od.delivery_status = 'out_for_delivery' THEN 0
        WHEN od.delivery_status = 'assigned' THEN 1
        ELSE 2
      END,
      od.assigned_at DESC
  `;
}

export async function getDriverAssignment(
  driverId: string,
  orderId: string
) {
  const assignments = await sql`
    SELECT
      od.id,
      od.order_id,
      od.driver_id,
      od.vehicle_type,
      od.delivery_status,
      od.latitude,
      od.longitude,
      od.heading,
      od.speed,
      od.location_updated_at,
      od.started_at,
      od.completed_at,
      o.order_number,
      o.status AS order_status,
      o.delivery_address,
      o.payment_status,
      o.payment_method,
      o.total,
      u.first_name AS customer_first_name,
      u.last_name AS customer_last_name,
      u.phone AS customer_phone

    FROM order_deliveries od
    JOIN orders o
      ON o.id = od.order_id
    JOIN users u
      ON u.id = o.user_id

    WHERE od.driver_id = ${driverId}
      AND od.order_id = ${orderId}

    LIMIT 1
  `;

  return assignments[0] ?? null;
}

export async function updateDriverLocation(
  driverId: string,
  orderId: string,
  location: DriverLocationInput
) {
  const updated = await sql`
    UPDATE order_deliveries
    SET
      latitude = ${location.latitude},
      longitude = ${location.longitude},
      heading = ${location.heading ?? null},
      speed = ${location.speed ?? null},
      location_updated_at = NOW(),
      updated_at = NOW()

    WHERE driver_id = ${driverId}
      AND order_id = ${orderId}
      AND delivery_status = 'out_for_delivery'

    RETURNING
      id,
      order_id,
      driver_id,
      latitude,
      longitude,
      heading,
      speed,
      location_updated_at,
      delivery_status
  `;

  return updated[0] ?? null;
}

export async function updateDriverDeliveryStatus(
  driverId: string,
  orderId: string,
  input: DriverDeliveryStatusInput
) {
  if (input.status === "out_for_delivery") {
    const updated = await sql`
      WITH changed_delivery AS (
        UPDATE order_deliveries
        SET
          delivery_status = 'out_for_delivery',
          started_at = COALESCE(started_at, NOW()),
          updated_at = NOW()

        WHERE driver_id = ${driverId}
          AND order_id = ${orderId}
          AND delivery_status = 'assigned'

        RETURNING order_id
      ),

      changed_order AS (
        UPDATE orders
        SET
          status = 'out_for_delivery',
          updated_at = NOW()

        WHERE id IN (
          SELECT order_id FROM changed_delivery
        )

        RETURNING id, order_number, status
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
          status,
          ${driverId},
          ${input.note || "Driver started delivery"}
        FROM changed_order

        RETURNING order_id
      )

      SELECT * FROM changed_order
    `;

    const result = updated[0] ?? null;
    if (result) {
      await sendOrderPushNotification(
        orderId,
        "LekkerEats order on the way",
        input.note || "Your driver has started delivering your order."
      );
    }
    return result;
  }

  const updated = await sql`
    WITH changed_delivery AS (
      UPDATE order_deliveries
      SET
        delivery_status = 'delivered',
        completed_at = NOW(),
        updated_at = NOW()

      WHERE driver_id = ${driverId}
        AND order_id = ${orderId}
        AND delivery_status = 'out_for_delivery'

      RETURNING order_id
    ),

    changed_order AS (
      UPDATE orders
      SET
        status = 'delivered',
        updated_at = NOW()

      WHERE id IN (
        SELECT order_id FROM changed_delivery
      )

      RETURNING id, order_number, status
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
        status,
        ${driverId},
        ${input.note || "Driver completed delivery"}
      FROM changed_order

      RETURNING order_id
    )

    SELECT * FROM changed_order
  `;

  const result = updated[0] ?? null;
  if (result) {
    await sendOrderPushNotification(
      orderId,
      "LekkerEats order delivered",
      input.note || "Your order has been delivered."
    );
  }
  return result;
}