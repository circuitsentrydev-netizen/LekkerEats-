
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

  type MenuItemRow = {
    id: string; name: string; price: number | string; is_available: boolean;
    extra_options: unknown; removable_ingredients: unknown; quantity: number | string;
    customization: string | null; selected_extras: unknown; removed_ingredients: unknown;
  };
  type NormalizedMenuItem = MenuItemRow & {
    selectedExtras: { id: string; name: string; price: number | string }[];
    removedIngredients: string[]; unitPrice: number;
  };

  const menuItems = (await sql`
    SELECT
      food_items.id,
      food_items.name,
      food_items.price,
      food_items.is_available,
      food_items.extra_options,
      food_items.removable_ingredients,
      (requested.item->>'quantity')::integer AS quantity,
      requested.item->>'customization' AS customization,
      requested.item->'selectedExtras' AS selected_extras,
      requested.item->'removedIngredients' AS removed_ingredients
    FROM food_items
    JOIN jsonb_array_elements(${requestedItems}::jsonb)
      AS requested(item)
      ON food_items.id = (requested.item->>'foodItemId')::uuid
    WHERE food_items.is_available = true
  `) as unknown as MenuItemRow[];

  if (menuItems.length !== input.items.length) {
    throw new Error("One or more menu items are unavailable or invalid");
  }

  const normalizedItems: NormalizedMenuItem[] = menuItems.map((item): NormalizedMenuItem => {
    const availableExtras = Array.isArray(item.extra_options)
      ? item.extra_options
      : typeof item.extra_options === "string"
        ? JSON.parse(item.extra_options || "[]")
        : [];
    const requestedExtraIds = Array.isArray(item.selected_extras)
      ? item.selected_extras
      : typeof item.selected_extras === "string"
        ? JSON.parse(item.selected_extras || "[]")
        : [];
    const selectedExtras = availableExtras.filter((extra: { id: string }) => requestedExtraIds.includes(extra.id));
    if (selectedExtras.length !== requestedExtraIds.length) {
      throw new Error("One or more selected extras are invalid for this menu item");
    }
    const availableIngredients = Array.isArray(item.removable_ingredients)
      ? item.removable_ingredients
      : typeof item.removable_ingredients === "string"
        ? item.removable_ingredients.split(",").map((value: string) => value.trim()).filter(Boolean)
        : [];
    const requestedRemoved = Array.isArray(item.removed_ingredients)
      ? item.removed_ingredients
      : typeof item.removed_ingredients === "string"
        ? JSON.parse(item.removed_ingredients || "[]")
        : [];
    const removedIngredients = availableIngredients.filter((ingredient: string) => requestedRemoved.includes(ingredient));
    if (removedIngredients.length !== requestedRemoved.length) {
      throw new Error("One or more ingredient removal choices are invalid for this menu item");
    }
    const extrasTotal = selectedExtras.reduce((sum: number, extra: { price: number | string }) => sum + Number(extra.price), 0);
    const unitPrice = Number(item.price) + extrasTotal;
    return {
      id: item.id,
      name: item.name,
      price: item.price,
      is_available: item.is_available,
      extra_options: item.extra_options,
      removable_ingredients: item.removable_ingredients,
      quantity: item.quantity,
      customization: item.customization,
      selected_extras: item.selected_extras,
      removed_ingredients: item.removed_ingredients,
      selectedExtras,
      removedIngredients,
      unitPrice,
    };
  });

  const subtotal = normalizedItems.reduce(
    (sum, item) => sum + item.unitPrice * Number(item.quantity),
    0
  );

  const deliveryFee = 0;
  const total = subtotal + deliveryFee;

  const orderItems: OrderItemRecord[] = normalizedItems.map((item) => ({
    food_item_id: item.id,
    item_name: item.name,
    unit_price: item.unitPrice,
    quantity: Number(item.quantity),
    customization: item.customization || null,
    selected_extras: item.selectedExtras.map((extra: { id: string; name: string; price: number | string }) => ({ id: extra.id, name: extra.name, price: Number(extra.price) })),
    removed_ingredients: item.removedIngredients,
    line_total: item.unitPrice * Number(item.quantity),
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
        line_total,
        selected_extras,
        removed_ingredients
      )
      SELECT
        new_order.id,
        (item->>'food_item_id')::uuid,
        item->>'item_name',
        (item->>'unit_price')::numeric,
        (item->>'quantity')::integer,
        item->>'customization',
        (item->>'line_total')::numeric,
        (item->'selected_extras')::jsonb,
        ARRAY(SELECT jsonb_array_elements_text(item->'removed_ingredients'))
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
