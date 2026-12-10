import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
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
  unit_price: number | string;
  line_total: number | string;
  customization?: string | null;
  selected_extras?: { name: string; price: number | string }[];
  removed_ingredients?: string[];
};

type Order = {
  id: string;
  order_number: string | number;
  status: string;
  payment_status: string;
  payment_method: string;
  subtotal: number | string;
  delivery_fee: number | string;
  total: number | string;
  delivery_address: string;
  created_at: string;
  items: OrderItem[];
};

type OrdersResponse = {
  success?: boolean;
  data?: Order[];
};

const statusColors: Record<string, string> = {
  pending: "#FF9F1C",
  confirmed: "#2878D0",
  preparing: "#9B59B6",
  ready: "#2E8B57",
  out_for_delivery: "#2878D0",
  delivered: "#2E8B57",
  cancelled: "#E72D35",
};

export default function OrdersScreen() {
  const { user, token, loading: authLoading } = useAuth();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  const loadOrders = useCallback(async () => {
    if (!token) {
      setOrders([]);
      setLoadingOrders(false);
      return;
    }

    setLoadingOrders(true);

    try {
      const response = await apiRequest<OrdersResponse>(
        "/orders/my-orders",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setOrders(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      Alert.alert(
        "Unable to load orders",
        error instanceof Error ? error.message : "Please try again."
      );
    } finally {
      setLoadingOrders(false);
    }
  }, [token]);

  useEffect(() => {
    if (authLoading) return;

    if (!token || !user) {
      setLoadingOrders(false);
      router.replace("/login");
      return;
    }

    loadOrders();
  }, [authLoading, token, user, loadOrders]);

  const openTracking = (orderId: string) => {
    router.push(
      `/order-tracking/${encodeURIComponent(orderId)}` as any
    );
  };

  if (authLoading || loadingOrders) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading your orders...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>

        <View style={styles.headerText}>
          <Text style={styles.title}>My Orders</Text>
          <Text style={styles.subtitle}>Track your order progress</Text>
        </View>

        <TouchableOpacity
          style={styles.refreshButton}
          onPress={loadOrders}
        >
          <Ionicons name="refresh" size={20} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      {orders.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons
            name="receipt-outline"
            size={52}
            color={Colors.primary}
          />

          <Text style={styles.emptyTitle}>No orders yet</Text>

          <Text style={styles.emptyText}>
            Orders you place will be shown here.
          </Text>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.replace("/home")}
          >
            <Text style={styles.primaryButtonText}>Browse menu</Text>
          </TouchableOpacity>
        </View>
      ) : (
        orders.map((order) => {
          const status = (order.status || "pending").toLowerCase();
          const color = statusColors[status] || Colors.primary;

          const canTrack =
            status === "ready" ||
            status === "out_for_delivery" ||
            status === "delivered";

          return (
            <View key={order.id} style={styles.orderCard}>
              <View style={styles.orderHeader}>
                <View>
                  <Text style={styles.orderNumber}>
                    Order #{order.order_number}
                  </Text>

                  <Text style={styles.orderDate}>
                    {new Date(order.created_at).toLocaleString("en-ZA", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </Text>
                </View>

                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: `${color}18` },
                  ]}
                >
                  <View
                    style={[
                      styles.statusDot,
                      { backgroundColor: color },
                    ]}
                  />

                  <Text style={[styles.statusText, { color }]}>
                    {status.replace(/_/g, " ")}
                  </Text>
                </View>
              </View>

              {(order.items || []).map((item, index) => (
                <View
                  style={styles.itemRow}
                  key={`${order.id}-${index}`}
                >
                  <Text style={styles.itemText}>
                    {item.quantity} × {item.item_name}
                  </Text>

                  <Text style={styles.itemPrice}>
                    R{Number(item.line_total).toFixed(2)}
                  </Text>
                  {item.selected_extras?.length ? <Text style={styles.itemText}>Extras: {item.selected_extras.map((extra) => extra.name).join(", ")}</Text> : null}
                  {item.removed_ingredients?.length ? <Text style={styles.itemText}>Removed: {item.removed_ingredients.join(", ")}</Text> : null}
                  {item.customization ? <Text style={styles.itemText}>Request: {item.customization}</Text> : null}
                </View>
              ))}

              <View style={styles.deliveryBlock}>
                <Ionicons
                  name="location-outline"
                  size={15}
                  color={Colors.textSecondary}
                />

                <Text style={styles.deliveryAddress}>
                  {order.delivery_address}
                </Text>
              </View>

              <View style={styles.orderFooter}>
                <View>
                  <Text style={styles.paymentText}>
                    {(order.payment_method || "cash").toUpperCase()} ·{" "}
                    {(order.payment_status || "pending").replace(/_/g, " ")}
                  </Text>

                  <Text style={styles.totalLabel}>Order total</Text>
                </View>

                <Text style={styles.totalValue}>
                  R{Number(order.total).toFixed(2)}
                </Text>
              </View>

              {canTrack && (
                <TouchableOpacity
                  style={styles.trackButton}
                  activeOpacity={0.8}
                  onPress={() => openTracking(order.id)}
                >
                  <Ionicons
                    name="map-outline"
                    size={19}
                    color={Colors.white}
                  />

                  <Text style={styles.trackButtonText}>
                    Track delivery
                  </Text>

                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={Colors.white}
                  />
                </TouchableOpacity>
              )}
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 54,
    paddingBottom: 35,
  },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.background,
    gap: 12,
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 25,
    gap: 12,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  headerText: {
    flex: 1,
  },
  title: {
    color: Colors.text,
    fontSize: 25,
    fontWeight: "900",
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: 3,
  },
  refreshButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyCard: {
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 28,
  },
  emptyTitle: {
    color: Colors.text,
    fontSize: 19,
    fontWeight: "900",
    marginTop: 14,
  },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: 7,
    marginBottom: 18,
  },
  primaryButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 13,
  },
  primaryButtonText: {
    color: Colors.white,
    fontSize: 13,
    fontWeight: "800",
  },
  orderCard: {
    backgroundColor: Colors.surface,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginBottom: 14,
  },
  orderHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  orderNumber: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: "900",
  },
  orderDate: {
    color: Colors.textSecondary,
    fontSize: 11,
    marginTop: 5,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "800",
    textTransform: "capitalize",
  },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 8,
  },
  itemText: {
    color: Colors.text,
    fontSize: 12,
    flex: 1,
  },
  itemPrice: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: "700",
  },
  deliveryBlock: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 12,
    marginTop: 5,
  },
  deliveryAddress: {
    color: Colors.textSecondary,
    fontSize: 11,
    flex: 1,
    lineHeight: 16,
  },
  orderFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 12,
    marginTop: 12,
  },
  paymentText: {
    color: Colors.textSecondary,
    fontSize: 10,
    fontWeight: "700",
    marginBottom: 5,
  },
  totalLabel: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: "800",
  },
  totalValue: {
    color: Colors.primary,
    fontSize: 18,
    fontWeight: "900",
  },
  trackButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 15,
    marginTop: 14,
  },
  trackButtonText: {
    color: Colors.white,
    fontSize: 13,
    fontWeight: "900",
    flex: 1,
  },
});