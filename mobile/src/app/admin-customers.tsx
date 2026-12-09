
import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { router } from "expo-router";
import Colors from "../constants/colors";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";

type Customer = {
  id: string;
  first_name?: string;
  last_name?: string;
  name?: string;
  email?: string;
  phone?: string;
  created_at?: string;
  order_count?: number | string;
  total_spent?: number | string;
  total_orders?: number | string;
  total_order_value?: number | string;
};

type CustomersResponse = {
  success?: boolean;
  data?: Customer[] | { customers?: Customer[] };
  customers?: Customer[];
};

export default function AdminCustomersScreen() {
  const { token } = useAuth();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadCustomers = useCallback(
    async (isRefresh = false) => {
      if (!token) {
        setError("Please log in to view customers.");
        setLoading(false);
        return;
      }

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const response = await apiRequest<CustomersResponse>(
          "/admin/customers",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        let result: Customer[] = [];

        if (Array.isArray(response.data)) {
          result = response.data;
        } else if (
          response.data &&
          typeof response.data === "object" &&
          Array.isArray(response.data.customers)
        ) {
          result = response.data.customers;
        } else if (Array.isArray(response.customers)) {
          result = response.customers;
        }

        setCustomers(result);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load registered customers."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token]
  );

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return customers;
    }

    return customers.filter((customer) => {
      const fullName =
        `${customer.first_name || ""} ${customer.last_name || ""}`.trim();

      const searchableText = [
        fullName,
        customer.name,
        customer.email,
        customer.phone,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(query);
    });
  }, [customers, search]);

  function getCustomerName(customer: Customer) {
    const fullName =
      `${customer.first_name || ""} ${customer.last_name || ""}`.trim();

    return fullName || customer.name || "Unnamed Customer";
  }

  function formatCurrency(value: number | string | undefined) {
    const amount = Number(value || 0);

    return `R ${amount.toLocaleString("en-ZA", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  function formatDate(value: string | undefined) {
    if (!value) {
      return "Date unavailable";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Date unavailable";
    }

    return date.toLocaleDateString("en-ZA");
  }

  function renderCustomer({ item }: { item: Customer }) {
    const orderCount = item.order_count ?? item.total_orders ?? 0;
    const totalValue =
      item.total_spent ?? item.total_order_value ?? 0;

    return (
      <View style={styles.customerCard}>
        <View style={styles.customerHeader}>
          <View style={styles.avatar}>
            <Ionicons
              name="person-outline"
              size={25}
              color={Colors.primary}
            />
          </View>

          <View style={styles.customerInfo}>
            <Text style={styles.customerName}>
              {getCustomerName(item)}
            </Text>

            <Text style={styles.customerEmail}>
              {item.email || "No email available"}
            </Text>
          </View>
        </View>

        <View style={styles.detailRow}>
          <Ionicons
            name="call-outline"
            size={17}
            color={Colors.textSecondary}
          />
          <Text style={styles.detailText}>
            {item.phone || "No phone number"}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Ionicons
            name="calendar-outline"
            size={17}
            color={Colors.textSecondary}
          />
          <Text style={styles.detailText}>
            Registered: {formatDate(item.created_at)}
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.customerStat}>
            <Text style={styles.customerStatLabel}>Orders</Text>
            <Text style={styles.customerStatValue}>
              {Number(orderCount).toLocaleString("en-ZA")}
            </Text>
          </View>

          <View style={styles.customerStat}>
            <Text style={styles.customerStatLabel}>Order Value</Text>
            <Text style={styles.customerStatValue}>
              {formatCurrency(totalValue)}
            </Text>
          </View>
        </View>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading customers...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons
            name="arrow-back"
            size={22}
            color={Colors.primary}
          />
        </TouchableOpacity>

        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>LEKKEREATS MANAGEMENT</Text>
          <Text style={styles.title}>Customers</Text>
          <Text style={styles.subtitle}>
            {customers.length} registered customers
          </Text>
        </View>

        <TouchableOpacity
          style={styles.refreshButton}
          onPress={() => loadCustomers(true)}
        >
          <Ionicons
            name="refresh-outline"
            size={22}
            color={Colors.primary}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <Ionicons
          name="search-outline"
          size={20}
          color={Colors.textSecondary}
        />

        <TextInput
          style={styles.searchInput}
          placeholder="Search name, email or phone..."
          placeholderTextColor={Colors.textSecondary}
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
        />

        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch("")}>
            <Ionicons
              name="close-circle"
              size={20}
              color={Colors.textSecondary}
            />
          </TouchableOpacity>
        )}
      </View>

      {error ? (
        <View style={styles.errorCard}>
          <Ionicons
            name="alert-circle-outline"
            size={30}
            color={Colors.error}
          />
          <Text style={styles.errorText}>{error}</Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => loadCustomers()}
          >
            <Text style={styles.retryText}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredCustomers}
          keyExtractor={(item, index) =>
            item.id ? String(item.id) : String(index)
          }
          renderItem={renderCustomer}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadCustomers(true)}
              colors={[Colors.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons
                name="people-outline"
                size={50}
                color={Colors.textSecondary}
              />
              <Text style={styles.emptyTitle}>
                {search ? "No matching customers" : "No customers yet"}
              </Text>
              <Text style={styles.emptyDescription}>
                {search
                  ? "Try searching with a different name or email."
                  : "Registered customers will appear here."}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingTop: 55,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.background,
    gap: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.border,
    marginRight: 12,
  },
  headerText: {
    flex: 1,
  },
  eyebrow: {
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.4,
    color: Colors.primary,
    marginBottom: 5,
  },
  title: {
    fontSize: 25,
    fontWeight: "900",
    color: Colors.text,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  refreshButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.border,
    marginLeft: 10,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 15,
    paddingHorizontal: 15,
    marginHorizontal: 20,
    marginBottom: 15,
    height: 50,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: Colors.text,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 35,
    flexGrow: 1,
  },
  customerCard: {
    backgroundColor: Colors.surface,
    borderRadius: 17,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  customerHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: "#FFF0E2",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  customerInfo: {
    flex: 1,
  },
  customerName: {
    fontSize: 15,
    fontWeight: "900",
    color: Colors.text,
  },
  customerEmail: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginBottom: 9,
  },
  detailText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  statsRow: {
    flexDirection: "row",
    marginTop: 8,
    paddingTop: 13,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: 15,
  },
  customerStat: {
    flex: 1,
  },
  customerStatLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: Colors.textSecondary,
  },
  customerStatValue: {
    fontSize: 16,
    fontWeight: "900",
    color: Colors.primary,
    marginTop: 5,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    paddingHorizontal: 25,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "900",
    color: Colors.text,
    marginTop: 15,
  },
  emptyDescription: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: "center",
    marginTop: 7,
  },
  errorCard: {
    margin: 20,
    padding: 20,
    borderRadius: 16,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    gap: 12,
  },
  errorText: {
    color: Colors.error,
    fontSize: 13,
    textAlign: "center",
  },
  retryButton: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingHorizontal: 22,
    paddingVertical: 12,
  },
  retryText: {
    color: Colors.white,
    fontWeight: "800",
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
});
