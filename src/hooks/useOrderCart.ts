import { useState } from 'react';
import type { OrderItem } from './dashboardTypes';

/** Purchase order cart (kept in memory). */
export function useOrderCart() {
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);

  const addToOrder = (product: { productId: string; productName: string; lastPurchaseCost: number }, qty: number) => {
    setOrderItems((prev) => {
      const existing = prev.find((item) => item.productId === product.productId);
      if (existing) {
        return prev.map((item) =>
          item.productId === product.productId ? { ...item, qty } : item
        );
      }
      return [
        ...prev,
        {
          productId: product.productId,
          productName: product.productName,
          qty,
          lastCost: product.lastPurchaseCost,
        },
      ];
    });
  };

  const updateOrderQty = (productId: string, qty: number) => {
    setOrderItems((prev) => {
      if (qty <= 0) {
        return prev.filter((item) => item.productId !== productId);
      }
      return prev.map((item) =>
        item.productId === productId ? { ...item, qty } : item
      );
    });
  };

  const updateOrderCost = (productId: string, lastCost: number) => {
    setOrderItems((prev) =>
      prev.map((item) =>
        item.productId === productId ? { ...item, lastCost } : item
      )
    );
  };

  const removeFromOrder = (productId: string) => {
    setOrderItems((prev) => prev.filter((item) => item.productId !== productId));
  };

  const clearOrder = () => {
    setOrderItems([]);
  };

  return { orderItems, addToOrder, updateOrderQty, updateOrderCost, removeFromOrder, clearOrder };
}
