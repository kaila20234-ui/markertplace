"use client";

import { createContext, useContext, useState, useCallback } from "react";

export type CartItem = {
  listingId: string;
  title: string;
  priceKobo: number;
  imageUrl?: string;
  quantity: number;
  offerId?: string;
  allowInstallments?: boolean;
  depositPercent?: number | null;
};

type CartContextType = {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "quantity">) => void;
  removeItem: (listingId: string) => void;
  updateQuantity: (listingId: string, quantity: number) => void;
  clear: () => void;
  totalKobo: number;
};

const CartContext = createContext<CartContextType | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  const addItem = useCallback((item: Omit<CartItem, "quantity">) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.listingId === item.listingId);
      // Offer-priced items are always exactly one unit at the negotiated price —
      // adding it again just replaces the entry rather than incrementing quantity.
      if (item.offerId) {
        return [...prev.filter((i) => i.listingId !== item.listingId), { ...item, quantity: 1 }];
      }
      if (existing) {
        return prev.map((i) => (i.listingId === item.listingId ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  }, []);

  const removeItem = useCallback((listingId: string) => {
    setItems((prev) => prev.filter((i) => i.listingId !== listingId));
  }, []);

  const updateQuantity = useCallback((listingId: string, quantity: number) => {
    setItems((prev) => prev.map((i) => (i.listingId === listingId ? { ...i, quantity: Math.max(1, quantity) } : i)));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const totalKobo = items.reduce((sum, i) => sum + i.priceKobo * i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, updateQuantity, clear, totalKobo }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
