
import { z } from "zod";

export const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        foodItemId: z.string().uuid(),
        quantity: z.number().int().min(1).max(50),
        customization: z.string().trim().max(500).optional(),
      })
    )
    .min(1)
    .max(50),
  paymentMethod: z.enum(["cash", "eft"]),
  deliveryAddress: z.string().trim().min(5).max(500),
  customerNote: z.string().trim().max(1000).optional(),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export type OrderItemInput = CreateOrderInput["items"][number];

export type OrderPaymentMethod = CreateOrderInput["paymentMethod"];

export interface OrderItemRecord {
  food_item_id: string;
  item_name: string;
  unit_price: number;
  quantity: number;
  customization: string | null;
  line_total: number;
}

export interface CreateOrderResult {
  id: string;
  order_number: number;
  status: string;
  payment_status: string;
  total: number | string;
  created_at: string;
  payment_method: OrderPaymentMethod;
  subtotal: number;
  delivery_fee: number;
  items: OrderItemRecord[];
}
