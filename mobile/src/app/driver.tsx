
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Colors from "../constants/colors";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";

type Assignment = {
  order_id: string; order_number: string | number; order_status: string; delivery_status: string;
  vehicle_type: string; delivery_address?: string; customer_name?: string; customer_phone?: string;
  latitude?: number | null; longitude?: number | null;
};

export default function DriverDashboardScreen() {
  const { user, token, loading: authLoading } = useAuth();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState<string | null>(null);

  const loadAssignments = useCallback(async () => {
    if (!token) return;
    try {
      const response = await apiRequest<{ data: Assignment[] }>("/driver/assignments", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setAssignments(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      Alert.alert("Assignments", error instanceof Error ? error.message : "Unable to load deliveries.");
    } finally { setLoading(false); }
  }, [token]);

  useEffect(() => {
    if (authLoading) return;
    if (!user || !token) { router.replace("/login"); return; }
    if (user.role !== "driver") { Alert.alert("Driver access required"); router.replace("/home"); return; }
    loadAssignments();
  }, [authLoading, user?.id, token, loadAssignments]);

  async function sendStatus(orderId: string, status: "out_for_delivery" | "delivered") {
    if (!token) return;
    setActive(orderId);
    try {
      await apiRequest(`/driver/${orderId}/status`, {
        method: "PATCH", headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status, note: status === "delivered" ? "Delivery completed by driver." : "Driver started delivery." }),
      });
      await loadAssignments();
    } catch (error) {
      Alert.alert("Status update", error instanceof Error ? error.message : "Unable to update delivery.");
    } finally { setActive(null); }
  }

  async function startLocationUpdates(orderId: string) {
    if (!token) return;
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Location permission", "Allow location access while using LekkerEats to send delivery updates.");
      return;
    }
    setActive(orderId);
    try {
      const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      await apiRequest(`/driver/${orderId}/location`, {
        method: "PATCH", headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          latitude: location.coords.latitude, longitude: location.coords.longitude,
          heading: location.coords.heading ?? 0, speed: location.coords.speed ?? 0,
        }),
      });
      await sendStatus(orderId, "out_for_delivery");
      Alert.alert("Delivery started", "Your current location has been sent. Keep this screen open and update location regularly.");
    } catch (error) {
      Alert.alert("Location update", error instanceof Error ? error.message : "Unable to send location.");
    } finally { setActive(null); }
  }

  if (authLoading || loading) return <View style={styles.center}><ActivityIndicator color={Colors.primary} size="large" /><Text style={styles.muted}>Loading driver deliveries...</Text></View>;

  return <ScrollView style={styles.container} contentContainerStyle={styles.content}>
    <View style={styles.header}><View><Text style={styles.eyebrow}>LEKKEREATS DRIVER</Text><Text style={styles.title}>My Deliveries</Text><Text style={styles.subtitle}>Welcome, {user?.first_name || "Driver"}</Text></View><TouchableOpacity onPress={loadAssignments}><Ionicons name="refresh" size={23} color={Colors.primary} /></TouchableOpacity></View>
    {!assignments.length ? <View style={styles.empty}><Ionicons name="car-outline" size={48} color={Colors.primary} /><Text style={styles.emptyTitle}>No assigned deliveries</Text><Text style={styles.muted}>New assignments will appear here.</Text></View> :
      assignments.map((a) => <View key={a.order_id} style={styles.card}>
        <View style={styles.rowBetween}><Text style={styles.orderTitle}>Order #{a.order_number}</Text><Text style={styles.status}>{(a.delivery_status || a.order_status).replace(/_/g, " ")}</Text></View>
        <Text style={styles.muted}>Vehicle: {a.vehicle_type}</Text>
        {a.customer_name ? <Text style={styles.detail}>Customer: {a.customer_name}</Text> : null}
        {a.customer_phone ? <Text style={styles.detail}>Phone: {a.customer_phone}</Text> : null}
        {a.delivery_address ? <Text style={styles.detail}>Address: {a.delivery_address}</Text> : null}
        {a.delivery_status !== "delivered" && <View style={styles.actions}>
          {a.delivery_status !== "out_for_delivery" && <TouchableOpacity disabled={active === a.order_id} style={styles.button} onPress={() => startLocationUpdates(a.order_id)}><Text style={styles.buttonText}>Start delivery & send GPS</Text></TouchableOpacity>}
          {a.delivery_status === "out_for_delivery" && <TouchableOpacity disabled={active === a.order_id} style={styles.button} onPress={() => sendStatus(a.order_id, "delivered")}><Text style={styles.buttonText}>Mark delivered</Text></TouchableOpacity>}
        </View>}
        {active === a.order_id && <ActivityIndicator color={Colors.primary} style={{ marginTop: 10 }} />}
      </View>)}
  </ScrollView>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background }, content: { padding: 20, paddingTop: 55, paddingBottom: 35 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: Colors.background, gap: 10 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 22 },
  eyebrow: { color: Colors.primary, fontSize: 10, fontWeight: "900", letterSpacing: 1.4 }, title: { color: Colors.text, fontSize: 25, fontWeight: "900", marginTop: 5 },
  subtitle: { color: Colors.textSecondary, fontSize: 12, marginTop: 4 }, muted: { color: Colors.textSecondary, fontSize: 12, marginTop: 5 },
  empty: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 17, alignItems: "center", padding: 25 },
  emptyTitle: { color: Colors.text, fontWeight: "900", fontSize: 16, marginTop: 12 }, card: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 17, padding: 16, marginBottom: 14 },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, orderTitle: { color: Colors.text, fontWeight: "900", fontSize: 16 },
  status: { color: Colors.primary, fontWeight: "900", fontSize: 11, textTransform: "capitalize" }, detail: { color: Colors.text, fontSize: 12, marginTop: 8 },
  actions: { marginTop: 14 }, button: { backgroundColor: Colors.primary, borderRadius: 12, padding: 13, alignItems: "center" }, buttonText: { color: Colors.white, fontWeight: "900", fontSize: 12 },
});
