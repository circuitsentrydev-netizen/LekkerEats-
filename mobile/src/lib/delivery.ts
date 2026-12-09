
import { apiRequest } from "./api";

export type DeliveryDriver = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
};

export type DeliveryAssignment = {
  order_id: string;
  order_number: string | number;
  order_status: string;
  delivery_status: string;
  vehicle_type: "car" | "motorbike";
  delivery_address?: string;
  customer_name?: string;
  customer_phone?: string;
  latitude?: number | null;
  longitude?: number | null;
  heading?: number | null;
  location_updated_at?: string | null;
};

export type DeliveryTracking = {
  order_id?: string;
  order_number?: string | number;
  order_status?: string;
  delivery_status?: string;
  delivery_address?: string;
  driver_name?: string;
  vehicle_type?: string;
  latitude?: number | null;
  longitude?: number | null;
  heading?: number | null;
  location_updated_at?: string | null;
  assigned_at?: string | null;
};

export async function getAvailableDrivers(token: string) {
  const response = await apiRequest<{ success?: boolean; data: DeliveryDriver[] }>(
    "/admin/deliveries/drivers",
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return Array.isArray(response.data) ? response.data : [];
}

export async function getDriverAssignments(token: string) {
  const response = await apiRequest<{ success?: boolean; data: DeliveryAssignment[] }>(
    "/driver/assignments",
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return Array.isArray(response.data) ? response.data : [];
}

export async function getCustomerTracking(token: string, orderId: string) {
  const response = await apiRequest<{ success?: boolean; data?: DeliveryTracking }>(
    `/orders/${orderId}/tracking`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return response.data ?? null;
}

export async function assignDelivery(
  token: string,
  orderId: string,
  driverId: string,
  vehicleType: "car" | "motorbike"
) {
  return apiRequest(`/admin/deliveries/orders/${orderId}/assign`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ driverId, vehicleType }),
  });
}

export async function updateDriverLocation(
  token: string,
  orderId: string,
  coordinates: {
    latitude: number;
    longitude: number;
    heading?: number | null;
    speed?: number | null;
  }
) {
  return apiRequest(`/driver/${orderId}/location`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(coordinates),
  });
}
