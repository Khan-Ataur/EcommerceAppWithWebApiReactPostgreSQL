import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import api from '../api/axios';
import { useAuth } from './AuthContext';
import type { CartDto } from '../types/api';

interface CartContextValue {
  cart: CartDto | null;
  addToCart: (productId: number, quantity?: number) => Promise<void>;
  updateItem: (itemId: number, quantity: number) => Promise<void>;
  removeItem: (itemId: number) => Promise<void>;
  clearCart: () => Promise<void>;
  fetchCart: () => Promise<void>;
  itemCount: number;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [cart, setCart] = useState<CartDto | null>(null);

  const fetchCart = async () => {
    try {
      const { data } = await api.get<CartDto>('/cart');
      setCart(data);
    } catch {
      setCart(null);
    }
  };

  useEffect(() => {
    if (user) fetchCart();
    else setCart(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const addToCart = async (productId: number, quantity: number = 1) => {
    const { data } = await api.post<CartDto>('/cart/items', { productId, quantity });
    setCart(data);
  };

  const updateItem = async (itemId: number, quantity: number) => {
    const { data } = await api.put<CartDto>(`/cart/items/${itemId}`, { quantity });
    setCart(data);
  };

  const removeItem = async (itemId: number) => {
    const { data } = await api.delete<CartDto>(`/cart/items/${itemId}`);
    setCart(data);
  };

  const clearCart = async () => {
    await api.delete('/cart');
    setCart((prev) => (prev ? { ...prev, items: [], totalAmount: 0 } : null));
  };

  const itemCount = cart?.items?.reduce((sum, i) => sum + i.quantity, 0) ?? 0;

  return (
    <CartContext.Provider value={{ cart, addToCart, updateItem, removeItem, clearCart, fetchCart, itemCount }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = (): CartContextValue => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
