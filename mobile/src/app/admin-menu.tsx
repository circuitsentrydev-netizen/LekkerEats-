import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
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
import { apiRequest } from "../lib/api";

type Category = {
  id: string;
  name: string;
  is_active: boolean;
};

type FoodItem = {
  id: string;
  name: string;
  description: string;
  price: number | string;
  category_name?: string;
  is_available: boolean;
  is_popular: boolean;
  category_id?: string | null;
  image_url?: string | null;
  extra_options?: { id: string; name: string; price: number | string }[];
  removable_ingredients?: string[];
};

export default function AdminMenuScreen() {
  const { token } = useAuth();

  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<FoodItem[]>([]);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [pickedImage, setPickedImage] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [extraOptionsText, setExtraOptionsText] = useState("");
  const [removableIngredientsText, setRemovableIngredientsText] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadMenu = useCallback(async () => {
    try {
      const [categoryResponse, itemResponse] = await Promise.all([
        apiRequest<{ data: Category[] }>("/admin/categories", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        apiRequest<{ data: FoodItem[] }>("/admin/food-items", {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      const activeCategories = (categoryResponse.data || []).filter(
        (category) => category.is_active
      );

      setCategories(activeCategories);
      setItems(itemResponse.data || []);

      if (!categoryId && activeCategories.length) {
        setCategoryId(activeCategories[0].id);
      }
    } catch (error) {
      Alert.alert(
        "Menu",
        error instanceof Error ? error.message : "Unable to load menu."
      );
    } finally {
      setLoading(false);
    }
  }, [token, categoryId]);

  useEffect(() => {
    loadMenu();
  }, [loadMenu]);

  async function addItem() {
    const numericPrice = Number(price);
    const extraLines = extraOptionsText.split("\n").map((line) => line.trim()).filter(Boolean);
    const extraOptions = extraLines.map((line) => {
      const separator = line.lastIndexOf("|");
      const extraName = separator >= 0 ? line.slice(0, separator).trim() : "";
      const rawPrice = separator >= 0 ? line.slice(separator + 1).trim() : "";
      const normalizedPrice = rawPrice.replace(/^R\s*/i, "").replace(/\s/g, "").replace(",", ".");
      const extraPrice = normalizedPrice === "" ? Number.NaN : Number(normalizedPrice);
      const id = extraName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      return { id, name: extraName, price: extraPrice, sourceLine: line };
    });
    const removableIngredients = removableIngredientsText.split(",").map((value) => value.trim()).filter(Boolean);

    const invalidExtra = extraOptions.find((extra) =>
      !extra.id || !extra.name || !Number.isFinite(extra.price) || extra.price < 0
    );
    const duplicateExtra = new Set(extraOptions.map((extra) => extra.id)).size !== extraOptions.length;

    if (name.trim().length < 2) {
      Alert.alert("Check details", "Enter a menu item name (at least 2 characters).");
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      Alert.alert("Check details", "Enter a valid menu item price, e.g. 45 or 45.50.");
      return;
    }
    if (invalidExtra) {
      Alert.alert("Check extra details", `Fix this extra: "${invalidExtra.sourceLine}". Use Name|Price, for example Extra cheese|15 or Extra cheese|R15.50. Price must be zero or more.`);
      return;
    }
    if (duplicateExtra) {
      Alert.alert("Check extra details", "Each extra must have a unique name. Rename any duplicate extras.");
      return;
    }

    setSaving(true);

    try {
      let finalImageUrl = imageUrl.trim();
      if (pickedImage?.base64) {
        const mimeType = pickedImage.mimeType === "image/png" || pickedImage.mimeType === "image/webp" ? pickedImage.mimeType : "image/jpeg";
        const uploaded = await apiRequest<{ data: { imageUrl: string } }>("/admin/food-items/upload-image", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({ base64: pickedImage.base64, mimeType }),
        });
        finalImageUrl = uploaded.data.imageUrl;
      }

      await apiRequest(editingId ? `/admin/food-items/${editingId}` : "/admin/food-items", {
        method: editingId ? "PATCH" : "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          categoryId,
          name: name.trim(),
          description: description.trim(),
          price: numericPrice,
          imageUrl: finalImageUrl,
          isAvailable: editingId ? (items.find((entry) => entry.id === editingId)?.is_available ?? true) : true,
          isPopular: editingId ? (items.find((entry) => entry.id === editingId)?.is_popular ?? false) : false,
          extraOptions,
          removableIngredients,
        }),
      });

      setName("");
      setDescription("");
      setPrice("");
      setImageUrl("");
      setPickedImage(null);
      setExtraOptionsText("");
      setRemovableIngredientsText("");
      setEditingId(null);

      await loadMenu();

      Alert.alert("Success", editingId ? "Menu item updated." : "Menu item added.");
    } catch (error) {
      Alert.alert(
        "Unable to add item",
        error instanceof Error ? error.message : "Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  async function chooseImage() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.55,
        base64: true,
      });

      if (!result.canceled) {
        const asset = result.assets[0];
        const base64 = asset?.base64;

        if (!asset || !base64) {
          Alert.alert("Image unavailable", "Please choose an image and try again.");
          return;
        }

        if (base64.length > 5_500_000) {
          Alert.alert("Image too large", "Please choose a smaller image (under 4 MB).");
          return;
        }

        setPickedImage(asset);
      }
    } catch (error) {
      Alert.alert(
        "Image selection failed",
        error instanceof Error ? error.message : "Try selecting the image again."
      );
    }
  }

  async function toggleAvailability(item: FoodItem) {
    try {
      await apiRequest(`/admin/food-items/${item.id}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ isAvailable: !item.is_available }),
      });

      await loadMenu();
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

      <Text style={styles.title}>Menu Management</Text>
      <Text style={styles.subtitle}>Add and manage your food items.</Text>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Add menu item</Text>

        <Text style={styles.label}>Category</Text>

        <View style={styles.categoryList}>
          {categories.map((category) => (
            <TouchableOpacity
              key={category.id}
              style={[
                styles.categoryChip,
                categoryId === category.id && styles.selectedChip,
              ]}
              onPress={() => setCategoryId(category.id)}
            >
              <Text
                style={[
                  styles.categoryText,
                  categoryId === category.id && styles.selectedText,
                ]}
              >
                {category.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TextInput
          style={styles.input}
          placeholder="Food item name"
          placeholderTextColor={Colors.textSecondary}
          value={name}
          onChangeText={setName}
        />

        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Description"
          placeholderTextColor={Colors.textSecondary}
          value={description}
          onChangeText={setDescription}
          multiline
        />

        <TextInput
          style={styles.input}
          placeholder="Price (R)"
          placeholderTextColor={Colors.textSecondary}
          value={price}
          onChangeText={setPrice}
          keyboardType="decimal-pad"
        />

        <TouchableOpacity style={styles.imageButton} onPress={chooseImage} disabled={saving}>
          <Ionicons name="image-outline" size={20} color={Colors.primary} />
          <Text style={styles.imageButtonText}>
            {pickedImage ? "Choose a different photo" : "Upload menu photo"}
          </Text>
        </TouchableOpacity>
        {(pickedImage || imageUrl) ? (
          <Image
            source={{ uri: pickedImage?.uri || imageUrl }}
            style={styles.imagePreview}
            resizeMode="cover"
          />
        ) : null}
        <TextInput
          style={styles.input}
          placeholder="Or paste image URL (optional)"
          placeholderTextColor={Colors.textSecondary}
          value={imageUrl.startsWith("data:image/") ? "" : imageUrl}
          onChangeText={(value) => {
            setImageUrl(value);
            setPickedImage(null);
          }}
          autoCapitalize="none"
        />

        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Paid extras (one per line: Extra cheese|15 or Extra cheese|R15.50)"
          placeholderTextColor={Colors.textSecondary}
          value={extraOptionsText}
          onChangeText={setExtraOptionsText}
          multiline
        />
        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Ingredients customers can remove (comma-separated)"
          placeholderTextColor={Colors.textSecondary}
          value={removableIngredientsText}
          onChangeText={setRemovableIngredientsText}
          multiline
        />

        <TouchableOpacity
          style={styles.button}
          onPress={addItem}
          disabled={saving || categories.length === 0}
        >
          {saving ? (
            <ActivityIndicator color={Colors.white} />
          ) : (
            <Text style={styles.buttonText}>{editingId ? "Save menu item" : "Add menu item"}</Text>
          )}
        </TouchableOpacity>

        {categories.length === 0 && (
          <Text style={styles.notice}>Create an active category first.</Text>
        )}
      </View>

      <Text style={styles.sectionTitle}>Existing menu items</Text>

      {items.length === 0 ? (
        <Text style={styles.empty}>No menu items yet.</Text>
      ) : (
        items.map((item) => (
          <View style={styles.itemCard} key={item.id}>
            <View style={styles.itemInfo}>
              <Text style={styles.itemName}>{item.name}</Text>

              <Text style={styles.itemCategory}>
                {item.category_name || "Uncategorized"}
              </Text>

              <Text style={styles.itemPrice}>
                R{Number(item.price).toFixed(2)}
              </Text>

              <Text
                style={[
                  styles.status,
                  item.is_available ? styles.available : styles.unavailable,
                ]}
              >
                {item.is_available ? "Available" : "Unavailable"}
              </Text>
            </View>

            <TouchableOpacity style={styles.toggle} onPress={() => {
              setEditingId(item.id);
              setName(item.name);
              setDescription(item.description || "");
              setPrice(String(item.price));
              setImageUrl(item.image_url || "");
              setPickedImage(null);
              setCategoryId(item.category_id || null);
              setExtraOptionsText((item.extra_options || []).map((extra) => `${extra.name}|${extra.price}`).join("\n"));
              setRemovableIngredientsText((item.removable_ingredients || []).join(", "));
            }}><Text style={styles.toggleText}>Edit</Text></TouchableOpacity>
            <TouchableOpacity style={styles.toggle} onPress={async () => {
              try {
                await apiRequest(`/admin/food-items/${item.id}`, { method: "PATCH", headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ isPopular: !item.is_popular }) });
                await loadMenu();
              } catch (error) { Alert.alert("Update failed", error instanceof Error ? error.message : "Please try again."); }
            }}><Text style={styles.toggleText}>{item.is_popular ? "Unpopular" : "Popular"}</Text></TouchableOpacity>
            <TouchableOpacity
              style={styles.toggle}
              onPress={() => toggleAvailability(item)}
            >
              <Text style={styles.toggleText}>
                {item.is_available ? "Disable" : "Enable"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.toggle} onPress={() => Alert.alert("Remove menu item?", "This archives the item from the active menu while preserving existing order history.", [{ text: "Cancel", style: "cancel" }, { text: "Remove", style: "destructive", onPress: async () => {
              try {
                await apiRequest(`/admin/food-items/${item.id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
                await loadMenu();
              } catch (error) { Alert.alert("Remove failed", error instanceof Error ? error.message : "Please try again."); }
            } }])}><Text style={[styles.toggleText, { color: Colors.error }]}>Remove</Text></TouchableOpacity>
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
  label: {
    fontSize: 12,
    fontWeight: "800",
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  categoryList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 14,
  },
  categoryChip: {
    padding: 10,
    borderRadius: 10,
    backgroundColor: "#F1F1F1",
  },
  selectedChip: { backgroundColor: Colors.primary },
  categoryText: { fontSize: 12, color: Colors.text, fontWeight: "700" },
  selectedText: { color: Colors.white },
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
  imageButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9, borderWidth: 1, borderColor: Colors.primary, borderRadius: 12, padding: 13, marginBottom: 11, backgroundColor: "#FFF0E2" },
  imageButtonText: { color: Colors.primary, fontWeight: "800" },
  imagePreview: { width: "100%", height: 180, borderRadius: 12, marginBottom: 12, backgroundColor: "#F1F1F1" },
  button: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    padding: 14,
    alignItems: "center",
  },
  buttonText: { color: Colors.white, fontWeight: "800" },
  notice: { color: Colors.error, fontSize: 12, marginTop: 10 },
  itemCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 10,
  },
  itemInfo: { flex: 1 },
  itemName: { color: Colors.text, fontSize: 15, fontWeight: "900" },
  itemCategory: { color: Colors.textSecondary, fontSize: 12, marginTop: 4 },
  itemPrice: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: "900",
    marginTop: 6,
  },
  status: { fontSize: 11, fontWeight: "800", marginTop: 6 },
  available: { color: Colors.success },
  unavailable: { color: Colors.error },
  toggle: { padding: 10, backgroundColor: "#FFF0E2", borderRadius: 10 },
  toggleText: { color: Colors.primary, fontSize: 12, fontWeight: "800" },
  empty: { color: Colors.textSecondary, paddingVertical: 20 },
});