"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { CartSummary } from "@/lib/types";

interface CartContextValue {
  cart: CartSummary | null;
  loading: boolean;
  itemCount: number;
  refreshCart: () => Promise<void>;
  addToCart: (productId: string, volumeId: string, quantity?: number) => Promise<CartSummary>;
  updateCartItem: (
    cartItemId: string,
    patch: { quantity?: number; volume_id?: string }
  ) => Promise<CartSummary>;
  removeItem: (cartItemId: string) => Promise<CartSummary>;
  applyDiscount: (code: string | null) => Promise<CartSummary>;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshCart = useCallback(async () => {
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { cart: CartSummary };
        setCart(data.cart);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshCart();
  }, [refreshCart]);

  const addToCart = useCallback(async (productId: string, volumeId: string, quantity = 1) => {
    const res = await fetch("/api/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ product_id: productId, volume_id: volumeId, quantity }),
    });
    const data = (await res.json()) as { cart?: CartSummary; error?: string };
    if (!res.ok || !data.cart) {
      throw new Error(data.error || "Failed to add perfume to bag.");
    }
    setCart(data.cart);
    return data.cart;
  }, []);

  const updateCartItem = useCallback(
    async (cartItemId: string, patch: { quantity?: number; volume_id?: string }) => {
      const res = await fetch("/api/cart", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cart_item_id: cartItemId, ...patch }),
      });
      const data = (await res.json()) as { cart?: CartSummary; error?: string };
      if (!res.ok || !data.cart) {
        throw new Error(data.error || "Failed to update bag item.");
      }
      setCart(data.cart);
      return data.cart;
    },
    []
  );

  const removeItem = useCallback(async (cartItemId: string) => {
    const res = await fetch(`/api/cart?itemId=${encodeURIComponent(cartItemId)}`, {
      method: "DELETE",
    });
    const data = (await res.json()) as { cart?: CartSummary; error?: string };
    if (!res.ok || !data.cart) {
      throw new Error(data.error || "Failed to remove item.");
    }
    setCart(data.cart);
    return data.cart;
  }, []);

  const applyDiscount = useCallback(async (code: string | null) => {
    const res = await fetch("/api/cart/discount", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    const data = (await res.json()) as { cart?: CartSummary; error?: string };
    if (!res.ok || !data.cart) {
      throw new Error(data.error || "Failed to apply discount code.");
    }
    setCart(data.cart);
    return data.cart;
  }, []);

  const itemCount = cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        itemCount,
        refreshCart,
        addToCart,
        updateCartItem,
        removeItem,
        applyDiscount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
