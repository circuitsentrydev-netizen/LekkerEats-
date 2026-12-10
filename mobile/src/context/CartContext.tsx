import React, { createContext, useContext, useState } from "react";

export type FoodItem = {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  price: string | number;
  image_url: string | null;
  is_available: boolean;
  is_popular: boolean;
};

export type CartItem = FoodItem & {
  quantity: number;
  cartKey: string;
  customization: string;
};

type CartContextType = {
  items: CartItem[];
  addItem: (item: FoodItem, customization?: string) => void;
  updateItem: (cartKey: string, item: FoodItem, quantity: number, customization: string) => void;
  decreaseItem: (cartKey: string) => void;
  removeItem: (cartKey: string) => void;
  clearCart: () => void;
  totalItems: number;
  subtotal: number;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

function createCartKey(foodItemId: string, customization: string) {
  return `${foodItemId}::${customization.trim()}`;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  function addItem(item: FoodItem, customization = "") {
    const normalizedCustomization = customization.trim();
    const cartKey = createCartKey(item.id, normalizedCustomization);

    setItems((current) => {
      const existing = current.find((cartItem) => cartItem.cartKey === cartKey);

      if (existing) {
        return current.map((cartItem) =>
          cartItem.cartKey === cartKey
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem
        );
      }

      return [...current, { ...item, quantity: 1, cartKey, customization: normalizedCustomization }];
    });
  }

  function updateItem(cartKey: string, item: FoodItem, quantity: number, customization: string) {
    const normalizedCustomization = customization.trim();
    const nextCartKey = createCartKey(item.id, normalizedCustomization);

    setItems((current) => {
      const withoutEdited = current.filter((entry) => entry.cartKey !== cartKey);
      const matching = withoutEdited.find((entry) => entry.cartKey === nextCartKey);

      if (matching) {
        return withoutEdited.map((entry) =>
          entry.cartKey === nextCartKey
            ? { ...entry, quantity: entry.quantity + quantity }
            : entry
        );
      }

      return [...withoutEdited, { ...item, quantity, cartKey: nextCartKey, customization: normalizedCustomization }];
    });
  }

  function decreaseItem(cartKey: string) {
    setItems((current) =>
      current
        .map((item) =>
          item.cartKey === cartKey ? { ...item, quantity: item.quantity - 1 } : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function removeItem(cartKey: string) {
    setItems((current) => current.filter((item) => item.cartKey !== cartKey));
  }

  function clearCart() {
    setItems([]);
  }

  const totalItems = items.reduce((total, item) => total + item.quantity, 0);
  const subtotal = items.reduce((total, item) => total + Number(item.price) * item.quantity, 0);

  return (
    <CartContext.Provider value={{ items, addItem, updateItem, decreaseItem, removeItem, clearCart, totalItems, subtotal }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }

  return context;
}
