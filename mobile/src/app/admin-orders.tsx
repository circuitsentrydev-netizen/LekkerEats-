import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Colors from "../constants/colors";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";

type OrderItem = {
  item_name: string;
  quantity: number;
  line_total: number | string;
};

type Order = {
  id: string;
  order_number: string | number;
  status: string;
  payment_status: string;
  payment_method?: string;
  total: number | string;
  created_at: string;
  delivery_address?: string;
  customer_note?: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  items: OrderItem[];
};

const statuses = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

const filters = ["all", ...statuses];

export default function AdminOrdersScreen() {
  const { token } = useAuth();

  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);

    try {
      const response = await apiRequest<{ data: Order[] }>("/admin/orders", {
        headers: { Authorization: `Bearer ${token}` },
      });

      setOrders(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      setOrders([]);
      alert(
        error instanceof Error ? error.message : "Unable to load orders."
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const filteredOrders = useMemo(() => {
    if (filter === "all") return orders;

    return orders.filter((order) => order.status === filter);
  }, [orders, filter]);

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
      alert(
        error instanceof Error ? error.message : "Unable to update order."
      );
    } finally {
      setUpdating(null);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={Colors.primary} size="large" />
        <Text style={styles.loadingText}>Loading orders...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <TouchableOpacity style={styles.back} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={20} color={Colors.primary} />
        <Text style={styles.backText}>Dashboard</Text>
      </TouchableOpacity>

      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Orders</Text>
          <Text style={styles.subtitle}>Manage customer orders.</Text>
        </View>

        <TouchableOpacity style={styles.refresh} onPress={loadOrders}>
          <Ionicons name="refresh-outline" size={21} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      <Text style={styles.filterHeading}>Filter orders</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.filterList}>
          {filters.map((status) => (
            <TouchableOpacity
              key={status}
              style={[
                styles.filterButton,
                filter === status && styles.selectedFilter,
              ]}
              onPress={() => setFilter(status)}
            >
              <Text
                style={[
                  styles.filterText,
                  filter === status && styles.selectedFilterText,
                ]}
              >
                {status.replace(/_/g, " ")}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <Text style={styles.resultCount}>
        Showing {filteredOrders.length} of {orders.length} orders
      </Text>

      {filteredOrders.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="receipt-outline" size={44} color={Colors.primary} />
          <Text style={styles.emptyTitle}>No orders found</Text>
          <Text style={styles.emptyText}>
            There are no orders matching this status.
          </Text>
        </View>
      ) : (
        filteredOrders.map((order) => (
          <View style={styles.orderCard} key={order.id}>
            <View style={styles.orderHeader}>
              <View>
                <Text style={styles.orderNumber}>
                  Order #{order.order_number}
                </Text>

                <Text style={styles.orderDate}>
                  {new Date(order.created_at).toLocaleString("en-ZA")}
                </Text>
              </View>

              <Text style={styles.total}>
                R{Number(order.total).toFixed(2)}
              </Text>
            </View>

            <View style={styles.customer}>
              <Ionicons
                name="person-circle-outline"
                size={22}
                color={Colors.primary}
              />

              <View style={styles.customerInfo}>
                <Text style={styles.customerName}>
                  {order.first_name} {order.last_name}
                </Text>

                <Text style={styles.customerDetail}>{order.email}</Text>

                {order.phone ? (
                  <Text style={styles.customerDetail}>{order.phone}</Text>
                ) : null}
              </View>
            </View>

            <View style={styles.items}>
              {(order.items || []).map((item, index) => (
                <Text
                  style={styles.itemText}
                  key={`${order.id}-${index}`}
                >
                  {item.quantity} × {item.item_name} · R
                  {Number(item.line_total).toFixed(2)}
                </Text>
              ))}
            </View>

            {order.delivery_address ? (
              <Text style={styles.address}>
                Delivery: {order.delivery_address}
              </Text>
            ) : null}

            {order.customer_note ? (
              <Text style={styles.note}>Note: {order.customer_note}</Text>
            ) : null}

            <View style={styles.paymentRow}>
              <Text style={styles.paymentText}>
                Payment: {(order.payment_status || "pending").replace(/_/g, " ")}
              </Text>

              <Text style={styles.paymentText}>
                {order.payment_method || "Not specified"}
              </Text>
            </View>

            <Text style={styles.statusHeading}>
              Current status: {order.status.replace(/_/g, " ")}
            </Text>

            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.statusList}>
                {statuses.map((status) => (
                  <TouchableOpacity
                    key={status}
                    style={[
                      styles.statusButton,
                      order.status === status && styles.selectedStatus,
                    ]}
                    disabled={updating === order.id}
                    onPress={() => updateStatus(order, status)}
                  >
                    <Text
                      style={[
                        styles.statusButtonText,
                        order.status === status && styles.selectedStatusText,
                      ]}
                    >
                      {status.replace(/_/g, " ")}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            {updating === order.id && (
              <ActivityIndicator color={Colors.primary} style={styles.updating} />
            )}
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, paddingTop: 55, paddingBottom: 35 },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.background,
    gap: 12,
  },
  loadingText: { color: Colors.textSecondary, fontSize: 13 },
  back: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 22,
  },
  backText: { color: Colors.primary, fontWeight: "800" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  title: { fontSize: 27, fontWeight: "900", color: Colors.text },
  subtitle: { fontSize: 13, color: Colors.textSecondary, marginTop: 5 },
  refresh: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterHeading: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: "900",
    marginBottom: 10,
  },
  filterList: { flexDirection: "row", gap: 8 },
  filterButton: {
    backgroundColor: Colors.surface,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  selectedFilter: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterText: {
    color: Colors.text,
    fontSize: 11,
    fontWeight: "800",
    textTransform: "capitalize",
  },
  selectedFilterText: { color: Colors.white },
  resultCount: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 13,
    marginBottom: 15,
  },
  emptyCard: {
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 25,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyTitle: { color: Colors.text, fontSize: 16, fontWeight: "900", marginTop: 12 },
  emptyText: { color: Colors.textSecondary, fontSize: 12, marginTop: 6, textAlign: "center" },
  orderCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 15,
  },
  orderHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  orderNumber: { fontSize: 16, fontWeight: "900", color: Colors.text },
  orderDate: { fontSize: 11, color: Colors.textSecondary, marginTop: 5 },
  total: { fontSize: 17, fontWeight: "900", color: Colors.primary },
  customer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginTop: 15,
  },
  customerInfo: { flex: 1 },
  customerName: { color: Colors.text, fontSize: 13, fontWeight: "800" },
  customerDetail: { color: Colors.textSecondary, fontSize: 11, marginTop: 3 },
  items: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 12,
    marginTop: 13,
  },
  itemText: { color: Colors.textSecondary, fontSize: 12, marginBottom: 5 },
  address: { color: Colors.text, fontSize: 12, marginTop: 10 },
  note: { color: Colors.textSecondary, fontSize: 12, marginTop: 7 },
  paymentRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
  },
  paymentText: {
    color: Colors.textSecondary,
    fontSize: 11,
    textTransform: "capitalize",
  },
  statusHeading: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: "800",
    marginTop: 15,
    marginBottom: 9,
  },
  statusList: { flexDirection: "row", gap: 8 },
  statusButton: { backgroundColor: "#F1F1F1", borderRadius: 10, padding: 10 },
  selectedStatus: { backgroundColor: Colors.primary },
  statusButtonText: {
    color: Colors.text,
    fontSize: 11,
    fontWeight: "800",
    textTransform: "capitalize",
  },
  selectedStatusText: { color: Colors.white },
  updating: { marginTop: 10 },
});