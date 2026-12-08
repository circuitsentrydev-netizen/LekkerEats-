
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

export default function AdminDashboardScreen() {
  const { user, token, loading: authLoading } = useAuth();
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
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
      const response = await apiRequest<{
        success: boolean;
        data?: DashboardData;
        dashboard?: DashboardData;
        [key: string]: unknown;
      }>("/admin/dashboard", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result =
        response.data || response.dashboard || response;

      setDashboard(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load the admin dashboard."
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

  function formatValue(value: unknown) {
    if (typeof value === "number") {
      return value.toLocaleString("en-ZA");
    }

    if (typeof value === "string") {
      return value;
    }

    return JSON.stringify(value);
  }

  function getStats(data: DashboardData) {
    const source =
      typeof data.stats === "object" && data.stats !== null
        ? (data.stats as DashboardData)
        : data;

    return Object.entries(source).filter(
      ([, value]) =>
        typeof value === "number" ||
        typeof value === "string"
    );
  }

  if (authLoading || loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>
          Loading admin dashboard...
        </Text>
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

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View>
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
          <Ionicons
            name="refresh-outline"
            size={22}
            color={Colors.primary}
          />
        </TouchableOpacity>
      </View>

      {error ? (
        <View style={styles.errorCard}>
          <Ionicons
            name="alert-circle-outline"
            size={28}
            color={Colors.error}
          />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            style={styles.button}
            onPress={loadDashboard}
          >
            <Text style={styles.buttonText}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.statsGrid}>
          {dashboard &&
            getStats(dashboard).map(([key, value]) => (
              <View style={styles.statCard} key={key}>
                <Text style={styles.statLabel}>
                  {formatLabel(key)}
                </Text>
                <Text style={styles.statValue}>
                  {formatValue(value)}
                </Text>
              </View>
            ))}
        </View>
      )}

      <View style={styles.infoCard}>
        <Ionicons
          name="server-outline"
          size={24}
          color={Colors.primary}
        />
        <View style={styles.infoTextContainer}>
          <Text style={styles.infoTitle}>Backend connection</Text>
          <Text style={styles.infoDescription}>
            Dashboard data is requested from your LekkerEats API.
          </Text>
        </View>
      </View>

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
  eyebrow: {
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.5,
    color: Colors.primary,
    marginBottom: 8,
  },
  title: {
    fontSize: 25,
    fontWeight: "900",
    color: Colors.text,
  },
  description: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 6,
    textAlign: "center",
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
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  statCard: {
    width: "47%",
    flexGrow: 1,
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 17,
    borderWidth: 1,
    borderColor: Colors.border,
    minHeight: 105,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.textSecondary,
    textTransform: "capitalize",
  },
  statValue: {
    fontSize: 25,
    fontWeight: "900",
    color: Colors.primary,
    marginTop: 12,
  },
  infoCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    padding: 17,
    backgroundColor: Colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 22,
    marginBottom: 18,
  },
  infoTextContainer: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: Colors.text,
  },
  infoDescription: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 5,
    lineHeight: 18,
  },
  errorCard: {
    backgroundColor: Colors.surface,
    padding: 20,
    borderRadius: 18,
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  errorText: {
    color: Colors.error,
    fontSize: 13,
    textAlign: "center",
  },
  button: {
    backgroundColor: Colors.primary,
    padding: 15,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 10,
  },
  buttonText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: "800",
  },
  loadingText: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
});
