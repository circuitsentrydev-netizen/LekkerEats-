
import sql from "../config/db";
import { sendOrderPushNotification } from "./pushNotificationService";
import { AssignDriverInput } from "../types/adminDelivery.types";

export async function getAvailableDrivers() {
  return sql`
    SELECT
      id,
      first_name,
      last_name,
      email,
      phone
    FROM users
    WHERE role = 'driver'
    ORDER BY first_name ASC, last_name ASC
  `;
}

export async function assignDriverToOrder(
  orderId: string,
  input: AssignDriverInput,
  adminId: string
) {
  const assigned = await sql`
    WITH eligible_order AS (
      SELECT id
      FROM orders
      WHERE id = ${orderId}
        AND status IN ('ready', 'out_for_delivery')
    ),

    valid_driver AS (
      SELECT id
      FROM users
      WHERE id = ${input.driverId}
        AND role = 'driver'
    ),

    saved_assignment AS (
      INSERT INTO order_deliveries (
        order_id,
        driver_id,
        vehicle_type,
        delivery_status,
        assigned_at,
        updated_at
      )
      SELECT
        eligible_order.id,
        valid_driver.id,
        ${input.vehicleType},
        'assigned',
        NOW(),
        NOW()
      FROM eligible_order
      CROSS JOIN valid_driver

      ON CONFLICT (order_id)
      DO UPDATE SET
        driver_id = EXCLUDED.driver_id,
        vehicle_type = EXCLUDED.vehicle_type,
        delivery_status = 'assigned',
        latitude = NULL,
        longitude = NULL,
        heading = NULL,
        speed = NULL,
        location_updated_at = NULL,
        started_at = NULL,
        completed_at = NULL,
        assigned_at = NOW(),
        updated_at = NOW()

      RETURNING
        id,
        order_id,
        driver_id,
        vehicle_type,
        delivery_status,
        assigned_at
    ),

    history_entry AS (
      INSERT INTO order_status_history (
        order_id,
        status,
        changed_by,
        note
      )
      SELECT
        order_id,
        'ready',
        ${adminId},
        'Delivery assigned to driver'
      FROM saved_assignment
      RETURNING order_id
    )

    SELECT
      saved_assignment.*,
      users.first_name AS driver_first_name,
      users.last_name AS driver_last_name,
      users.email AS driver_email,
      orders.order_number,
      orders.status AS order_status
    FROM saved_assignment
    JOIN users
      ON users.id = saved_assignment.driver_id
    JOIN orders
      ON orders.id = saved_assignment.order_id
  `;

  const assignment = assigned[0] ?? null;
  if (assignment) {
    await sendOrderPushNotification(
      orderId,
      "LekkerEats delivery assigned",
      "A driver has been assigned to your order."
    );
  }
  return assignment;
}
