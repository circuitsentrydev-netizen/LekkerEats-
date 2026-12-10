
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Colors from "../constants/colors";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";

type ProfileUser = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  role: string;
  address?: string | null;
};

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
  total: number | string;
  created_at: string;
  items: OrderItem[];
};

export default function ProfileScreen() {
  const {
    user,
    token,
    loading: authLoading,
    updateUser,
    logout,
  } = useAuth();

  const [profile, setProfile] = useState<ProfileUser | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingPage, setLoadingPage] = useState(true);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  useEffect(() => {
    if (authLoading) return;

    if (!token || !user) {
      setLoadingPage(false);
      router.replace("/login");
      return;
    }

    loadProfile();
  }, [authLoading, token, user?.id]);

  async function clearInvalidSession() {
    try {
      await logout();
    } finally {
      router.replace("/login");
    }
  }

  function isAuthError(error: unknown) {
    const message =
      error instanceof Error ? error.message : String(error);

    return /invalid|expired|unauthorized|access denied|malformed token|missing token/i.test(
      message
    );
  }

  async function loadProfile() {
    if (!token) {
      await clearInvalidSession();
      return;
    }

    setLoadingPage(true);

    try {
      const response = await apiRequest<{
        success: boolean;
        user: ProfileUser;
      }>("/auth/profile", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const loadedUser = response.user;

      if (!loadedUser) {
        throw new Error("The server did not return profile details.");
      }

      setProfile(loadedUser);
      setFirstName(loadedUser.first_name || "");
      setLastName(loadedUser.last_name || "");
      setEmail(loadedUser.email || "");
      setPhone(loadedUser.phone || "");
      setAddress(loadedUser.address || "");

      try {
        const ordersResponse = await apiRequest<{
          success: boolean;
          data: Order[];
        }>("/orders/my-orders", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        setOrders(
          Array.isArray(ordersResponse.data)
            ? ordersResponse.data
            : []
        );
      } catch (orderError) {
        if (isAuthError(orderError)) {
          await clearInvalidSession();
          return;
        }

        setOrders([]);
      }
    } catch (error) {
      if (isAuthError(error)) {
        await clearInvalidSession();
        return;
      }

      Alert.alert(
        "Unable to load profile",
        error instanceof Error
          ? error.message
          : "Please try again."
      );

      setProfile(null);
    } finally {
      setLoadingPage(false);
    }
  }

  async function saveProfile() {
    if (!token) {
      await clearInvalidSession();
      return;
    }

    if (
      firstName.trim().length < 2 ||
      lastName.trim().length < 2
    ) {
      Alert.alert(
        "Check your name",
        "First and last name must contain at least 2 characters."
      );
      return;
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      Alert.alert(
        "Check your email",
        "Enter a valid email address."
      );
      return;
    }

    setSaving(true);

    try {
      const response = await apiRequest<{
        success: boolean;
        message: string;
        user: ProfileUser;
      }>("/auth/profile", {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          address: address.trim(),
        }),
      });

      setProfile(response.user);
      await updateUser(response.user);
      setEditing(false);

      Alert.alert(
        "Profile saved",
        "Your profile details have been updated."
      );
    } catch (error) {
      if (isAuthError(error)) {
        await clearInvalidSession();
        return;
      }

      Alert.alert(
        "Could not save profile",
        error instanceof Error
          ? error.message
          : "Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  function cancelEditing() {
    if (profile) {
      setFirstName(profile.first_name || "");
      setLastName(profile.last_name || "");
      setEmail(profile.email || "");
      setPhone(profile.phone || "");
      setAddress(profile.address || "");
    }

    setEditing(false);
  }

  function handleLogout() {
    Alert.alert("Log out", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log out",
        style: "destructive",
        onPress: async () => {
          await clearInvalidSession();
        },
      },
    ]);
  }

  if (authLoading || loadingPage) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>
          Loading your profile...
        </Text>
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={styles.loadingContainer}>
        <Ionicons
          name="person-circle-outline"
          size={58}
          color={Colors.primary}
        />

        <Text style={styles.emptyTitle}>
          Profile unavailable
        </Text>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={loadProfile}
        >
          <Text style={styles.primaryButtonText}>
            Try again
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
        >
          <Ionicons
            name="log-out-outline"
            size={20}
            color={Colors.error}
          />
          <Text style={styles.logoutText}>Log out</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const fullName =
    `${profile.first_name} ${profile.last_name}`.trim();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons
            name="arrow-back"
            size={22}
            color={Colors.text}
          />
        </TouchableOpacity>

        <View>
          <Text style={styles.headerTitle}>My Profile</Text>
          <Text style={styles.headerSubtitle}>
            Your account and orders
          </Text>
        </View>
      </View>

      <View style={styles.profileBanner}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(profile.first_name?.[0] || "U").toUpperCase()}
            {(profile.last_name?.[0] || "").toUpperCase()}
          </Text>
        </View>

        <View style={styles.bannerDetails}>
          <Text style={styles.bannerName}>
            {fullName || "LekkerEats customer"}
          </Text>

          <Text style={styles.bannerEmail}>
            {profile.email}
          </Text>

          <View style={styles.memberTag}>
            <Ionicons
              name="shield-checkmark"
              size={13}
              color={Colors.success}
            />

            <Text style={styles.memberTagText}>
              {profile.role === "admin"
                ? "Administrator account"
                : "Customer account"}
            </Text>
          </View>
        </View>
      </View>

      {profile.role === "admin" && (
        <TouchableOpacity
          style={styles.adminCard}
          onPress={() => router.push("/admin")}
        >
          <View style={styles.adminIcon}>
            <Ionicons
              name="shield-checkmark-outline"
              size={25}
              color={Colors.primary}
            />
          </View>

          <View style={styles.adminInfo}>
            <Text style={styles.adminTitle}>
              Admin Dashboard
            </Text>

            <Text style={styles.adminDescription}>
              Manage categories, menu items and customer orders.
            </Text>
          </View>

          <Ionicons
            name="chevron-forward"
            size={20}
            color={Colors.textSecondary}
          />
        </TouchableOpacity>
      )}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          Personal details
        </Text>

        {!editing && (
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => setEditing(true)}
          >
            <Ionicons
              name="create-outline"
              size={17}
              color={Colors.primary}
            />
            <Text style={styles.editButtonText}>Edit</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.card}>
        <ProfileField
          label="First name"
          value={firstName}
          editing={editing}
          onChange={setFirstName}
        />

        <ProfileField
          label="Last name"
          value={lastName}
          editing={editing}
          onChange={setLastName}
        />

        <ProfileField
          label="Email address"
          value={email}
          editing={editing}
          onChange={setEmail}
          keyboardType="email-address"
        />

        <ProfileField
          label="Contact number"
          value={phone}
          editing={editing}
          onChange={setPhone}
          keyboardType="phone-pad"
        />

        <ProfileField
          label="Delivery address"
          value={address}
          editing={editing}
          onChange={setAddress}
          multiline
        />

        {editing && (
          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={cancelEditing}
              disabled={saving}
            >
              <Text style={styles.cancelButtonText}>
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={saveProfile}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color={Colors.white} />
              ) : (
                <Text style={styles.primaryButtonText}>
                  Save changes
                </Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View style={styles.ordersHeading}>
        <View>
          <Text style={styles.sectionTitle}>My orders</Text>
          <Text style={styles.ordersSubtitle}>
            Your recent order history
          </Text>
        </View>

        <View style={styles.orderCount}>
          <Text style={styles.orderCountText}>
            {orders.length}
          </Text>
        </View>
      </View>

      {orders.length === 0 ? (
        <View style={styles.emptyOrders}>
          <Ionicons
            name="receipt-outline"
            size={42}
            color={Colors.primary}
          />

          <Text style={styles.emptyTitle}>
            No orders yet
          </Text>

          <Text style={styles.emptyDescription}>
            Your orders will appear here after you place one.
          </Text>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.replace("/home")}
          >
            <Text style={styles.primaryButtonText}>
              Explore menu
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        orders.map((order) => (
          <View style={styles.orderCard} key={order.id}>
            <View style={styles.orderTop}>
              <View>
                <Text style={styles.orderNumber}>
                  Order #{order.order_number}
                </Text>

                <Text style={styles.orderDate}>
                  {new Date(order.created_at).toLocaleDateString(
                    "en-ZA",
                    {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    }
                  )}
                </Text>
              </View>

              <View style={styles.statusPill}>
                <Text style={styles.statusText}>
                  {(order.status || "pending").replace(
                    /_/g,
                    " "
                  )}
                </Text>
              </View>
            </View>

            {(order.items || []).map((item, index) => (
              <Text
                style={styles.orderItem}
                key={`${order.id}-${index}`}
              >
                {item.quantity} × {item.item_name}
              </Text>
            ))}

            <TouchableOpacity
              style={styles.trackOrderButton}
              activeOpacity={0.82}
              onPress={() => router.push(`/order-tracking/${encodeURIComponent(order.id)}` as any)}
            >
              <Ionicons name="map-outline" size={18} color={Colors.white} />
              <Text style={styles.trackOrderButtonText}>Track order progress</Text>
              <Ionicons name="chevron-forward" size={17} color={Colors.white} />
            </TouchableOpacity>

            <View style={styles.orderBottom}>
              <Text style={styles.paymentStatus}>
                Payment:{" "}
                {(order.payment_status || "pending").replace(
                  /_/g,
                  " "
                )}
              </Text>

              <Text style={styles.orderTotal}>
                R{Number(order.total).toFixed(2)}
              </Text>
            </View>
          </View>
        ))
      )}

      <TouchableOpacity
        style={styles.logoutButton}
        onPress={handleLogout}
      >
        <Ionicons
          name="log-out-outline"
          size={20}
          color={Colors.error}
        />

        <Text style={styles.logoutText}>Log out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function ProfileField({
  label,
  value,
  editing,
  onChange,
  keyboardType,
  multiline,
}: {
  label: string;
  value: string;
  editing: boolean;
  onChange: (value: string) => void;
  keyboardType?: "default" | "email-address" | "phone-pad";
  multiline?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>

      {editing ? (
        <TextInput
          style={[
            styles.fieldInput,
            multiline && styles.multilineInput,
          ]}
          value={value}
          onChangeText={onChange}
          keyboardType={keyboardType || "default"}
          autoCapitalize={
            keyboardType === "email-address" ? "none" : "words"
          }
          multiline={multiline}
          textAlignVertical={multiline ? "top" : "center"}
          placeholder={label}
          placeholderTextColor={Colors.textSecondary}
        />
      ) : (
        <Text style={styles.fieldValue}>
          {value.trim() || "Not provided"}
        </Text>
      )}
    </View>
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
  loadingContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 20,
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 24,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    color: Colors.text,
    fontSize: 25,
    fontWeight: "900",
  },
  headerSubtitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: 3,
  },
  profileBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 17,
    marginBottom: 20,
  },
  avatar: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: Colors.white,
    fontSize: 22,
    fontWeight: "900",
  },
  bannerDetails: {
    flex: 1,
    marginLeft: 14,
  },
  bannerName: {
    color: Colors.text,
    fontSize: 17,
    fontWeight: "900",
  },
  bannerEmail: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  memberTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 7,
  },
  memberTagText: {
    color: Colors.success,
    fontSize: 11,
    fontWeight: "700",
  },
  adminCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 15,
    marginBottom: 25,
  },
  adminIcon: {
    width: 46,
    height: 46,
    borderRadius: 13,
    backgroundColor: "#FFF0E2",
    alignItems: "center",
    justifyContent: "center",
  },
  adminInfo: {
    flex: 1,
    marginHorizontal: 12,
  },
  adminTitle: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: "900",
  },
  adminDescription: {
    color: Colors.textSecondary,
    fontSize: 11,
    marginTop: 4,
    lineHeight: 16,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: 19,
    fontWeight: "900",
  },
  editButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: "#FFF0F0",
  },
  editButtonText: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: "800",
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 16,
    paddingVertical: 4,
    marginBottom: 25,
  },
  field: {
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  fieldLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 7,
  },
  fieldValue: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: "600",
  },
  fieldInput: {
    minHeight: 42,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
    paddingHorizontal: 12,
    color: Colors.text,
    fontSize: 14,
  },
  multilineInput: {
    minHeight: 78,
    paddingTop: 10,
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    paddingVertical: 15,
  },
  cancelButton: {
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: "#F1F1F1",
  },
  cancelButtonText: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: "800",
  },
  primaryButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonText: {
    color: Colors.white,
    fontSize: 13,
    fontWeight: "800",
  },
  ordersHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  ordersSubtitle: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  orderCount: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: "#FFF0F0",
    alignItems: "center",
    justifyContent: "center",
  },
  orderCountText: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: "900",
  },
  emptyOrders: {
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 25,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyTitle: {
    color: Colors.text,
    fontSize: 17,
    fontWeight: "900",
    marginTop: 12,
  },
  emptyDescription: {
    color: Colors.textSecondary,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
    marginTop: 7,
    marginBottom: 15,
  },
  orderCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 15,
    marginBottom: 12,
  },
  orderTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  orderNumber: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: "900",
  },
  orderDate: {
    color: Colors.textSecondary,
    fontSize: 11,
    marginTop: 4,
  },
  statusPill: {
    backgroundColor: "#FFF0F0",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
  },
  statusText: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: "800",
    textTransform: "capitalize",
  },
  orderItem: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginBottom: 5,
  },
  trackOrderButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 12,
    marginTop: 10,
  },
  trackOrderButtonText: { color: Colors.white, fontSize: 12, fontWeight: "900", flex: 1 },
  orderBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 11,
    marginTop: 6,
  },
  paymentStatus: {
    color: Colors.textSecondary,
    fontSize: 11,
    textTransform: "capitalize",
  },
  orderTotal: {
    color: Colors.primary,
    fontSize: 16,
    fontWeight: "900",
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#F4CACA",
    borderRadius: 15,
    padding: 15,
    marginTop: 18,
  },
  logoutText: {
    color: Colors.error,
    fontSize: 14,
    fontWeight: "800",
  },
});
