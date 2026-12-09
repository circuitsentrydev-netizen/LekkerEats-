
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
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

type DashboardData = Record<string, unknown>;

type Customer = {
  id: string;
  first_name?: string;
  last_name?: string;
  email?: string;
};

const sections = [
  {
    title: "Categories",
    description: "Create and manage food categories.",
    icon: "grid-outline" as const,
    route: "/admin-categories",
  },
  {
    title: "Menu Management",
    description: "Add food items and manage availability.",
    icon: "restaurant-outline" as const,
    route: "/admin-menu",
  },
  {
    title: "Orders",
    description: "View orders and update their status.",
    icon: "receipt-outline" as const,
    route: "/admin-orders",
  },
  {
    title: "Customers",
    description: "View registered customers and order totals.",
    icon: "people-outline" as const,
    route: "/admin-customers",
  },
];

export default function AdminDashboardScreen() {
  const { user, token, loading: authLoading } = useAuth();

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [customersCount, setCustomersCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    if (!token) {
      setError("Please log in to access the dashboard.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [dashboardResponse, customersResponse] = await Promise.all([
        apiRequest<{
          success: boolean;
          data?: DashboardData;
        }>("/admin/dashboard", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
        apiRequest<{
          success: boolean;
          data?: Customer[];
        }>("/admin/customers", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
      ]);

      setDashboard(dashboardResponse.data || dashboardResponse);

      const customers = Array.isArray(customersResponse.data)
        ? customersResponse.data
        : [];

      setCustomersCount(customers.length);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!authLoading) {
      loadDashboard();
    }
  }, [authLoading, loadDashboard]);

  function formatLabel(value: string) {
    return value
      .replace(/_/g, " ")
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  function formatStatValue(value: unknown): string {
    if (typeof value === "number") {
      return value.toLocaleString("en-ZA");
    }

    if (typeof value === "string") {
      return value;
    }

    return "--";
  }

  function getStats(data: DashboardData): [string, unknown][] {
    const source =
      typeof data.stats === "object" && data.stats !== null
        ? (data.stats as DashboardData)
        : data;

    return Object.entries(source).filter(
      ([, value]) => typeof value === "number" || typeof value === "string"
    );
  }

  if (authLoading || loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading dashboard...</Text>
      </View>
    );
  }

  if (user?.role !== "admin") {
    return (
      <View style={styles.center}>
        <Ionicons
          name="lock-closed-outline"
          size={56}
          color={Colors.primary}
        />
        <Text style={styles.title}>Admin access required</Text>
        <Text style={styles.description}>
          This dashboard is only available to authorized administrators.
        </Text>

        <TouchableOpacity
          style={styles.button}
          onPress={() => router.replace("/home")}
        >
          <Text style={styles.buttonText}>Return to app</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const stats = dashboard ? getStats(dashboard) : [];

  const hasCustomerStat = stats.some(([key]) =>
    key.toLowerCase().replace(/[_\s]/g, "").includes("customer")
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>LEKKEREATS MANAGEMENT</Text>
          <Text style={styles.title}>Admin Dashboard</Text>
          <Text style={styles.description}>
            Welcome, {user.first_name}.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.refreshButton}
          onPress={loadDashboard}
        >
          <Ionicons name="refresh-outline" size={22} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      {error ? (
        <View style={styles.errorCard}>
          <Ionicons
            name="alert-circle-outline"
            size={26}
            color={Colors.error}
          />
          <Text style={styles.errorText}>{error}</Text>

          <TouchableOpacity style={styles.button} onPress={loadDashboard}>
            <Text style={styles.buttonText}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <Text style={styles.sectionTitle}>Overview</Text>

          <View style={styles.statsGrid}>
            {stats.map(([key, value]) => {
              const isCustomerStat = key
                .toLowerCase()
                .replace(/[_\s]/g, "")
                .includes("customer");

              if (isCustomerStat) {
                return (
                  <TouchableOpacity
                    key={key}
                    style={[styles.statCard, styles.clickableStat]}
                    activeOpacity={0.75}
                    onPress={() => router.push("/admin-customers")}
                  >
                    <View style={styles.statHeader}>
                      <Text style={styles.statLabel}>Total Customers</Text>
                      <Ionicons
                        name="chevron-forward-circle"
                        size={22}
                        color={Colors.primary}
                      />
                    </View>

                    <Text style={styles.statValue}>
                      {customersCount !== null
                        ? customersCount.toLocaleString("en-ZA")
                        : formatStatValue(value)}
                    </Text>

                    <Text style={styles.statHint}>
                      Tap to view customers
                    </Text>
                  </TouchableOpacity>
                );
              }

              return (
                <View style={styles.statCard} key={key}>
                  <Text style={styles.statLabel}>{formatLabel(key)}</Text>
                  <Text style={styles.statValue}>
                    {formatStatValue(value)}
                  </Text>
                </View>
              );
            })}

            {!hasCustomerStat && (
              <TouchableOpacity
                style={[styles.statCard, styles.clickableStat]}
                activeOpacity={0.75}
                onPress={() => router.push("/admin-customers")}
              >
                <View style={styles.statHeader}>
                  <Text style={styles.statLabel}>Total Customers</Text>
                  <Ionicons
                    name="chevron-forward-circle"
                    size={22}
                    color={Colors.primary}
                  />
                </View>

                <Text style={styles.statValue}>
                  {customersCount !== null
                    ? customersCount.toLocaleString("en-ZA")
                    : "--"}
                </Text>

                <Text style={styles.statHint}>Tap to view customers</Text>
              </TouchableOpacity>
            )}
          </View>
        </>
      )}

      <Text style={styles.sectionTitle}>Management</Text>

      {sections.map((section) => (
        <TouchableOpacity
          key={section.title}
          style={styles.sectionCard}
          activeOpacity={0.75}
          onPress={() =>
            router.push(section.route as Parameters<typeof router.push>[0])
          }
        >
          <View style={styles.sectionIcon}>
            <Ionicons name={section.icon} size={24} color={Colors.primary} />
          </View>

          <View style={styles.sectionInfo}>
            <Text style={styles.sectionName}>{section.title}</Text>
            <Text style={styles.sectionDescription}>
              {section.description}
            </Text>
          </View>

          <Ionicons
            name="chevron-forward"
            size={20}
            color={Colors.textSecondary}
          />
        </TouchableOpacity>
      ))}

      <TouchableOpacity
        style={styles.button}
        onPress={() => router.replace("/home")}
      >
        <Text style={styles.buttonText}>Back to LekkerEats</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, paddingTop: 55, paddingBottom: 35 },
  center: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
    padding: 25,
    gap: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 25,
  },
  headerText: { flex: 1 },
  eyebrow: {
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.5,
    color: Colors.primary,
    marginBottom: 8,
  },
  title: { fontSize: 25, fontWeight: "900", color: Colors.text },
  description: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 6,
  },
  refreshButton: {
    width: 45,
    height: 45,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.border,
    marginLeft: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "900",
    color: Colors.text,
    marginBottom: 12,
    marginTop: 10,
  },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  statCard: {
    width: "47%",
    flexGrow: 1,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    minHeight: 95,
  },
  clickableStat: {
    borderColor: Colors.primary,
    borderWidth: 1.5,
  },
  statHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  statLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.textSecondary,
  },
  statValue: {
    fontSize: 24,
    fontWeight: "900",
    color: Colors.primary,
    marginTop: 10,
  },
  statHint: {
    fontSize: 10,
    color: Colors.textSecondary,
    marginTop: 5,
  },
  sectionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 10,
  },
  sectionIcon: {
    width: 45,
    height: 45,
    borderRadius: 13,
    backgroundColor: "#FFF0E2",
    alignItems: "center",
    justifyContent: "center",
  },
  sectionInfo: { flex: 1, marginHorizontal: 12 },
  sectionName: { fontSize: 14, fontWeight: "900", color: Colors.text },
  sectionDescription: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  errorCard: {
    backgroundColor: Colors.surface,
    padding: 18,
    borderRadius: 16,
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  errorText: { color: Colors.error, fontSize: 13, textAlign: "center" },
  button: {
    backgroundColor: Colors.primary,
    padding: 15,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 18,
  },
  buttonText: { color: Colors.white, fontSize: 14, fontWeight: "800" },
  loadingText: { fontSize: 14, color: Colors.textSecondary },
});
