
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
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

type Assignment = {
  order_id: string;
  order_number: string | number;
  order_status: string;
  delivery_status: string;
  vehicle_type: string;
  delivery_address?: string;
  customer_name?: string;
  customer_phone?: string;
  latitude?: number | null;
  longitude?: number | null;
};

type AssignmentsResponse = {
  success?: boolean;
  data?: Assignment[];
};

type StatusResponse = {
  success?: boolean;
  message?: string;
};

type LocationResponse = {
  success?: boolean;
  message?: string;
};

export default function DriverDashboardScreen() {
  const { user, token, loading: authLoading } = useAuth();

  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState<string | null>(null);
  const [trackingOrderId, setTrackingOrderId] = useState<string | null>(null);

  const locationSubscription = useRef<Location.LocationSubscription | null>(
    null
  );

  const loadAssignments = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const response = await apiRequest<AssignmentsResponse>(
        "/driver/assignments",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setAssignments(
        Array.isArray(response.data) ? response.data : []
      );
    } catch (error) {
      Alert.alert(
        "Assignments",
        error instanceof Error
          ? error.message
          : "Unable to load deliveries."
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (authLoading) return;

    if (!user || !token) {
      router.replace("/login");
      return;
    }

    if (user.role !== "driver") {
      Alert.alert("Driver access required");
      router.replace("/home");
      return;
    }

    void loadAssignments();
  }, [authLoading, user, token, loadAssignments]);

  useEffect(() => {
    return () => {
      locationSubscription.current?.remove();
      locationSubscription.current = null;
    };
  }, []);

  async function sendLocation(
    orderId: string,
    coords: Location.LocationObjectCoords
  ): Promise<void> {
    if (!token) return;

    const heading =
      typeof coords.heading === "number" &&
      coords.heading >= 0 &&
      coords.heading <= 360
        ? coords.heading
        : null;

    const speed =
      typeof coords.speed === "number" && coords.speed >= 0
        ? coords.speed
        : null;

    await apiRequest<LocationResponse>(
      `/driver/assignments/${encodeURIComponent(orderId)}/location`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          latitude: coords.latitude,
          longitude: coords.longitude,
          heading,
          speed,
        }),
      }
    );
  }

  async function startLocationUpdates(
    orderId: string
  ): Promise<void> {
    if (!token) return;

    setActive(orderId);

    try {
      const permission =
        await Location.requestForegroundPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Location permission",
          "Allow location access while using LekkerEats to send delivery updates."
        );
        return;
      }

      const currentLocation =
        await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });

      // The backend only accepts GPS updates after the delivery
      // status has changed to out_for_delivery.
      await apiRequest<StatusResponse>(
        `/driver/assignments/${encodeURIComponent(orderId)}/status`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            status: "out_for_delivery",
            note: "Driver started delivery.",
          }),
        }
      );

      // Send the initial location after starting the delivery.
      await sendLocation(orderId, currentLocation.coords);

      // Remove any previous subscription before starting another.
      locationSubscription.current?.remove();
      locationSubscription.current = null;

      // Continue sending updated GPS coordinates while the
      // delivery is active and the app remains in the foreground.
      locationSubscription.current =
        await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: 5000,
            distanceInterval: 10,
          },
          async (location) => {
            try {
              await sendLocation(orderId, location.coords);
            } catch (error) {
              console.error("Live GPS update failed:", error);
            }
          }
        );

      setTrackingOrderId(orderId);

      await loadAssignments();

      Alert.alert(
        "Live GPS started",
        "Delivery started. Your location will update approximately every 5 seconds while the app remains open."
      );
    } catch (error) {
      Alert.alert(
        "GPS update",
        error instanceof Error
          ? error.message
          : "Unable to start live GPS tracking."
      );
    } finally {
      setActive(null);
    }
  }

  async function stopLocationUpdates(): Promise<void> {
    locationSubscription.current?.remove();
    locationSubscription.current = null;
    setTrackingOrderId(null);
  }

  async function markDelivered(orderId: string): Promise<void> {
    if (!token) return;

    setActive(orderId);

    try {
      await apiRequest<StatusResponse>(
        `/driver/assignments/${encodeURIComponent(orderId)}/status`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            status: "delivered",
            note: "Delivery completed by driver.",
          }),
        }
      );

      if (trackingOrderId === orderId) {
        await stopLocationUpdates();
      }

      await loadAssignments();

      Alert.alert(
        "Delivery completed",
        "The order has been marked as delivered."
      );
    } catch (error) {
      Alert.alert(
        "Delivery status",
        error instanceof Error
          ? error.message
          : "Unable to mark delivery as completed."
      );
    } finally {
      setActive(null);
    }
  }

  if (authLoading || loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={Colors.primary} size="large" />
        <Text style={styles.muted}>Loading driver deliveries...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>LEKKEREATS DRIVER</Text>
          <Text style={styles.title}>My Deliveries</Text>
          <Text style={styles.subtitle}>
            Welcome, {user?.first_name || "Driver"}
          </Text>
        </View>

        <TouchableOpacity onPress={() => void loadAssignments()}>
          <Ionicons
            name="refresh"
            size={23}
            color={Colors.primary}
          />
        </TouchableOpacity>
      </View>

      {!assignments.length ? (
        <View style={styles.empty}>
          <Ionicons
            name="car-outline"
            size={48}
            color={Colors.primary}
          />

          <Text style={styles.emptyTitle}>
            No assigned deliveries
          </Text>

          <Text style={styles.muted}>
            New assignments will appear here.
          </Text>
        </View>
      ) : (
        assignments.map((assignment) => (
          <View key={assignment.order_id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.orderTitle}>
                Order #{assignment.order_number}
              </Text>

              <Text style={styles.status}>
                {(assignment.delivery_status ||
                  assignment.order_status ||
                  "pending"
                ).replace(/_/g, " ")}
              </Text>
            </View>

            <Text style={styles.muted}>
              Vehicle: {assignment.vehicle_type || "Not specified"}
            </Text>

            {assignment.customer_name ? (
              <Text style={styles.detail}>
                Customer: {assignment.customer_name}
              </Text>
            ) : null}

            {assignment.customer_phone ? (
              <Text style={styles.detail}>
                Phone: {assignment.customer_phone}
              </Text>
            ) : null}

            {assignment.delivery_address ? (
              <Text style={styles.detail}>
                Address: {assignment.delivery_address}
              </Text>
            ) : null}

            {assignment.delivery_status !== "delivered" ? (
              <View style={styles.actions}>
                {assignment.delivery_status !==
                "out_for_delivery" ? (
                  <TouchableOpacity
                    disabled={active === assignment.order_id}
                    style={[
                      styles.button,
                      active === assignment.order_id &&
                        styles.disabledButton,
                    ]}
                    onPress={() =>
                      void startLocationUpdates(assignment.order_id)
                    }
                  >
                    <Text style={styles.buttonText}>
                      Start delivery & send GPS
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    disabled={active === assignment.order_id}
                    style={[
                      styles.button,
                      active === assignment.order_id &&
                        styles.disabledButton,
                    ]}
                    onPress={() =>
                      void markDelivered(assignment.order_id)
                    }
                  >
                    <Text style={styles.buttonText}>
                      Mark delivered
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            ) : (
              <Text style={styles.completed}>
                Delivery completed
              </Text>
            )}

            {trackingOrderId === assignment.order_id ? (
              <View style={styles.liveIndicator}>
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>
                  Live GPS tracking active
                </Text>
              </View>
            ) : null}

            {active === assignment.order_id ? (
              <ActivityIndicator
                color={Colors.primary}
                style={{ marginTop: 10 }}
              />
            ) : null}
          </View>
        ))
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
    padding: 20,
    paddingTop: 55,
    paddingBottom: 35,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.background,
    gap: 10,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 22,
  },
  eyebrow: {
    color: Colors.primary,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.4,
  },
  title: {
    color: Colors.text,
    fontSize: 25,
    fontWeight: "900",
    marginTop: 5,
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  muted: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 5,
  },
  empty: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 17,
    alignItems: "center",
    padding: 25,
  },
  emptyTitle: {
    color: Colors.text,
    fontWeight: "900",
    fontSize: 16,
    marginTop: 12,
  },
  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 17,
    padding: 16,
    marginBottom: 14,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  orderTitle: {
    color: Colors.text,
    fontWeight: "900",
    fontSize: 16,
  },
  status: {
    color: Colors.primary,
    fontWeight: "900",
    fontSize: 11,
    textTransform: "capitalize",
  },
  detail: {
    color: Colors.text,
    fontSize: 12,
    marginTop: 8,
  },
  actions: {
    marginTop: 14,
  },
  button: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    padding: 13,
    alignItems: "center",
  },
  disabledButton: {
    opacity: 0.6,
  },
  buttonText: {
    color: Colors.white,
    fontWeight: "900",
    fontSize: 12,
  },
  completed: {
    color: Colors.primary,
    fontWeight: "900",
    fontSize: 12,
    marginTop: 14,
  },
  liveIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 12,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#16A34A",
  },
  liveText: {
    color: "#16A34A",
    fontSize: 11,
    fontWeight: "800",
  },
});
