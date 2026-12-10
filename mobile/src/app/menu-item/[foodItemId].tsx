import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import Colors from "../../constants/colors";
import { FoodItem, useCart } from "../../context/CartContext";
import { apiRequest } from "../../lib/api";

export default function MenuItemScreen() {
  const { foodItemId, cartKey, quantity: editQuantity, customization: editCustomization } = useLocalSearchParams<{ foodItemId: string; cartKey?: string; quantity?: string; customization?: string }>();
  const { addItem, updateItem } = useCart();
  const [item, setItem] = useState<FoodItem | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [customization, setCustomization] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadItem() {
      try {
        const response = await apiRequest<{ success: boolean; data: FoodItem[] }>("/menu/items");
        setItem((response.data || []).find((food) => food.id === foodItemId) || null);
        if (cartKey) {
          setQuantity(Math.max(1, Number(editQuantity) || 1));
          setCustomization(editCustomization || "");
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Unable to load this menu item.");
      } finally {
        setLoading(false);
      }
    }
    void loadItem();
  }, [foodItemId, cartKey, editQuantity, editCustomization]);

  function addToCart() {
    if (!item) return;
    if (cartKey) {
      updateItem(cartKey, item, quantity, customization);
    } else {
      for (let count = 0; count < quantity; count += 1) addItem(item, customization);
    }
    router.replace("/cart");
  }

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={Colors.primary} /><Text style={styles.message}>Loading item...</Text></View>;
  }

  if (!item || error) {
    return <View style={styles.center}><Text style={styles.title}>{error || "Menu item not found"}</Text><TouchableOpacity style={styles.button} onPress={() => router.back()}><Text style={styles.buttonText}>Go back</Text></TouchableOpacity></View>;
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <TouchableOpacity style={styles.back} onPress={() => router.back()}><Ionicons name="arrow-back" size={22} color={Colors.text} /><Text style={styles.backText}>Menu</Text></TouchableOpacity>
      {item.image_url ? <Image source={{ uri: item.image_url }} style={styles.image} resizeMode="cover" /> : <View style={styles.placeholder}><Ionicons name="fast-food-outline" size={70} color={Colors.primary} /></View>}
      {item.is_popular && <Text style={styles.popular}>Popular choice</Text>}
      <Text style={styles.title}>{item.name}</Text>
      <Text style={styles.price}>R{Number(item.price).toFixed(2)}</Text>
      <Text style={styles.description}>{item.description || "Freshly prepared and delicious."}</Text>\n      <Text style={styles.customizationLabel}>Ingredient changes or special requests (optional)</Text>\n      <TextInput value={customization} onChangeText={setCustomization} placeholder="E.g. no onions, sauce on the side" placeholderTextColor={Colors.textSecondary} multiline maxLength={500} textAlignVertical="top" style={styles.customizationInput} />
      <View style={styles.quantityRow}>
        <Text style={styles.quantityLabel}>Quantity</Text>
        <View style={styles.quantityControls}>
          <TouchableOpacity style={styles.quantityButton} disabled={quantity === 1} onPress={() => setQuantity((value) => Math.max(1, value - 1))}><Ionicons name="remove" size={20} color={Colors.primary} /></TouchableOpacity>
          <Text style={styles.quantity}>{quantity}</Text>
          <TouchableOpacity style={styles.quantityButton} onPress={() => setQuantity((value) => Math.min(20, value + 1))}><Ionicons name="add" size={20} color={Colors.primary} /></TouchableOpacity>
        </View>
      </View>
      <TouchableOpacity style={styles.button} onPress={addToCart}><Text style={styles.buttonText}>{cartKey ? "Save changes" : "Add to cart"} · R{(Number(item.price) * quantity).toFixed(2)}</Text><Ionicons name="cart-outline" size={20} color={Colors.white} /></TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, paddingTop: 52, paddingBottom: 35 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: Colors.background, padding: 24 },
  message: { color: Colors.textSecondary, marginTop: 12 },
  back: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 20 },
  backText: { color: Colors.primary, fontWeight: "800" },
  image: { width: "100%", height: 260, borderRadius: 22, backgroundColor: "#F4EDE7" },
  placeholder: { height: 260, borderRadius: 22, backgroundColor: "#FFE5E5", alignItems: "center", justifyContent: "center" },
  popular: { color: Colors.secondary, fontWeight: "800", marginTop: 18, fontSize: 12 },
  title: { color: Colors.text, fontSize: 27, fontWeight: "900", marginTop: 18 },
  price: { color: Colors.primary, fontSize: 22, fontWeight: "900", marginTop: 8 },
  description: { color: Colors.textSecondary, fontSize: 15, lineHeight: 23, marginTop: 14 },
  customizationLabel: { color: Colors.text, fontSize: 14, fontWeight: "800", marginTop: 22, marginBottom: 8 },\n  customizationInput: { minHeight: 90, borderWidth: 1, borderColor: Colors.border, borderRadius: 14, backgroundColor: Colors.surface, padding: 12, color: Colors.text, fontSize: 14 },\n  quantityRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: Colors.surface, borderRadius: 16, padding: 16, marginTop: 25, borderWidth: 1, borderColor: Colors.border },
  quantityLabel: { color: Colors.text, fontSize: 15, fontWeight: "800" },
  quantityControls: { flexDirection: "row", alignItems: "center", gap: 18 },
  quantityButton: { width: 36, height: 36, borderRadius: 11, backgroundColor: "#FFE5E5", alignItems: "center", justifyContent: "center" },
  quantity: { color: Colors.text, fontSize: 16, fontWeight: "900" },
  button: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 10, backgroundColor: Colors.primary, borderRadius: 15, padding: 17, marginTop: 18 },
  buttonText: { color: Colors.white, fontSize: 15, fontWeight: "900" },
});
