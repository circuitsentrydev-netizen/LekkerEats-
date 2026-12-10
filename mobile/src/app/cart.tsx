
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Alert } from "react-native";
import {
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import Colors from "../constants/colors";
import { useCart } from "../context/CartContext";

export default function CartScreen() {
  const {
    items,
    addItem,
    decreaseItem,
    removeItem,
    clearCart,
    subtotal,
    totalItems,
  } = useCart();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons
            name="arrow-back"
            size={23}
            color={Colors.text}
          />
        </TouchableOpacity>

        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>My Cart</Text>
          <Text style={styles.headerSubtitle}>
            {totalItems} {totalItems === 1 ? "item" : "items"}
          </Text>
        </View>
        {items.length > 0 && (
          <TouchableOpacity
            style={styles.clearCartButton}
            onPress={() => Alert.alert("Clear cart?", "Remove all items from your cart?", [
              { text: "Cancel", style: "cancel" },
              { text: "Clear cart", style: "destructive", onPress: clearCart },
            ])}
          >
            <Text style={styles.clearCartText}>Clear</Text>
          </TouchableOpacity>
        )}
      </View>

      {items.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIcon}>
            <Ionicons
              name="cart-outline"
              size={55}
              color={Colors.primary}
            />
          </View>

          <Text style={styles.emptyTitle}>
            Your cart is empty
          </Text>

          <Text style={styles.emptyDescription}>
            Looks like you haven't added anything delicious
            to your cart yet.
          </Text>

          <TouchableOpacity
            style={styles.shopButton}
            onPress={() => router.replace("/home")}
          >
            <Text style={styles.shopButtonText}>
              Explore menu
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.cartList}
          >
            {items.map((item) => (
              <View key={item.cartKey} style={styles.cartItem}>
                {item.image_url ? (
                  <Image
                    source={{ uri: item.image_url }}
                    style={styles.itemImage}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.itemPlaceholder}>
                    <Ionicons
                      name="fast-food-outline"
                      size={32}
                      color={Colors.primary}
                    />
                  </View>
                )}

                <View style={styles.itemDetails}>
                  <Text
                    style={styles.itemName}
                    numberOfLines={1}
                  >
                    {item.name}
                  </Text>

                  <Text style={styles.itemPrice}>
                    R{(Number(item.price) + item.selectedExtras.reduce((sum, extra) => sum + Number(extra.price), 0)).toFixed(2)}
                  </Text>

                  <View style={styles.quantityContainer}>
                    <TouchableOpacity
                      style={styles.quantityButton}
                      onPress={() => decreaseItem(item.cartKey)}
                    >
                      <Ionicons
                        name="remove"
                        size={18}
                        color={Colors.primary}
                      />
                    </TouchableOpacity>

                    <Text style={styles.quantity}>
                      {item.quantity}
                    </Text>

                    <TouchableOpacity
                      style={styles.quantityButton}
                      onPress={() => addItem(item, item.customization, item.selectedExtras, item.removedIngredients)}
                    >
                      <Ionicons
                        name="add"
                        size={18}
                        color={Colors.primary}
                      />
                    </TouchableOpacity>
                  </View>
                  {item.selectedExtras.length > 0 ? <Text style={styles.customizationText} numberOfLines={2}>Extras: {item.selectedExtras.map((extra) => extra.name).join(", ")}</Text> : null}
                  {item.removedIngredients.length > 0 ? <Text style={styles.customizationText} numberOfLines={2}>Removed: {item.removedIngredients.join(", ")}</Text> : null}
                  {item.customization ? <Text style={styles.customizationText} numberOfLines={3}>{item.customization}</Text> : null}
                  <TouchableOpacity
                    style={styles.editItemButton}
                    onPress={() => router.push({
                      pathname: "/menu-item/[foodItemId]",
                      params: {
                        foodItemId: item.id,
                        cartKey: item.cartKey,
                        quantity: String(item.quantity),
                        customization: item.customization,
                        selectedExtras: JSON.stringify(item.selectedExtras.map((extra) => extra.id)),
                        removedIngredients: JSON.stringify(item.removedIngredients),
                      },
                    })}
                  >
                    <Text style={styles.editItemText}>Edit item</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.itemRight}>
                  <Text style={styles.lineTotal}>
                    R
                    {(
                      (Number(item.price) + item.selectedExtras.reduce((sum, extra) => sum + Number(extra.price), 0)) * item.quantity
                    ).toFixed(2)}
                  </Text>

                  <TouchableOpacity
                    onPress={() => removeItem(item.cartKey)}
                    style={styles.removeButton}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={19}
                      color={Colors.error}
                    />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>

          <View style={styles.summary}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>
                Subtotal
              </Text>

              <Text style={styles.summaryValue}>
                R{subtotal.toFixed(2)}
              </Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>
                Delivery fee
              </Text>

              <Text style={styles.summaryValue}>
                R0.00
              </Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.summaryRow}>
              <Text style={styles.totalLabel}>
                Total
              </Text>

              <Text style={styles.totalValue}>
                R{subtotal.toFixed(2)}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.checkoutButton}
              onPress={() => router.push("/checkout")}
            >
              <Text style={styles.checkoutText}>
                Proceed to checkout
              </Text>

              <Ionicons
                name="arrow-forward"
                size={20}
                color={Colors.white}
              />
            </TouchableOpacity>

            <Text style={styles.checkoutNote}>
              Review your delivery address and place your order.
            </Text>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 55,
    marginBottom: 25,
  },
  backButton: {
    width: 45,
    height: 45,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitleContainer: {
    marginLeft: 15,
    flex: 1,
  },
  clearCartButton: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10, backgroundColor: "#FFE5E5" },
  clearCartText: { color: Colors.error, fontSize: 12, fontWeight: "800" },
  headerTitle: {
    fontSize: 25,
    fontWeight: "900",
    color: Colors.text,
  },
  headerSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 3,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  emptyIcon: {
    width: 105,
    height: 105,
    borderRadius: 32,
    backgroundColor: "#FFE5E5",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: "900",
    color: Colors.text,
    marginTop: 22,
  },
  emptyDescription: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
    marginTop: 10,
  },
  shopButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 28,
    paddingVertical: 15,
    borderRadius: 15,
    marginTop: 25,
  },
  shopButtonText: {
    color: Colors.white,
    fontWeight: "800",
    fontSize: 15,
  },
  cartList: {
    paddingBottom: 20,
  },
  cartItem: {
    flexDirection: "row",
    backgroundColor: Colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    marginBottom: 14,
    alignItems: "center",
  },
  itemImage: {
    width: 78,
    height: 78,
    borderRadius: 13,
    backgroundColor: "#F4EDE7",
  },
  itemPlaceholder: {
    width: 78,
    height: 78,
    borderRadius: 13,
    backgroundColor: "#FFE5E5",
    alignItems: "center",
    justifyContent: "center",
  },
  itemDetails: {
    flex: 1,
    marginLeft: 12,
  },
  itemName: {
    fontSize: 14,
    fontWeight: "800",
    color: Colors.text,
  },
  itemPrice: {
    color: Colors.primary,
    fontWeight: "800",
    marginTop: 5,
  },
  quantityContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
    gap: 12,
  },
  quantityButton: {
    width: 27,
    height: 27,
    borderRadius: 9,
    backgroundColor: "#FFE5E5",
    alignItems: "center",
    justifyContent: "center",
  },
  quantity: {
    fontSize: 14,
    fontWeight: "800",
    color: Colors.text,
  },
  itemRight: {
    alignItems: "flex-end",
    justifyContent: "space-between",
    alignSelf: "stretch",
  },
  lineTotal: {
    fontSize: 13,
    fontWeight: "900",
    color: Colors.text,
  },
  removeButton: {
    padding: 7,
    marginTop: 15,
  },
  summary: {
    backgroundColor: Colors.surface,
    padding: 18,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 20,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 13,
  },
  summaryLabel: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  summaryValue: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: "700",
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 5,
  },
  totalLabel: {
    fontSize: 17,
    fontWeight: "900",
    color: Colors.text,
  },
  totalValue: {
    fontSize: 19,
    fontWeight: "900",
    color: Colors.primary,
  },
  checkoutButton: {
    backgroundColor: Colors.primary,
    padding: 16,
    borderRadius: 15,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    marginTop: 10,
  },
  checkoutText: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: "800",
  },
  checkoutNote: {
    textAlign: "center",
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 12,
  },
});
