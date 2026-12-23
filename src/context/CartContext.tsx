import React, { createContext, useContext, useState, useEffect } from 'react';
import type { CartItem } from '../lib/types';
import { loadCart, saveCart } from '../lib/storage';

interface CartContextValue {
  items: CartItem[];
  addItem: (frameId: string) => void;
  removeItem: (frameId: string) => void;
  clear: () => void;
  count: number;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => loadCart());

  useEffect(() => { saveCart(items); }, [items]);

  const addItem = (frameId: string) => {
    setItems(prev => {
      const existing = prev.find(i => i.frameId === frameId);
      if (existing) return prev;
      return [...prev, { frameId, quantity: 1 }];
    });
  };

  const removeItem = (frameId: string) => {
    setItems(prev => prev.filter(i => i.frameId !== frameId));
  };

  const clear = () => setItems([]);

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, clear, count: items.length }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
