
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Colors from "../constants/colors";
import { useAuth } from "../context/AuthContext";
import { FoodItem, useCart } from "../context/CartContext";
import { apiRequest } from "../lib/api";

type Category = {
  id: string;
  name: string;
  description?: string | null;
  image_url?: string | null;
  is_active: boolean;
};

type ApiResponse<T> = {
  success: boolean;
  data: T;
  message?: string;
};

export default function HomeScreen() {
  const { user } = useAuth();
  const { addItem, totalItems, subtotal } = useCart();

  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<FoodItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [addedItem, setAddedItem] = useState("");

  useEffect(() => {
    loadMenu();
  }, []);

  async function loadMenu() {
    setLoading(true);
    setError("");

    try {
      const [categoryResponse, itemResponse] = await Promise.all([
        apiRequest<ApiResponse<Category[]>>("/menu/categories"),
        apiRequest<ApiResponse<FoodItem[]>>("/menu/items"),
      ]);

      setCategories(categoryResponse.data || []);
      setMenuItems(itemResponse.data || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load the menu.");
    } finally {
      setLoading(false);
    }
  }

  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      const matchesCategory =
        selectedCategory === "All" || item.category_id === selectedCategory;

      const term = search.toLowerCase();
      const matchesSearch =
        item.name.toLowerCase().includes(term) ||
        (item.description || "").toLowerCase().includes(term);

      return matchesCategory && matchesSearch;
    });
  }, [menuItems, selectedCategory, search]);

  function handleAdd(item: FoodItem) {
    addItem(item);
    setAddedItem(item.id);

    setTimeout(() => setAddedItem(""), 1000);
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.greeting}>Good food, good mood!</Text>
            <Text style={styles.brand}>LekkerEats</Text>
            <Text style={styles.subtitle}>
              Hey {user?.first_name || "there"}, what are you craving?
            </Text>
          </View>

          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.profileButton}
              onPress={() => router.push(user ? "/profile" : "/login")}
            >
              <Ionicons name="person-circle-outline" size={25} color={Colors.primary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cartButton}
              onPress={() => router.push("/cart")}
            >
              <Ionicons name="cart-outline" size={25} color={Colors.primary} />
              {totalItems > 0 && (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>{totalItems}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.searchContainer}>
          <Ionicons name="search-outline" size={21} color={Colors.textSecondary} />
          <TextInput
            placeholder="Search delicious food..."
            placeholderTextColor={Colors.textSecondary}
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
          />
        </View>

        <View style={styles.promoCard}>
          <View style={styles.promoContent}>
            <Text style={styles.promoTag}>FRESH & DELICIOUS</Text>
            <Text style={styles.promoTitle}>Your next{"\n"}favourite meal</Text>
            <Text style={styles.promoDescription}>
              Discover something tasty today.
            </Text>
          </View>
          <Ionicons name="fast-food" size={65} color={Colors.white} />
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Categories</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryList}
        >
          <TouchableOpacity
            style={[styles.categoryButton, selectedCategory === "All" && styles.activeCategory]}
            onPress={() => setSelectedCategory("All")}
          >
            <Text style={[styles.categoryText, selectedCategory === "All" && styles.activeCategoryText]}>
              All
            </Text>
          </TouchableOpacity>

          {categories.map((category) => (
            <TouchableOpacity
              key={category.id}
              style={[
                styles.categoryButton,
                selectedCategory === category.id && styles.activeCategory,
              ]}
              onPress={() => setSelectedCategory(category.id)}
            >
              <Text
                style={[
                  styles.categoryText,
                  selectedCategory === category.id && styles.activeCategoryText,
                ]}
              >
                {category.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Our Menu</Text>
          <Text style={styles.menuSubtitle}>Freshly prepared for you</Text>
        </View>

        {loading ? (
          <View style={styles.statusContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.statusText}>Loading delicious meals...</Text>
          </View>
        ) : error ? (
          <View style={styles.statusContainer}>
            <Ionicons name="cloud-offline-outline" size={42} color={Colors.primary} />
            <Text style={styles.emptyTitle}>Unable to load menu</Text>
            <Text style={styles.emptyDescription}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={loadMenu}>
              <Text style={styles.retryText}>Try again</Text>
            </TouchableOpacity>
          </View>
        ) : filteredItems.length === 0 ? (
          <View style={styles.statusContainer}>
            <Ionicons name="restaurant-outline" size={42} color={Colors.primary} />
            <Text style={styles.emptyTitle}>No meals found</Text>
            <Text style={styles.emptyDescription}>
              Try another category or search term.
            </Text>
          </View>
        ) : (
          <View style={styles.menuGrid}>
            {filteredItems.map((item) => (
              <View key={item.id} style={styles.foodCard}>
                {item.image_url ? (
                  <Image source={{ uri: item.image_url }} style={styles.foodImage} resizeMode="cover" />
                ) : (
                  <View style={styles.imagePlaceholder}>
                    <Ionicons name="fast-food-outline" size={45} color={Colors.primary} />
                  </View>
                )}

                {item.is_popular && (
                  <View style={styles.popularBadge}>
                    <Text style={styles.popularText}>Popular</Text>
                  </View>
                )}

                <View style={styles.foodDetails}>
                  <Text style={styles.foodName} numberOfLines={1}>{item.name}</Text>
                  <Text style={styles.foodDescription} numberOfLines={2}>
                    {item.description || "Freshly prepared and delicious."}
                  </Text>

                  <TouchableOpacity
                    style={styles.viewItemButton}
                    onPress={() => router.push(`/menu-item/${item.id}`)}
                  >
                    <Text style={styles.viewItemText}>View Item</Text>
                    <Ionicons name="chevron-forward" size={15} color={Colors.primary} />
                  </TouchableOpacity>

                  <View style={styles.foodBottom}>
                    <Text style={styles.foodPrice}>R{Number(item.price).toFixed(2)}</Text>
                    <TouchableOpacity style={styles.addButton} onPress={() => handleAdd(item)}>
                      <Ionicons
                        name={addedItem === item.id ? "checkmark" : "add"}
                        size={22}
                        color="#FFFFFF"
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        <View style={styles.footer}>
          <Text style={styles.footerText}>Made with love at LekkerEats</Text>
        </View>
      </ScrollView>

      {totalItems > 0 && (
        <View style={styles.floatingCartContainer}>
          <TouchableOpacity
            style={styles.floatingCart}
            activeOpacity={0.9}
            onPress={() => router.push("/cart")}
          >
            <View style={styles.floatingCartCount}>
              <Text style={styles.floatingCartCountText}>{totalItems}</Text>
            </View>

            <View style={styles.floatingCartDetails}>
              <Text style={styles.floatingCartTitle}>View Cart</Text>
              <Text style={styles.floatingCartSubtitle}>
                {totalItems} {totalItems === 1 ? "item" : "items"} added
              </Text>
            </View>

            <Text style={styles.floatingCartPrice}>R{subtotal.toFixed(2)}</Text>
            <Ionicons name="chevron-forward" size={22} color={Colors.white} />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1, paddingHorizontal: 20 },
  scrollContent: { paddingBottom: 120 },
  header: {
    marginTop: 55,
    marginBottom: 24,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerText: { flex: 1, paddingRight: 8 },
  greeting: { fontSize: 13, color: Colors.textSecondary },
  brand: { fontSize: 32, fontWeight: "800", color: Colors.primary, marginTop: 4 },
  subtitle: { fontSize: 15, color: Colors.text, marginTop: 5 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 10 },
  profileButton: {
    width: 48, height: 48, borderRadius: 16, backgroundColor: Colors.surface,
    alignItems: "center", justifyContent: "center",
  },
  cartButton: {
    width: 48, height: 48, borderRadius: 16, backgroundColor: Colors.surface,
    alignItems: "center", justifyContent: "center",
  },
  cartBadge: {
    position: "absolute", top: -5, right: -5, backgroundColor: Colors.secondary,
    minWidth: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center",
  },
  cartBadgeText: { color: Colors.white, fontSize: 11, fontWeight: "800" },
  searchContainer: {
    height: 54, borderRadius: 16, backgroundColor: Colors.surface,
    flexDirection: "row", alignItems: "center", paddingHorizontal: 15,
    marginBottom: 24, borderWidth: 1, borderColor: Colors.border,
  },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 14, color: Colors.text },
  promoCard: {
    backgroundColor: Colors.primary, borderRadius: 24, padding: 22,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    marginBottom: 28,
  },
  promoContent: { flex: 1 },
  promoTag: { color: Colors.accent, fontSize: 11, fontWeight: "800", letterSpacing: 1 },
  promoTitle: { color: Colors.white, fontSize: 25, fontWeight: "800", marginTop: 10 },
  promoDescription: { color: Colors.white, fontSize: 12, marginTop: 8 },
  sectionHeader: { marginBottom: 14 },
  sectionTitle: { fontSize: 21, fontWeight: "800", color: Colors.text },
  categoryList: { gap: 10, paddingBottom: 25 },
  categoryButton: {
    paddingHorizontal: 18, paddingVertical: 11, borderRadius: 14,
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
  },
  activeCategory: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  categoryText: { fontSize: 13, fontWeight: "600", color: Colors.text },
  activeCategoryText: { color: Colors.white },
  menuSubtitle: { fontSize: 13, color: Colors.textSecondary, marginTop: 5 },
  statusContainer: {
    alignItems: "center", backgroundColor: Colors.surface, padding: 28,
    borderRadius: 22, marginTop: 8,
  },
  statusText: { marginTop: 12, color: Colors.textSecondary },
  emptyTitle: { fontSize: 17, fontWeight: "800", color: Colors.text, marginTop: 16, textAlign: "center" },
  emptyDescription: { fontSize: 13, color: Colors.textSecondary, textAlign: "center", lineHeight: 20, marginTop: 8 },
  retryButton: { marginTop: 18, backgroundColor: Colors.primary, paddingHorizontal: 22, paddingVertical: 12, borderRadius: 12 },
  retryText: { color: Colors.white, fontWeight: "800" },
  menuGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 16 },
  foodCard: {
    width: "48%", borderRadius: 18, backgroundColor: Colors.surface,
    borderWidth: 1, borderColor: Colors.border, overflow: "hidden",
  },
  foodImage: { width: "100%", height: 125, backgroundColor: "#F4EDE7" },
  imagePlaceholder: {
    width: "100%", height: 125, backgroundColor: "#FFE5E5",
    alignItems: "center", justifyContent: "center",
  },
  popularBadge: { position: "absolute", top: 10, left: 10, backgroundColor: Colors.secondary, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8 },
  popularText: { fontSize: 10, fontWeight: "800", color: Colors.white },
  foodDetails: { padding: 12 },
  foodName: { fontSize: 15, fontWeight: "800", color: Colors.text },
  foodDescription: { fontSize: 11, color: Colors.textSecondary, marginTop: 6, lineHeight: 16, minHeight: 32 },
  viewItemButton: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 10, paddingVertical: 5 },
  viewItemText: { color: Colors.primary, fontSize: 12, fontWeight: "800" },
  foodBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 6 },
  foodPrice: { fontSize: 15, fontWeight: "900", color: Colors.primary },
  addButton: { width: 34, height: 34, borderRadius: 11, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center" },
  footer: { alignItems: "center", paddingVertical: 30 },
  footerText: { fontSize: 12, color: Colors.textSecondary },
  floatingCartContainer: {
    position: "absolute", left: 16, right: 16, bottom: 16,
    paddingBottom: 4,
  },
  floatingCart: {
    minHeight: 68, backgroundColor: Colors.primary, borderRadius: 18,
    flexDirection: "row", alignItems: "center", paddingHorizontal: 16,
    gap: 12, elevation: 8, shadowColor: "#000", shadowOpacity: 0.18,
    shadowRadius: 8, shadowOffset: { width: 0, height: 4 },
  },
  floatingCartCount: {
    minWidth: 34, height: 34, borderRadius: 11, backgroundColor: Colors.white,
    alignItems: "center", justifyContent: "center", paddingHorizontal: 5,
  },
  floatingCartCountText: { color: Colors.primary, fontSize: 14, fontWeight: "900" },
  floatingCartDetails: { flex: 1 },
  floatingCartTitle: { color: Colors.white, fontSize: 15, fontWeight: "900" },
  floatingCartSubtitle: { color: Colors.white, opacity: 0.85, fontSize: 11, marginTop: 3 },
  floatingCartPrice: { color: Colors.white, fontSize: 15, fontWeight: "900" },
});
