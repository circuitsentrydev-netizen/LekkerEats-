
import sql from "../config/db";
import {
    CreateOrderInput,
    CreateOrderResult,
    OrderItemRecord,
} from "../types/order.types";

export async function getCustomerOrders(userId: string) {
  return sql`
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
    WHERE o.user_id = ${userId}
    ORDER BY o.created_at DESC
    LIMIT 50
  `;
}

export async function createCustomerOrder(
  userId: string,
  input: CreateOrderInput
): Promise<CreateOrderResult | null> {
  const requestedItems = JSON.stringify(input.items);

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
      ON food_items.id = (requested.item->>'foodItemId')::uuid
    WHERE food_items.is_available = true
  `;

  if (menuItems.length !== input.items.length) {
    throw new Error("One or more menu items are unavailable or invalid");
  }

  const subtotal = menuItems.reduce(
    (sum, item) => sum + Number(item.price) * Number(item.quantity),
    0
  );

  const deliveryFee = 0;
  const total = subtotal + deliveryFee;

  const orderItems: OrderItemRecord[] = menuItems.map((item) => ({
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
        ${userId},
        'pending',
        'pending',
        ${input.paymentMethod},
        ${subtotal},
        ${deliveryFee},
        ${total},
        ${input.deliveryAddress},
        ${input.customerNote || null}
      )
      RETURNING
        id,
        order_number,
        status,
        payment_status,
        total,
        created_at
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
        ${userId},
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

  if (!createdOrders.length) {
    return null;
  }

  return {
    ...createdOrders[0],
    payment_method: input.paymentMethod,
    subtotal,
    delivery_fee: deliveryFee,
    items: orderItems,
  } as CreateOrderResult;
}
