import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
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

type Category = {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
};

export default function AdminCategoriesScreen() {
  const { token } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadCategories = useCallback(async () => {
    try {
      const response = await apiRequest<{
        success: boolean;
        data: Category[];
      }>("/admin/categories", {
        headers: { Authorization: `Bearer ${token}` },
      });

      setCategories(response.data || []);
    } catch (error) {
      Alert.alert(
        "Categories",
        error instanceof Error ? error.message : "Unable to load categories."
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  async function addCategory() {
    if (name.trim().length < 2) {
      Alert.alert("Category name", "Enter at least 2 characters.");
      return;
    }

    setSaving(true);

    try {
      await apiRequest("/admin/categories", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
        }),
      });

      setName("");
      setDescription("");
      await loadCategories();

      Alert.alert("Success", "Category added.");
    } catch (error) {
      Alert.alert(
        "Unable to add category",
        error instanceof Error ? error.message : "Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleCategory(category: Category) {
    try {
      await apiRequest(`/admin/categories/${category.id}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ isActive: !category.is_active }),
      });

      await loadCategories();
    } catch (error) {
      Alert.alert(
        "Update failed",
        error instanceof Error ? error.message : "Please try again."
      );
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={Colors.primary} size="large" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <TouchableOpacity style={styles.back} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={20} color={Colors.primary} />
        <Text style={styles.backText}>Dashboard</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Categories</Text>
      <Text style={styles.subtitle}>Organize your food menu.</Text>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Add category</Text>

        <TextInput
          style={styles.input}
          placeholder="Category name"
          placeholderTextColor={Colors.textSecondary}
          value={name}
          onChangeText={setName}
        />

        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Description (optional)"
          placeholderTextColor={Colors.textSecondary}
          value={description}
          onChangeText={setDescription}
          multiline
        />

        <TouchableOpacity
          style={styles.button}
          onPress={addCategory}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color={Colors.white} />
          ) : (
            <Text style={styles.buttonText}>Add category</Text>
          )}
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Existing categories</Text>

      {categories.length === 0 ? (
        <Text style={styles.empty}>No categories created yet.</Text>
      ) : (
        categories.map((category) => (
          <View style={styles.categoryCard} key={category.id}>
            <View style={styles.categoryInfo}>
              <Text style={styles.categoryName}>{category.name}</Text>

              <Text style={styles.categoryDescription}>
                {category.description || "No description"}
              </Text>

              <Text
                style={[
                  styles.status,
                  category.is_active ? styles.active : styles.inactive,
                ]}
              >
                {category.is_active ? "Active" : "Inactive"}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.toggle}
              onPress={() => toggleCategory(category)}
            >
              <Text style={styles.toggleText}>
                {category.is_active ? "Disable" : "Enable"}
              </Text>
            </TouchableOpacity>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, paddingTop: 55, paddingBottom: 35 },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.background,
  },
  back: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 22,
  },
  backText: { color: Colors.primary, fontWeight: "800" },
  title: { fontSize: 27, fontWeight: "900", color: Colors.text },
  subtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 5,
    marginBottom: 22,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "900",
    color: Colors.text,
    marginBottom: 12,
  },
  input: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 13,
    color: Colors.text,
    marginBottom: 11,
  },
  multiline: { minHeight: 75, textAlignVertical: "top" },
  button: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    padding: 14,
    alignItems: "center",
  },
  buttonText: { color: Colors.white, fontWeight: "800" },
  categoryCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 10,
  },
  categoryInfo: { flex: 1 },
  categoryName: { color: Colors.text, fontSize: 15, fontWeight: "900" },
  categoryDescription: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  status: { fontSize: 11, fontWeight: "800", marginTop: 7 },
  active: { color: Colors.success },
  inactive: { color: Colors.error },
  toggle: { padding: 10, backgroundColor: "#FFF0E2", borderRadius: 10 },
  toggleText: { color: Colors.primary, fontSize: 12, fontWeight: "800" },
  empty: { color: Colors.textSecondary, paddingVertical: 20 },
});