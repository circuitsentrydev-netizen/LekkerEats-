
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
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
import { useCart } from "../context/CartContext";
import { apiRequest } from "../lib/api";
import { initializePayment, verifyPayment } from "../lib/payments";

type PaymentMethod = "cash" | "eft";

type CreatedOrder = {
  id: string;
  order_number: number | string;
  status: string;
  payment_status: string;
  total: number | string;
};

export default function CheckoutScreen() {
  const { user, token, loading: authLoading } = useAuth();
  const { items, subtotal, clearCart } = useCart();

  const [address, setAddress] = useState(user?.address || "");
  const [note, setNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [placingOrder, setPlacingOrder] = useState(false);

  useEffect(() => {
    if (authLoading) return;

    if (!token || !user) {
      router.replace("/login");
    }
  }, [authLoading, token, user?.id]);

  useEffect(() => {
    if (user?.address && !address) {
      setAddress(user.address);
    }
  }, [user?.address]);

  async function placeOrder() {
    if (placingOrder) return;

    if (!token || !user) {
      router.replace("/login");
      return;
    }

    if (items.length === 0) {
      Alert.alert(
        "Your cart is empty",
        "Add items to your cart before checking out."
      );
      router.replace("/home");
      return;
    }

    if (address.trim().length < 5) {
      Alert.alert(
        "Delivery address required",
        "Enter a complete delivery address."
      );
      return;
    }

    setPlacingOrder(true);

    try {
      const response = await apiRequest<{
        success: boolean;
        message: string;
        data: CreatedOrder;
      }>("/orders", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          items: items.map((item) => ({
            foodItemId: item.id,
            quantity: item.quantity,
          })),
          paymentMethod,
          deliveryAddress: address.trim(),
          customerNote: note.trim() || undefined,
        }),
      });

      const order = response.data;

      if (!response.success || !order?.id || !order?.order_number) {
        throw new Error(response.message || "The order was not confirmed.");
      }

      if (paymentMethod === "cash") {
        clearCart();

        Alert.alert(
          "Order placed!",
          `Your order #${order.order_number} has been placed. Pay when it arrives.`,
          [
            {
              text: "View my orders",
              onPress: () => router.replace("/orders"),
            },
          ]
        );

        return;
      }

      const payment = await initializePayment(token, order.id);

      const callbackUrl = "lekkereats://payment-return";

      const browserResult = await WebBrowser.openAuthSessionAsync(
        payment.authorizationUrl,
        callbackUrl
      );

      if (browserResult.type !== "success") {
        Alert.alert(
          "Payment checkout closed",
          "Your order was created but payment is not yet confirmed. You can retry payment from My Orders.",
          [
            {
              text: "View my orders",
              onPress: () => router.replace("/orders"),
            },
          ]
        );

        return;
      }

      const returnedUrl = browserResult.url;

      const returnedReference = returnedUrl
        ? new URL(returnedUrl).searchParams.get("reference")
        : null;

      const reference = returnedReference || payment.reference;

      const verification = await verifyPayment(token, reference);

      if (verification.status !== "paid") {
        throw new Error("Paystack did not confirm the payment.");
      }

      clearCart();

      Alert.alert(
        "Payment successful!",
        `Order #${order.order_number} has been paid and saved.`,
        [
          {
            text: "View my orders",
            onPress: () => router.replace("/orders"),
          },
        ]
      );
    } catch (error) {
      Alert.alert(
        "Checkout could not be completed",
        error instanceof Error
          ? error.message
          : "Please try again. Your order may still be available in My Orders."
      );
    } finally {
      setPlacingOrder(false);
    }
  }

  if (authLoading || !user) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Preparing checkout...</Text>
      </View>
    );
  }

  if (items.length === 0) {
    return (
      <View style={styles.loading}>
        <Ionicons name="cart-outline" size={50} color={Colors.primary} />
        <Text style={styles.emptyTitle}>Your cart is empty</Text>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.replace("/home")}
        >
          <Text style={styles.primaryButtonText}>Explore menu</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>

        <View>
          <Text style={styles.title}>Checkout</Text>
          <Text style={styles.subtitle}>Confirm your order details</Text>
        </View>
      </View>

      <View style={styles.sectionHeading}>
        <Ionicons name="location-outline" size={20} color={Colors.primary} />
        <Text style={styles.sectionTitle}>Delivery address</Text>

        <TouchableOpacity onPress={() => router.push("/profile")}>
          <Text style={styles.editLink}>Edit profile</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.fieldLabel}>
          Deliver to {user.first_name} {user.last_name}
        </Text>

        <TextInput
          value={address}
          onChangeText={setAddress}
          placeholder="Street, suburb, city, postal code"
          placeholderTextColor={Colors.textSecondary}
          multiline
          textAlignVertical="top"
          style={styles.addressInput}
        />
      </View>

      <View style={styles.sectionHeading}>
        <Ionicons name="wallet-outline" size={20} color={Colors.primary} />
        <Text style={styles.sectionTitle}>Payment method</Text>
      </View>

      <View style={styles.card}>
        <PaymentOption
          title="Cash on delivery"
          description="Pay when your order arrives"
          icon="cash-outline"
          selected={paymentMethod === "cash"}
          onPress={() => setPaymentMethod("cash")}
        />

        <View style={styles.optionDivider} />

        <PaymentOption
          title="EFT / Pay online"
          description="Secure checkout powered by Paystack"
          icon="card-outline"
          selected={paymentMethod === "eft"}
          onPress={() => setPaymentMethod("eft")}
        />

        <Text style={styles.paymentNotice}>
          Online payments are verified by the LekkerEats backend before being
          marked as paid.
        </Text>
      </View>

      <View style={styles.sectionHeading}>
        <Ionicons name="receipt-outline" size={20} color={Colors.primary} />
        <Text style={styles.sectionTitle}>Order summary</Text>
      </View>

      <View style={styles.card}>
        {items.map((item) => (
          <View style={styles.itemRow} key={item.id}>
            <View style={styles.itemQuantity}>
              <Text style={styles.quantityText}>{item.quantity}×</Text>
            </View>

            <Text style={styles.itemName}>{item.name}</Text>

            <Text style={styles.itemTotal}>
              R{(Number(item.price) * item.quantity).toFixed(2)}
            </Text>
          </View>
        ))}

        <View style={styles.summaryDivider} />

        <SummaryRow label="Subtotal" value={`R${subtotal.toFixed(2)}`} />
        <SummaryRow label="Delivery fee" value="R0.00" />

        <View style={styles.summaryDivider} />

        <SummaryRow label="Total" value={`R${subtotal.toFixed(2)}`} total />
      </View>

      <Text style={styles.noteLabel}>Order note (optional)</Text>

      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder="Any instructions for your order?"
        placeholderTextColor={Colors.textSecondary}
        multiline
        textAlignVertical="top"
        style={styles.noteInput}
        maxLength={1000}
      />

      <TouchableOpacity
        style={[styles.placeButton, placingOrder && styles.disabledButton]}
        onPress={placeOrder}
        disabled={placingOrder}
      >
        {placingOrder ? (
          <ActivityIndicator color={Colors.white} />
        ) : (
          <>
            <Text style={styles.placeButtonText}>
              {paymentMethod === "cash"
                ? "Place order"
                : "Continue to Paystack"}{" "}
              · R{subtotal.toFixed(2)}
            </Text>

            <Ionicons name="arrow-forward" size={20} color={Colors.white} />
          </>
        )}
      </TouchableOpacity>

      <Text style={styles.secureNote}>
        Your order is saved securely to your account.
      </Text>
    </ScrollView>
  );
}

