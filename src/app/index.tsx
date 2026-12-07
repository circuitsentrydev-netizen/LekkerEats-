import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Colors from "../constants/colors";

const categories = [
  "All",
  "Burgers",
  "Mains",
  "Sides",
  "Desserts",
  "Beverages",
];

export default function HomeScreen() {
  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Good food, good mood!</Text>
          <Text style={styles.brand}>LekkerEats</Text>
          <Text style={styles.subtitle}>
            What are you craving today?
          </Text>
        </View>

        <TouchableOpacity style={styles.profileButton}>
          <Ionicons
            name="person-outline"
            size={24}
            color={Colors.primary}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <Ionicons
          name="search-outline"
          size={21}
          color={Colors.textSecondary}
        />

        <TextInput
          placeholder="Search delicious food..."
          placeholderTextColor={Colors.textSecondary}
          style={styles.searchInput}
        />

        <TouchableOpacity style={styles.filterButton}>
          <Ionicons
            name="options-outline"
            size={21}
            color={Colors.white}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.promoCard}>
        <View style={styles.promoContent}>
          <Text style={styles.promoTag}>FRESH & DELICIOUS</Text>
          <Text style={styles.promoTitle}>
            Your next{"\n"}favourite meal
          </Text>
          <Text style={styles.promoDescription}>
            Discover something tasty today.
          </Text>
        </View>

        <View style={styles.promoIcon}>
          <Ionicons
            name="fast-food"
            size={62}
            color={Colors.white}
          />
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Categories</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryList}
      >
        {categories.map((category, index) => (
          <TouchableOpacity
            key={category}
            style={[
              styles.categoryButton,
              index === 0 && styles.activeCategory,
            ]}
          >
            <Text
              style={[
                styles.categoryText,
                index === 0 && styles.activeCategoryText,
              ]}
            >
              {category}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Our Menu</Text>
        <Text style={styles.menuSubtitle}>
          Freshly prepared for you
        </Text>
      </View>

      <View style={styles.emptyMenu}>
        <View style={styles.emptyIcon}>
          <Ionicons
            name="restaurant-outline"
            size={36}
            color={Colors.primary}
          />
        </View>

        <Text style={styles.emptyTitle}>
          Our menu is coming soon
        </Text>

        <Text style={styles.emptyDescription}>
          Delicious meals will appear here once our restaurant
          menu is connected to the database.
        </Text>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Made with love at LekkerEats
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingHorizontal: 20,
  },
  header: {
    marginTop: 55,
    marginBottom: 24,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  greeting: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  brand: {
    fontSize: 32,
    fontWeight: "800",
    color: Colors.primary,
    marginTop: 4,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.text,
    marginTop: 5,
  },
  profileButton: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  searchContainer: {
    height: 54,
    borderRadius: 16,
    backgroundColor: Colors.surface,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    color: Colors.text,
  },
  filterButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  promoCard: {
    backgroundColor: Colors.primary,
    borderRadius: 24,
    padding: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    overflow: "hidden",
    marginBottom: 28,
  },
  promoContent: {
    flex: 1,
  },
  promoTag: {
    color: Colors.accent,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
  },
  promoTitle: {
    color: Colors.white,
    fontSize: 25,
    fontWeight: "800",
    marginTop: 10,
  },
  promoDescription: {
    color: Colors.white,
    fontSize: 12,
    marginTop: 8,
  },
  promoIcon: {
    marginLeft: 8,
  },
  sectionHeader: {
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: Colors.text,
  },
  categoryList: {
    gap: 10,
    paddingBottom: 25,
  },
  categoryButton: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  activeCategory: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  categoryText: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.text,
  },
  activeCategoryText: {
    color: Colors.white,
  },
  menuSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 5,
  },
  emptyMenu: {
    alignItems: "center",
    backgroundColor: Colors.surface,
    padding: 28,
    borderRadius: 22,
    marginTop: 8,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: "#FFE5E5",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: Colors.text,
    marginTop: 16,
  },
  emptyDescription: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
    marginTop: 8,
  },
  footer: {
    alignItems: "center",
    paddingVertical: 30,
  },
  footerText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
});