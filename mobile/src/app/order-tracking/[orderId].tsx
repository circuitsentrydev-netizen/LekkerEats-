import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import DeliveryMap from "../../components/DeliveryMap";
import Colors from "../../constants/colors";
import { useAuth } from "../../context/AuthContext";
import { apiRequest } from "../../lib/api";

type StatusHistoryEntry = {
  status: string;
  note?: string | null;
  created_at?: string;
};

type TrackingData = {
  status_history?: StatusHistoryEntry[];
  id?: string;
  order_id?: string;
  order_number?: string | number;
  status?: string;
  order_status?: string;
  delivery_status?: string;
  delivery_address?: string;
  payment_status?: string;
  payment_method?: string;
  total?: number | string;
  latitude?: number | null;
  longitude?: number | null;
  heading?: number | null;
  vehicle_type?: string;
  driver_name?: string;
  location_updated_at?: string | null;
  assigned_at?: string | null;
};

type TrackingResponse = {
  success?: boolean;
  data?: TrackingData | null;
};

export default function OrderTrackingScreen() {
  const params = useLocalSearchParams();
  const rawOrderId = params.orderId;

  const orderId =
    typeof rawOrderId === "string"
      ? rawOrderId
      : Array.isArray(rawOrderId)
        ? rawOrderId[0]
        : undefined;

  const { token } = useAuth();

  const [tracking, setTracking] = useState<TrackingData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  const loadTracking = useCallback(
    async (showError: boolean = false): Promise<void> => {
      if (!token || !orderId) {
        setLoading(false);
        return;
      }

      try {
        const response = await apiRequest<TrackingResponse>(
          `/orders/${encodeURIComponent(orderId)}/tracking`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        setTracking(response.data ?? null);
        setLastRefresh(new Date());
      } catch (error: unknown) {
        if (showError) {
          const message =
            error instanceof Error
              ? error.message
              : "Unable to load tracking information.";

          Alert.alert("Tracking", message);
        }
      } finally {
        setLoading(false);
      }
    },
    [token, orderId]
  );

  useEffect(() => {
    void loadTracking(true);

    const intervalId = setInterval(() => {
      void loadTracking(false);
    }, 5000);

    return () => {
      clearInterval(intervalId);
    };
  }, [loadTracking]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.muted}>Loading delivery tracking...</Text>
      </View>
    );
  }

  if (!tracking) {
    return (
      <View style={styles.center}>
        <Ionicons name="map-outline" size={50} color={Colors.primary} />

        <Text style={styles.title}>Tracking unavailable</Text>

        <TouchableOpacity
          style={styles.button}
          onPress={() => router.back()}
        >
          <Text style={styles.buttonText}>Back to orders</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const status =
    tracking.delivery_status ||
    tracking.order_status ||
    tracking.status ||
    "pending";

  const hasCoordinates =
    typeof tracking.latitude === "number" &&
    typeof tracking.longitude === "number";

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <TouchableOpacity
        style={styles.back}
        onPress={() => router.back()}
      >
        <Ionicons name="arrow-back" size={20} color={Colors.primary} />
        <Text style={styles.backText}>My Orders</Text>
      </TouchableOpacity>

      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Live Delivery Tracking</Text>
          <Text style={styles.subtitle}>
            Order #{tracking.order_number ?? orderId ?? "—"}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => void loadTracking(true)}
          accessibilityLabel="Refresh tracking"
        >
          <Ionicons name="refresh" size={22} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.statusCard}>
        <Text style={styles.statusLabel}>Delivery status</Text>

        <Text style={styles.status}>
          {status.replace(/_/g, " ").toUpperCase()}
        </Text>

        <Text style={styles.driver}>
          {tracking.driver_name
            ? `Driver: ${tracking.driver_name}`
            : "Your driver details will appear once assigned."}
        </Text>

        {tracking.vehicle_type ? (
          <Text style={styles.driver}>
            Vehicle: {tracking.vehicle_type}
          </Text>
        ) : null}

        {tracking.payment_status ? (
          <Text style={styles.driver}>
            Payment: {tracking.payment_status.replace(/_/g, " ").toUpperCase()}
            {tracking.payment_method ? ` · ${tracking.payment_method.toUpperCase()}` : ""}
          </Text>
        ) : null}

        {tracking.total !== undefined ? (
          <Text style={styles.driver}>
            Order total: R{Number(tracking.total).toFixed(2)}
          </Text>
        ) : null}
      </View>

      <View style={styles.mapCard}>
        {hasCoordinates ? (
          <DeliveryMap
            latitude={tracking.latitude as number}
            longitude={tracking.longitude as number}
            heading={tracking.heading ?? 0}
          />
        ) : (
          <View style={styles.mapPlaceholder}>
            <Ionicons
              name="location-outline"
              size={45}
              color={Colors.primary}
            />

            <Text style={styles.placeholderTitle}>
              Waiting for driver location
            </Text>

            <Text style={styles.muted}>
              The map will show the driver when location updates arrive.
            </Text>
          </View>
        )}
      </View>

      {Array.isArray(tracking.status_history) && tracking.status_history.length > 0 ? (
        <View style={styles.historyCard}>
          <Text style={styles.historyTitle}>Order updates</Text>
          {tracking.status_history.map((entry, index) => (
            <View style={styles.historyRow} key={`${entry.created_at || entry.status}-${index}`}>
              <View style={styles.historyMarker}>
                <Ionicons name="checkmark" size={13} color={Colors.white} />
              </View>
              <View style={styles.historyInfo}>
                <Text style={styles.historyStatus}>{entry.status.replace(/_/g, " ").toUpperCase()}</Text>
                {entry.note ? <Text style={styles.historyNote}>{entry.note}</Text> : null}
                {entry.created_at ? (
                  <Text style={styles.historyTime}>{new Date(entry.created_at).toLocaleString("en-ZA")}</Text>
                ) : null}
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {tracking.delivery_address ? (
        <View style={styles.addressCard}>
          <Ionicons
            name="home-outline"
            size={20}
            color={Colors.primary}
          />

          <View style={styles.addressInfo}>
            <Text style={styles.addressLabel}>Delivery address</Text>
            <Text style={styles.address}>
              {tracking.delivery_address}
            </Text>
          </View>
        </View>
      ) : null}

      <Text style={styles.refreshText}>
        Updated{" "}
        {lastRefresh
          ? lastRefresh.toLocaleTimeString("en-ZA")
          : "—"}{" "}
        · Refreshes about every 5 seconds
      </Text>

      {tracking.location_updated_at ? (
        <Text style={styles.refreshText}>
          Driver GPS time:{" "}
          {new Date(tracking.location_updated_at).toLocaleString("en-ZA")}
        </Text>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 18,
    paddingTop: 52,
    paddingBottom: 35,
  },
  center: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 20,
  },
  back: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 18,
  },
  backText: {
    color: Colors.primary,
    fontWeight: "800",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 17,
  },
  title: {
    color: Colors.text,
    fontSize: 22,
    fontWeight: "900",
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  statusCard: {
    backgroundColor: Colors.surface,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginBottom: 14,
  },
  statusLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: "700",
  },
  status: {
    color: Colors.primary,
    fontSize: 18,
    fontWeight: "900",
    marginTop: 6,
  },
  driver: {
    color: Colors.text,
    fontSize: 12,
    marginTop: 7,
  },
  mapCard: {
    overflow: "hidden",
    borderRadius: 17,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 14,
  },
  mapPlaceholder: {
    height: 270,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    backgroundColor: Colors.surface,
    gap: 10,
  },
  placeholderTitle: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: "900",
  },
  muted: {
    color: Colors.textSecondary,
    fontSize: 12,
    textAlign: "center",
  },
  historyCard: {
    backgroundColor: Colors.surface,
    borderRadius: 15,
    padding: 15,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  historyTitle: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: "900",
    marginBottom: 12,
  },
  historyRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 12,
  },
  historyMarker: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  historyInfo: { flex: 1 },
  historyStatus: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: "800",
  },
  historyNote: {
    color: Colors.textSecondary,
    fontSize: 11,
    marginTop: 3,
  },
  historyTime: {
    color: Colors.textSecondary,
    fontSize: 10,
    marginTop: 3,
  },
  addressCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: Colors.surface,
    borderRadius: 15,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  addressInfo: {
    flex: 1,
  },
  addressLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: "800",
  },
  address: {
    color: Colors.text,
    fontSize: 12,
    marginTop: 5,
  },
  refreshText: {
    color: Colors.textSecondary,
    fontSize: 10,
    textAlign: "center",
    marginTop: 10,
  },
  button: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    padding: 13,
  },
  buttonText: {
    color: Colors.white,
    fontWeight: "900",
  },
});