function PaymentOption({
  title,
  description,
  icon,
  selected,
  onPress,
}: {
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.paymentOption} onPress={onPress}>
      <View style={styles.paymentIcon}>
        <Ionicons name={icon} size={22} color={Colors.primary} />
      </View>

      <View style={styles.paymentDetails}>
        <Text style={styles.paymentTitle}>{title}</Text>
        <Text style={styles.paymentDescription}>{description}</Text>
      </View>

      <Ionicons
        name={selected ? "radio-button-on" : "radio-button-off"}
        size={22}
        color={selected ? Colors.primary : Colors.textSecondary}
      />
    </TouchableOpacity>
  );
}

function SummaryRow({
  label,
  value,
  total,
}: {
  label: string;
  value: string;
  total?: boolean;
}) {
  return (
    <View style={styles.summaryRow}>
      <Text style={total ? styles.totalLabel : styles.summaryLabel}>
        {label}
      </Text>

      <Text style={total ? styles.totalValue : styles.summaryValue}>
        {value}
      </Text>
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
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.background,
    gap: 14,
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  emptyTitle: {
    color: Colors.text,
    fontSize: 19,
    fontWeight: "900",
    marginBottom: 8,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 28,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    color: Colors.text,
    fontSize: 26,
    fontWeight: "900",
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: 3,
  },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
    marginTop: 4,
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: 17,
    fontWeight: "900",
    flex: 1,
  },
  editLink: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: "800",
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginBottom: 23,
  },
  fieldLabel: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 10,
  },
  addressInput: {
    minHeight: 76,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    backgroundColor: Colors.white,
    padding: 12,
    color: Colors.text,
    fontSize: 14,
  },
  paymentOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
  },
  paymentIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: "#FFE5E5",
    alignItems: "center",
    justifyContent: "center",
  },
  paymentDetails: {
    flex: 1,
  },
  paymentTitle: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: "800",
  },
  paymentDescription: {
    color: Colors.textSecondary,
    fontSize: 11,
    marginTop: 4,
  },
  optionDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 12,
  },
  paymentNotice: {
    color: Colors.textSecondary,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 13,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  itemQuantity: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: "#FFE5E5",
    alignItems: "center",
    justifyContent: "center",
  },
  quantityText: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: "900",
  },
  itemName: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: "700",
    flex: 1,
  },
  itemTotal: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: "800",
  },
  summaryDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 12,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  summaryLabel: {
    color: Colors.textSecondary,
    fontSize: 13,
  },
  summaryValue: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  totalLabel: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: "900",
  },
  totalValue: {
    color: Colors.primary,
    fontSize: 18,
    fontWeight: "900",
  },
  noteLabel: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 8,
  },
  noteInput: {
    minHeight: 80,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    padding: 12,
    color: Colors.text,
    marginBottom: 20,
  },
  placeButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: Colors.primary,
    borderRadius: 15,
    padding: 17,
  },
  disabledButton: {
    opacity: 0.7,
  },
  placeButtonText: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: "900",
  },
  primaryButton: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingHorizontal: 20,
    paddingVertical: 13,
  },
  primaryButtonText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: "800",
  },
  secureNote: {
    color: Colors.textSecondary,
    textAlign: "center",
    fontSize: 11,
    marginTop: 12,
  },
});
