import { router } from "expo-router";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Colors from "../constants/colors";
import { useAuth } from "../context/AuthContext";

export default function LandingPage() {
  const { user, loading } = useAuth();

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.nav}>
        <Text style={styles.logo}>
          Lekker
          <Text style={{ color: Colors.secondary }}>
            Eats
          </Text>
        </Text>

        <Ionicons
          name="fast-food-outline"
          size={28}
          color={Colors.primary}
        />
      </View>

      <View style={styles.hero}>
        <View style={styles.pill}>
          <Text style={styles.pillText}>
            FRESH • TASTY • LOCAL
          </Text>
        </View>

        <Text style={styles.title}>
          Good food.
          {"\n"}
          <Text style={{ color: Colors.primary }}>
            Delivered lekker.
          </Text>
        </Text>

        <Text style={styles.subtitle}>
          Your favourite meals, freshly prepared and ready
          to enjoy. Discover something delicious with
          LekkerEats.
        </Text>

        <View style={styles.foodArt}>
          <Ionicons
            name="restaurant"
            size={92}
            color={Colors.white}
          />

          <View style={styles.artBadge}>
            <Ionicons
              name="heart"
              size={20}
              color={Colors.primary}
            />

            <Text style={styles.artBadgeText}>
              Made fresh
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.primary}
          onPress={() =>
            router.push(user ? "/home" : "/register")
          }
          disabled={loading}
        >
          <Text style={styles.primaryText}>
            {user ? "Continue to app" : "Get started"}
          </Text>

          <Ionicons
            name="arrow-forward"
            color="#fff"
            size={20}
          />
        </TouchableOpacity>

        {!user && (
          <TouchableOpacity
            style={styles.secondary}
            onPress={() => router.push("/login")}
          >
            <Text style={styles.secondaryText}>
              I already have an account · Log in
            </Text>
          </TouchableOpacity>
        )}

        <View style={styles.features}>
          <View style={styles.feature}>
            <Ionicons
              name="flame-outline"
              size={22}
              color={Colors.primary}
            />
            <Text style={styles.featureText}>
              Fresh meals
            </Text>
          </View>

          <View style={styles.feature}>
            <Ionicons
              name="time-outline"
              size={22}
              color={Colors.primary}
            />
            <Text style={styles.featureText}>
              Easy ordering
            </Text>
          </View>

          <View style={styles.feature}>
            <Ionicons
              name="location-outline"
              size={22}
              color={Colors.primary}
            />
            <Text style={styles.featureText}>
              Local delivery
            </Text>
          </View>
        </View>
      </View>

      <Text style={styles.footer}>
        LekkerEats · Good food, good mood.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flexGrow: 1,
    backgroundColor: Colors.background,
    padding: 22,
  },
  nav: {
    marginTop: 30,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  logo: {
    fontSize: 25,
    fontWeight: "900",
    color: Colors.primary,
  },
  hero: {
    paddingTop: 38,
  },
  pill: {
    alignSelf: "flex-start",
    backgroundColor: "#FFF0E2",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 30,
  },
  pillText: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
  },
  title: {
    fontSize: 39,
    fontWeight: "900",
    color: Colors.text,
    marginTop: 20,
    lineHeight: 47,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.textSecondary,
    lineHeight: 24,
    marginTop: 12,
  },
  foodArt: {
    height: 205,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    marginTop: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  artBadge: {
    position: "absolute",
    bottom: 15,
    right: 15,
    backgroundColor: "#fff",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  artBadgeText: {
    fontWeight: "700",
    color: Colors.text,
    fontSize: 12,
  },
  primary: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    padding: 17,
    marginTop: 24,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },
  primaryText: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 16,
  },
  secondary: {
    alignItems: "center",
    padding: 17,
  },
  secondaryText: {
    color: Colors.primary,
    fontWeight: "700",
    fontSize: 14,
  },
  features: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 20,
    paddingVertical: 18,
    borderTopWidth: 1,
    borderColor: Colors.border,
  },
  feature: {
    alignItems: "center",
    gap: 7,
  },
  featureText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: "600",
  },
  footer: {
    textAlign: "center",
    color: Colors.textSecondary,
    fontSize: 12,
    paddingVertical: 18,
  },
});