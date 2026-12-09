import { z } from "zod";

export const vehicleTypeSchema = z.enum([
  "car",
  "motorbike",
]);

export const driverLocationSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  heading: z.number().min(0).max(360).optional().nullable(),
  speed: z.number().min(0).optional().nullable(),
});

export const driverDeliveryStatusSchema = z.object({
  status: z.enum([
    "out_for_delivery",
    "delivered",
  ]),
  note: z.string().trim().max(500).optional(),
});

export type VehicleType = z.infer<
  typeof vehicleTypeSchema
>;

export type DriverLocationInput = z.infer<
  typeof driverLocationSchema
>;

export type DriverDeliveryStatusInput = z.infer<
  typeof driverDeliveryStatusSchema
>;

export interface DriverAssignment {
  id: string;
  order_id: string;
  order_number: number | string;
  order_status: string;
  payment_status: string;
  payment_method: string;
  total: number | string;
  delivery_address: string;
  customer_note: string | null;
  customer_first_name: string;
  customer_last_name: string;
  customer_phone: string | null;
  vehicle_type: VehicleType;
  delivery_status: string;
  latitude: number | null;
  longitude: number | null;
  heading: number | null;
  speed: number | null;
  assigned_at: string;
  location_updated_at: string | null;
  started_at: string | null;
  completed_at: string | null;
  items: Array<{
    id: string;
    item_name: string;
    quantity: number;
    customization: string | null;
  }>;
}