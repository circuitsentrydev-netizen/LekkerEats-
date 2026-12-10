
import { router } from "expo-router";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Colors from "../constants/colors";
import { useAuth } from "../context/AuthContext";

export default function LandingPage() {
  const { user, loading } = useAuth();

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.page}
    >
      <View style={styles.nav}>
        <Text style={styles.logo}>
          Lekker
          <Text style={styles.logoAccent}>Eats</Text>
        </Text>

        <View style={styles.logoIcon}>
          <Ionicons
            name="fast-food-outline"
            size={26}
            color={Colors.primary}
          />
        </View>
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
          <Text style={styles.titleAccent}>
            Delivered lekker.
          </Text>
        </Text>

        <Text style={styles.subtitle}>
          Your favourite meals, freshly prepared and ready
          to enjoy. Discover something delicious with
          LekkerEats.
        </Text>

        <View style={styles.foodArt}>
          <Image
            source={require("../../assets/images/landing-food.png")}
            style={styles.foodImage}
            resizeMode="cover"
          />

          <View style={styles.imageOverlay} />

          <View style={styles.artBadge}>
            <Ionicons
              name="heart"
              size={18}
              color={Colors.primary}
            />

            <Text style={styles.artBadgeText}>
              Made fresh
            </Text>
          </View>

          <View style={styles.foodLabel}>
            <Text style={styles.foodLabelTitle}>
              Freshly prepared
            </Text>
            <Text style={styles.foodLabelSubtitle}>
              Delicious food, delivered to you.
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.primary,
            loading && styles.disabledButton,
          ]}
          onPress={() =>
            router.push(user ? "/home" : "/register")
          }
          disabled={loading}
          activeOpacity={0.85}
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
            activeOpacity={0.7}
          >
            <Text style={styles.secondaryText}>
              I already have an account · Log in
            </Text>
          </TouchableOpacity>
        )}

        <View style={styles.features}>
          <View style={styles.feature}>
            <View style={styles.featureIcon}>
              <Ionicons
                name="flame-outline"
                size={22}
                color={Colors.primary}
              />
            </View>

            <Text style={styles.featureText}>
              Fresh meals
            </Text>
          </View>

          <View style={styles.feature}>
            <View style={styles.featureIcon}>
              <Ionicons
                name="time-outline"
                size={22}
                color={Colors.primary}
              />
            </View>

            <Text style={styles.featureText}>
              Easy ordering
            </Text>
          </View>

          <View style={styles.feature}>
            <View style={styles.featureIcon}>
              <Ionicons
                name="location-outline"
                size={22}
                color={Colors.primary}
              />
            </View>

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
    paddingHorizontal: 22,
    paddingBottom: 12,
  },
  nav: {
    marginTop: 30,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  logo: {
    fontSize: 27,
    fontWeight: "900",
    color: Colors.primary,
    letterSpacing: -0.8,
  },
  logoAccent: {
    color: Colors.secondary,
  },
  logoIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: "#FFF0E2",
    alignItems: "center",
    justifyContent: "center",
  },
  hero: {
    paddingTop: 34,
  },
  pill: {
    alignSelf: "flex-start",
    backgroundColor: "#FFF0E2",
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 30,
  },
  pillText: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.1,
  },
  title: {
    fontSize: 38,
    fontWeight: "900",
    color: Colors.text,
    marginTop: 20,
    lineHeight: 46,
    letterSpacing: -1.2,
  },
  titleAccent: {
    color: Colors.primary,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.textSecondary,
    lineHeight: 24,
    marginTop: 12,
  },
  foodArt: {
    height: 250,
    borderRadius: 26,
    overflow: "hidden",
    backgroundColor: Colors.primary,
    marginTop: 26,
    position: "relative",
  },
  foodImage: {
    width: "100%",
    height: "100%",
    position: "absolute",
  },
  imageOverlay: {
    // ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(15, 23, 42, 0.12)",
  },
  artBadge: {
    position: "absolute",
    top: 14,
    right: 14,
    backgroundColor: "#fff",
    borderRadius: 22,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    elevation: 3,
  },
  artBadgeText: {
    fontWeight: "800",
    color: Colors.text,
    fontSize: 12,
  },
  foodLabel: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 17,
    backgroundColor: "rgba(15, 23, 42, 0.65)",
  },
  foodLabelTitle: {
    color: "#fff",
    fontWeight: "900",
    fontSize: 17,
  },
  foodLabelSubtitle: {
    color: "#fff",
    fontSize: 12,
    marginTop: 4,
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
    elevation: 3,
  },
  disabledButton: {
    opacity: 0.6,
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
    marginTop: 18,
    paddingVertical: 18,
    borderTopWidth: 1,
    borderColor: Colors.border,
  },
  feature: {
    alignItems: "center",
    flex: 1,
    gap: 7,
  },
  featureIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#FFF0E2",
    alignItems: "center",
    justifyContent: "center",
  },
  featureText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: "700",
    textAlign: "center",
  },
  footer: {
    textAlign: "center",
    color: Colors.textSecondary,
    fontSize: 12,
    paddingVertical: 18,
  },
});
