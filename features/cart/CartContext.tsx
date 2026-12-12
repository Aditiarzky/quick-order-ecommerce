"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { CartItem, Product } from "@/types/domain";
import { cartItemsSchema } from "@/lib/validators";

const CART_STORAGE_KEY = "quickorder:cart";

type AddItemResult = "added" | "at-limit" | "unavailable";

type CartSnapshot = {
  items: CartItem[];
  isHydrated: boolean;
  storageError: string | null;
};

type CartContextValue = CartSnapshot & {
  totalItems: number;
  totalPrice: number;
  addItem: (product: Product) => AddItemResult;
  setQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clear: () => void;
};

const initialSnapshot: CartSnapshot = {
  items: [],
  isHydrated: false,
  storageError: null,
};

let snapshot = initialSnapshot;
const listeners = new Set<() => void>();
const CartContext = createContext<CartContextValue | null>(null);

function emitChange() {
  listeners.forEach((listener) => listener());
}

function parseStoredCart(value: string | null): CartItem[] {
  if (!value) {
    return [];
  }

  const parsed: unknown = JSON.parse(value);
  const result = cartItemsSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error("Saved cart data did not match the expected format.");
  }

  return result.data;
}

function hydrateCart() {
  if (typeof window === "undefined" || snapshot.isHydrated) {
    return;
  }

  try {
    snapshot = {
      items: parseStoredCart(window.localStorage.getItem(CART_STORAGE_KEY)),
      isHydrated: true,
      storageError: null,
    };
  } catch (error) {
    console.error("Unable to restore the QuickOrder cart from localStorage.", error);
    snapshot = {
      items: [],
      isHydrated: true,
      storageError:
        "Keranjang tersimpan tidak dapat dibaca. Perubahan baru mungkin tidak tersimpan di browser ini.",
    };
  }

  emitChange();
}

function handleStorageChange(event: StorageEvent) {
  if (event.key !== CART_STORAGE_KEY && event.key !== null) {
    return;
  }

  try {
    snapshot = {
      items: parseStoredCart(event.newValue),
      isHydrated: true,
      storageError: null,
    };
  } catch (error) {
    console.error("Unable to restore the QuickOrder cart after a storage event.", error);
    snapshot = {
      ...snapshot,
      storageError:
        "Keranjang dari tab lain tidak dapat dibaca. Muat ulang halaman untuk mencoba lagi.",
    };
  }

  emitChange();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1 && typeof window !== "undefined") {
    window.addEventListener("storage", handleStorageChange);
  }

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorageChange);
    }
  };
}

function getSnapshot() {
  return snapshot;
}

function getServerSnapshot() {
  return initialSnapshot;
}

function commitItems(items: CartItem[]) {
  let storageError: string | null = null;

  try {
    if (typeof window === "undefined") {
      throw new Error("Cart changes can only be saved in the browser.");
    }

    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch (error) {
    console.error("Unable to persist the QuickOrder cart to localStorage.", error);
    storageError =
      "Keranjang hanya tersimpan sementara karena penyimpanan browser tidak tersedia.";
  }

  snapshot = {
    ...snapshot,
    items,
    isHydrated: true,
    storageError,
  };
  emitChange();
}

export function CartProvider({ children }: { children: ReactNode }) {
  const cart = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    hydrateCart();
  }, []);

  const addItem = useCallback((product: Product): AddItemResult => {
    if (product.stock < 1) {
      return "unavailable";
    }

    const currentItems = snapshot.items;
    const existing = currentItems.find((item) => item.productId === product.id);
    const previousQuantity = existing?.quantity ?? 0;
    const quantity = Math.min(previousQuantity + 1, product.stock);

    if (
      existing &&
      quantity === existing.quantity &&
      existing.stock === product.stock
    ) {
      return "at-limit";
    }

    const nextItem: CartItem = {
      productId: product.id,
      name: product.name,
      price: product.price,
      imageUrl: product.image_url,
      quantity,
      stock: product.stock,
    };

    commitItems(
      existing
        ? currentItems.map((item) =>
            item.productId === product.id ? nextItem : item,
          )
        : [...currentItems, nextItem],
    );

    return quantity > previousQuantity ? "added" : "at-limit";
  }, []);

  const setQuantity = useCallback((productId: string, quantity: number) => {
    if (!Number.isFinite(quantity)) {
      return;
    }

    const currentItems = snapshot.items;
    const currentItem = currentItems.find((item) => item.productId === productId);
    if (!currentItem) {
      return;
    }

    const boundedQuantity = Math.max(
      1,
      Math.min(currentItem.stock, Math.floor(quantity)),
    );
    if (boundedQuantity === currentItem.quantity) {
      return;
    }

    commitItems(
      currentItems.map((item) =>
        item.productId === productId
          ? { ...item, quantity: boundedQuantity }
          : item,
      ),
    );
  }, []);

  const removeItem = useCallback((productId: string) => {
    const currentItems = snapshot.items;
    const nextItems = currentItems.filter(
      (item) => item.productId !== productId,
    );

    if (nextItems.length !== currentItems.length) {
      commitItems(nextItems);
    }
  }, []);

  const clear = useCallback(() => {
    if (snapshot.items.length > 0) {
      commitItems([]);
    }
  }, []);

  const totalItems = useMemo(
    () => cart.items.reduce((total, item) => total + item.quantity, 0),
    [cart.items],
  );
  const totalPrice = useMemo(
    () => cart.items.reduce((total, item) => total + item.price * item.quantity, 0),
    [cart.items],
  );

  const value = useMemo(
    () => ({
      ...cart,
      totalItems,
      totalPrice,
      addItem,
      setQuantity,
      removeItem,
      clear,
    }),
    [addItem, cart, clear, removeItem, setQuantity, totalItems, totalPrice],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider.");
  }

  return context;
}
