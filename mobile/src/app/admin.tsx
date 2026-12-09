
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Colors from "../constants/colors";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";

type DashboardData = Record<string, unknown>;
type Customer = { id: string; first_name?: string; last_name?: string; email?: string };

const sections = [
  { title: "Categories", description: "Create and manage food categories.", icon: "grid-outline" as const, route: "/admin-categories" },
  { title: "Menu Management", description: "Add food items and manage availability.", icon: "restaurant-outline" as const, route: "/admin-menu" },
  { title: "Orders & Deliveries", description: "Update order statuses and assign delivery drivers.", icon: "car-outline" as const, route: "/admin-orders" },
  { title: "Customers", description: "View registered customers and order totals.", icon: "people-outline" as const, route: "/admin-customers" },
];

export default function AdminDashboardScreen() {
  const { user, token, loading: authLoading } = useAuth();
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [customersCount, setCustomersCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    if (!token) { setError("Please log in to access the dashboard."); setLoading(false); return; }
    setLoading(true); setError("");
    try {
      const [dashboardResponse, customersResponse] = await Promise.all([
        apiRequest<{ success: boolean; data?: DashboardData }>("/admin/dashboard", { headers: { Authorization: `Bearer ${token}` } }),
        apiRequest<{ success: boolean; data?: Customer[] }>("/admin/customers", { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      setDashboard(dashboardResponse.data || dashboardResponse);
      setCustomersCount(Array.isArray(customersResponse.data) ? customersResponse.data.length : 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load dashboard.");
    } finally { setLoading(false); }
  }, [token]);

  useEffect(() => { if (!authLoading) loadDashboard(); }, [authLoading, loadDashboard]);

  if (authLoading || loading) return <View style={styles.center}><ActivityIndicator size="large" color={Colors.primary} /><Text style={styles.muted}>Loading dashboard...</Text></View>;

  if (user?.role !== "admin") return <View style={styles.center}><Ionicons name="lock-closed-outline" size={55} color={Colors.primary} /><Text style={styles.title}>Admin access required</Text><TouchableOpacity style={styles.button} onPress={() => router.replace("/home")}><Text style={styles.buttonText}>Return to app</Text></TouchableOpacity></View>;

  const source = dashboard && typeof dashboard.stats === "object" && dashboard.stats ? dashboard.stats as DashboardData : dashboard || {};
  const stats = Object.entries(source).filter(([, value]) => typeof value === "number" || typeof value === "string");

  return <ScrollView style={styles.container} contentContainerStyle={styles.content}>
    <View style={styles.header}><View><Text style={styles.eyebrow}>LEKKEREATS MANAGEMENT</Text><Text style={styles.title}>Admin Dashboard</Text><Text style={styles.muted}>Welcome, {user.first_name}.</Text></View><TouchableOpacity onPress={loadDashboard}><Ionicons name="refresh-outline" size={24} color={Colors.primary} /></TouchableOpacity></View>
    {error ? <View style={styles.errorCard}><Text style={styles.error}>{error}</Text><TouchableOpacity style={styles.button} onPress={loadDashboard}><Text style={styles.buttonText}>Try again</Text></TouchableOpacity></View> : <>
      <Text style={styles.heading}>Overview</Text><View style={styles.grid}>
        {stats.map(([key, value]) => <View style={styles.stat} key={key}><Text style={styles.statLabel}>{key.replace(/_/g, " ")}</Text><Text style={styles.statValue}>{String(value)}</Text></View>)}
        <TouchableOpacity style={styles.stat} onPress={() => router.push("/admin-customers")}><Text style={styles.statLabel}>Total Customers</Text><Text style={styles.statValue}>{customersCount ?? "--"}</Text></TouchableOpacity>
      </View>
    </>}
    <Text style={styles.heading}>Management</Text>
    {sections.map((section) => <TouchableOpacity key={section.title} style={styles.section} onPress={() => router.push(section.route as Parameters<typeof router.push>[0])}>
      <View style={styles.icon}><Ionicons name={section.icon} size={24} color={Colors.primary} /></View><View style={styles.sectionInfo}><Text style={styles.sectionTitle}>{section.title}</Text><Text style={styles.sectionDescription}>{section.description}</Text></View><Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
    </TouchableOpacity>)}
    <TouchableOpacity style={styles.button} onPress={() => router.replace("/home")}><Text style={styles.buttonText}>Back to LekkerEats</Text></TouchableOpacity>
  </ScrollView>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background }, content: { padding: 20, paddingTop: 54, paddingBottom: 35 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: Colors.background, padding: 20, gap: 12 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 22 },
  eyebrow: { color: Colors.primary, fontSize: 10, fontWeight: "900", letterSpacing: 1.3 }, title: { color: Colors.text, fontSize: 25, fontWeight: "900", marginTop: 6 },
  muted: { color: Colors.textSecondary, fontSize: 12, marginTop: 5 }, heading: { color: Colors.text, fontSize: 17, fontWeight: "900", marginTop: 12, marginBottom: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 }, stat: { flexGrow: 1, width: "47%", backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 15, padding: 14 },
  statLabel: { color: Colors.textSecondary, fontSize: 11, fontWeight: "700", textTransform: "capitalize" }, statValue: { color: Colors.primary, fontSize: 22, fontWeight: "900", marginTop: 8 },
  section: { flexDirection: "row", alignItems: "center", backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 15, padding: 14, marginBottom: 10 },
  icon: { width: 43, height: 43, borderRadius: 12, backgroundColor: "#FFF0E2", alignItems: "center", justifyContent: "center" }, sectionInfo: { flex: 1, marginHorizontal: 12 },
  sectionTitle: { color: Colors.text, fontSize: 13, fontWeight: "900" }, sectionDescription: { color: Colors.textSecondary, fontSize: 11, marginTop: 4 },
  button: { backgroundColor: Colors.primary, borderRadius: 13, padding: 14, alignItems: "center", marginTop: 15 }, buttonText: { color: Colors.white, fontWeight: "900", fontSize: 13 },
  errorCard: { padding: 18, backgroundColor: Colors.surface, borderRadius: 15, alignItems: "center" }, error: { color: Colors.error, textAlign: "center" },
});
