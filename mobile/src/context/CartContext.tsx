import React, { createContext, useContext, useState } from "react";

export type FoodExtra = { id: string; name: string; price: number | string };
export type FoodItem = {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  price: string | number;
  image_url: string | null;
  is_available: boolean;
  is_popular: boolean;
  extra_options?: FoodExtra[];
  removable_ingredients?: string[];
};
export type CartItem = FoodItem & {
  quantity: number;
  cartKey: string;
  customization: string;
  selectedExtras: FoodExtra[];
  removedIngredients: string[];
};
type CartContextType = {
  items: CartItem[];
  addItem: (item: FoodItem, customization?: string, selectedExtras?: FoodExtra[], removedIngredients?: string[]) => void;
  updateItem: (cartKey: string, item: FoodItem, quantity: number, customization: string, selectedExtras?: FoodExtra[], removedIngredients?: string[]) => void;
  decreaseItem: (cartKey: string) => void;
  removeItem: (cartKey: string) => void;
  clearCart: () => void;
  totalItems: number;
  subtotal: number;
};
const CartContext = createContext<CartContextType | undefined>(undefined);

function createCartKey(foodItemId: string, customization: string, selectedExtras: FoodExtra[], removedIngredients: string[]) {
  const signature = JSON.stringify({
    customization: customization.trim(),
    extras: selectedExtras.map((extra) => extra.id).sort(),
    removed: [...removedIngredients].sort(),
  });
  return `${foodItemId}::${signature}`;
}
function calculateUnitPrice(item: FoodItem, selectedExtras: FoodExtra[]) {
  return Number(item.price) + selectedExtras.reduce((sum, extra) => sum + Number(extra.price), 0);
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  function addItem(item: FoodItem, customization = "", selectedExtras: FoodExtra[] = [], removedIngredients: string[] = []) {
    const normalized = customization.trim();
    const cartKey = createCartKey(item.id, normalized, selectedExtras, removedIngredients);
    setItems((current) => {
      const existing = current.find((entry) => entry.cartKey === cartKey);
      if (existing) return current.map((entry) => entry.cartKey === cartKey ? { ...entry, quantity: entry.quantity + 1 } : entry);
      return [...current, { ...item, quantity: 1, cartKey, customization: normalized, selectedExtras, removedIngredients }];
    });
  }

  function updateItem(cartKey: string, item: FoodItem, quantity: number, customization: string, selectedExtras: FoodExtra[] = [], removedIngredients: string[] = []) {
    const normalized = customization.trim();
    const nextKey = createCartKey(item.id, normalized, selectedExtras, removedIngredients);
    setItems((current) => {
      const withoutEdited = current.filter((entry) => entry.cartKey !== cartKey);
      const matching = withoutEdited.find((entry) => entry.cartKey === nextKey);
      if (matching) return withoutEdited.map((entry) => entry.cartKey === nextKey ? { ...entry, quantity: entry.quantity + quantity } : entry);
      return [...withoutEdited, { ...item, quantity, cartKey: nextKey, customization: normalized, selectedExtras, removedIngredients }];
    });
  }

  function decreaseItem(cartKey: string) {
    setItems((current) => current.map((entry) => entry.cartKey === cartKey ? { ...entry, quantity: entry.quantity - 1 } : entry).filter((entry) => entry.quantity > 0));
  }
  function removeItem(cartKey: string) { setItems((current) => current.filter((entry) => entry.cartKey !== cartKey)); }
  function clearCart() { setItems([]); }

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + calculateUnitPrice(item, item.selectedExtras) * item.quantity, 0);

  return <CartContext.Provider value={{ items, addItem, updateItem, decreaseItem, removeItem, clearCart, totalItems, subtotal }}>{children}</CartContext.Provider>;
}
export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside CartProvider");
  return context;
}
