
import { z } from "zod";
import { vehicleTypeSchema } from "./driver.types";

export const assignDriverSchema = z.object({
  driverId: z.string().uuid(),
  vehicleType: vehicleTypeSchema,
});

export type AssignDriverInput = z.infer<typeof assignDriverSchema>;

export interface AvailableDriver {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
}
