
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {ActivityIndicator,Alert,ScrollView, StyleSheet, Text, TouchableOpacity, View,} from "react-native";
import Colors from "../constants/colors";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";

type Driver = { id: string; first_name: string; last_name: string; email: string };
type OrderItem = { item_name: string; quantity: number; line_total: number | string; customization?: string | null; selected_extras?: { name: string; price: number | string }[]; removed_ingredients?: string[] };
type Order = {
  id: string; order_number: string | number; status: string; payment_status: string;
  payment_method?: string; total: number | string; created_at: string;
  delivery_address?: string; customer_note?: string; first_name: string; last_name: string;
  email: string; phone?: string; items: OrderItem[];
};

const statuses = ["pending", "confirmed", "preparing", "ready", "out_for_delivery", "delivered", "cancelled"];
const vehicles = ["car", "motorbike"];

export default function AdminOrdersScreen() {
  const { token } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [selectedDrivers, setSelectedDrivers] = useState<Record<string, string>>({});
  const [selectedVehicles, setSelectedVehicles] = useState<Record<string, string>>({});

  const loadOrders = useCallback(async () => {
    try {
      const response = await apiRequest<{ data: Order[] }>("/admin/orders", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setOrders(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      Alert.alert("Orders", error instanceof Error ? error.message : "Unable to load orders.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  const loadDrivers = useCallback(async () => {
    try {
      const response = await apiRequest<{ data: Driver[] }>("/admin/deliveries/drivers", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setDrivers(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      Alert.alert("Drivers", error instanceof Error ? error.message : "Unable to load drivers.");
    }
  }, [token]);

  useEffect(() => { loadOrders(); loadDrivers(); }, [loadOrders, loadDrivers]);

  async function updateStatus(order: Order, status: string) {
    if (order.status === status) return;
    setUpdating(order.id);
    try {
      await apiRequest(`/admin/orders/${order.id}/status`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status }),
      });
      await loadOrders();
    } catch (error) {
      Alert.alert("Update failed", error instanceof Error ? error.message : "Unable to update status.");
    } finally {
      setUpdating(null);
    }
  }

  async function assignDriver(order: Order) {
    const driverId = selectedDrivers[order.id];
    const vehicleType = selectedVehicles[order.id] || "car";
    if (!driverId) {
      Alert.alert("Select a driver", "Choose a driver before assigning this delivery.");
      return;
    }
    setUpdating(order.id);
    try {
      await apiRequest(`/admin/deliveries/orders/${order.id}/assign`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ driverId, vehicleType }),
      });
      Alert.alert("Delivery assigned", `Order #${order.order_number} has been assigned.`);
      await loadOrders();
    } catch (error) {
      Alert.alert("Assignment failed", error instanceof Error ? error.message : "Unable to assign driver.");
    } finally {
      setUpdating(null);
    }
  }

  if (loading) return <View style={styles.center}><ActivityIndicator color={Colors.primary} size="large" /></View>;

  const filtered = filter === "all" ? orders : orders.filter((o) => o.status === filter);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity style={styles.back} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={20} color={Colors.primary} /><Text style={styles.backText}>Dashboard</Text>
      </TouchableOpacity>
      <View style={styles.header}>
        <View><Text style={styles.title}>Orders & Deliveries</Text><Text style={styles.subtitle}>Manage orders and assign drivers.</Text></View>
        <TouchableOpacity onPress={() => { loadOrders(); loadDrivers(); }}><Ionicons name="refresh" size={23} color={Colors.primary} /></TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.row}>
          {["all", ...statuses].map((s) => <TouchableOpacity key={s} onPress={() => setFilter(s)} style={[styles.filter, filter === s && styles.active]}>
            <Text style={[styles.filterText, filter === s && styles.activeText]}>{s.replace(/_/g, " ")}</Text>
          </TouchableOpacity>)}
        </View>
      </ScrollView>

      {filtered.map((order) => (
        <View style={styles.card} key={order.id}>
          <View style={styles.rowBetween}>
            <View><Text style={styles.orderTitle}>Order #{order.order_number}</Text><Text style={styles.muted}>{new Date(order.created_at).toLocaleString("en-ZA")}</Text></View>
            <Text style={styles.total}>R{Number(order.total).toFixed(2)}</Text>
          </View>
          <Text style={styles.customer}>{order.first_name} {order.last_name} · {order.email}</Text>
          {order.phone ? <Text style={styles.muted}>{order.phone}</Text> : null}
          {(order.items || []).map((item, i) => <View key={`${order.id}-${i}`}><Text style={styles.item}>{item.quantity} × {item.item_name} · R{Number(item.line_total).toFixed(2)}</Text>{item.selected_extras?.length ? <Text style={styles.muted}>Extras: {item.selected_extras.map((extra) => extra.name).join(", ")}</Text> : null}{item.removed_ingredients?.length ? <Text style={styles.muted}>Removed: {item.removed_ingredients.join(", ")}</Text> : null}{item.customization ? <Text style={styles.muted}>Request: {item.customization}</Text> : null}</View>)}
          {order.delivery_address ? <Text style={styles.address}>Delivery: {order.delivery_address}</Text> : null}
          <Text style={styles.current}>Status: {order.status.replace(/_/g, " ")}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}><View style={styles.row}>
            {statuses.map((s) => <TouchableOpacity key={s} disabled={updating === order.id} onPress={() => updateStatus(order, s)} style={[styles.statusButton, order.status === s && styles.active]}>
              <Text style={[styles.filterText, order.status === s && styles.activeText]}>{s.replace(/_/g, " ")}</Text>
            </TouchableOpacity>)}
          </View></ScrollView>

          {["ready", "out_for_delivery"].includes(order.status) && (
            <View style={styles.assignment}>
              <Text style={styles.assignmentTitle}>Assign delivery driver</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}><View style={styles.row}>
                {drivers.map((driver) => <TouchableOpacity key={driver.id} onPress={() => setSelectedDrivers((old) => ({ ...old, [order.id]: driver.id }))} style={[styles.filter, selectedDrivers[order.id] === driver.id && styles.active]}>
                  <Text style={[styles.filterText, selectedDrivers[order.id] === driver.id && styles.activeText]}>{driver.first_name} {driver.last_name}</Text>
                </TouchableOpacity>)}
              </View></ScrollView>
              <View style={styles.row}>
                {vehicles.map((vehicle) => <TouchableOpacity key={vehicle} onPress={() => setSelectedVehicles((old) => ({ ...old, [order.id]: vehicle }))} style={[styles.filter, (selectedVehicles[order.id] || "car") === vehicle && styles.active]}>
                  <Text style={[styles.filterText, (selectedVehicles[order.id] || "car") === vehicle && styles.activeText]}>{vehicle}</Text>
                </TouchableOpacity>)}
              </View>
              <TouchableOpacity disabled={updating === order.id} onPress={() => assignDriver(order)} style={styles.assignButton}>
                {updating === order.id ? <ActivityIndicator color={Colors.white} /> : <Text style={styles.assignText}>Assign driver</Text>}
              </TouchableOpacity>
            </View>
          )}
        </View>
      ))}
      {!filtered.length && <Text style={styles.muted}>No orders found for this filter.</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, paddingTop: 52, paddingBottom: 35 },
  center: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: Colors.background },
  back: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 20 },
  backText: { color: Colors.primary, fontWeight: "800" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 18 },
  title: { color: Colors.text, fontSize: 24, fontWeight: "900" },
  subtitle: { color: Colors.textSecondary, fontSize: 12, marginTop: 4 },
  row: { flexDirection: "row", gap: 8, marginVertical: 5 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  filter: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10 },
  active: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterText: { color: Colors.text, fontSize: 11, fontWeight: "800", textTransform: "capitalize" },
  activeText: { color: Colors.white },
  card: { backgroundColor: Colors.surface, padding: 15, borderRadius: 17, borderWidth: 1, borderColor: Colors.border, marginTop: 14 },
  orderTitle: { color: Colors.text, fontWeight: "900", fontSize: 16 },
  muted: { color: Colors.textSecondary, fontSize: 11, marginTop: 4 },
  total: { color: Colors.primary, fontWeight: "900", fontSize: 17 },
  customer: { color: Colors.text, fontWeight: "700", marginTop: 12, fontSize: 12 },
  item: { color: Colors.textSecondary, fontSize: 12, marginTop: 6 },
  address: { color: Colors.text, fontSize: 12, marginTop: 10 },
  current: { color: Colors.text, fontSize: 12, fontWeight: "800", marginVertical: 12 },
  statusButton: { backgroundColor: "#F0F0F0", borderRadius: 9, padding: 9 },
  assignment: { borderTopWidth: 1, borderColor: Colors.border, marginTop: 14, paddingTop: 13, gap: 8 },
  assignmentTitle: { color: Colors.text, fontWeight: "900", fontSize: 13 },
  assignButton: { backgroundColor: Colors.primary, borderRadius: 11, padding: 13, alignItems: "center", marginTop: 6 },
  assignText: { color: Colors.white, fontWeight: "900", fontSize: 12 },
});
