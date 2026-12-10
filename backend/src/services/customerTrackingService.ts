
import sql from "../config/db";

export async function getCustomerOrderTracking(
  customerId: string,
  orderId: string
) {
  const tracking = await sql`
    SELECT
      o.id AS order_id,
      o.order_number,
      o.status AS order_status,
      o.payment_status,
      o.payment_method,
      o.total,
      o.delivery_address,
      o.created_at,
      o.updated_at,

      COALESCE(
        (
          SELECT jsonb_agg(
            jsonb_build_object(
              'status', history.status,
              'note', history.note,
              'created_at', history.created_at
            )
            ORDER BY history.created_at ASC
          )
          FROM order_status_history history
          WHERE history.order_id = o.id
        ),
        '[]'::jsonb
      ) AS status_history,

      od.id AS delivery_id,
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

      driver.id AS driver_id,
      driver.first_name AS driver_first_name,
      driver.last_name AS driver_last_name,
      CONCAT_WS(' ', driver.first_name, driver.last_name) AS driver_name,
      driver.phone AS driver_phone

    FROM orders o

    LEFT JOIN order_deliveries od
      ON od.order_id = o.id

    LEFT JOIN users driver
      ON driver.id = od.driver_id
      AND driver.role = 'driver'

    WHERE o.id = ${orderId}
      AND o.user_id = ${customerId}

    LIMIT 1
  `;

  return tracking[0] ?? null;
}
