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
import {
  maxSavedOrderCodes,
  orderCodeSchema,
  savedOrderCodesSchema,
} from "@/lib/validators";

const ORDER_CODES_STORAGE_KEY = "quickorder:order-codes";

type MyOrdersSnapshot = {
  codes: string[];
  isHydrated: boolean;
  storageError: string | null;
};

type MyOrdersContextValue = MyOrdersSnapshot & {
  rememberOrderCode: (code: string) => boolean;
  removeOrderCode: (code: string) => boolean;
};

const initialSnapshot: MyOrdersSnapshot = {
  codes: [],
  isHydrated: false,
  storageError: null,
};

let snapshot = initialSnapshot;
const listeners = new Set<() => void>();
const MyOrdersContext = createContext<MyOrdersContextValue | null>(null);

function emitChange() {
  listeners.forEach((listener) => listener());
}

function parseSavedCodes(value: string | null) {
  if (!value) {
    return [];
  }

  const parsed: unknown = JSON.parse(value);
  const result = savedOrderCodesSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error("Saved order codes did not match the expected format.");
  }

  return Array.from(new Set(result.data));
}

function hydrateOrderCodes() {
  if (typeof window === "undefined" || snapshot.isHydrated) {
    return;
  }

  try {
    snapshot = {
      codes: parseSavedCodes(window.localStorage.getItem(ORDER_CODES_STORAGE_KEY)),
      isHydrated: true,
      storageError: null,
    };
  } catch (error) {
    console.error("Unable to restore QuickOrder order codes from localStorage.", error);
    snapshot = {
      ...snapshot,
      isHydrated: true,
      storageError:
        "Kode pesanan tersimpan tidak dapat dibaca. Catat kode setelah membuat pesanan.",
    };
  }

  emitChange();
}

function handleStorageChange(event: StorageEvent) {
  if (event.key !== ORDER_CODES_STORAGE_KEY && event.key !== null) {
    return;
  }

  try {
    snapshot = {
      codes: parseSavedCodes(event.newValue),
      isHydrated: true,
      storageError: null,
    };
  } catch (error) {
    console.error("Unable to restore QuickOrder order codes after a storage event.", error);
    snapshot = {
      ...snapshot,
      storageError:
        "Kode pesanan dari tab lain tidak dapat dibaca. Muat ulang halaman untuk mencoba lagi.",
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

function persistOrderCode(code: string) {
  const result = orderCodeSchema.safeParse(code);
  if (!result.success) {
    throw new Error("The order service returned an invalid order code.");
  }

  const nextCodes = [
    result.data,
    ...snapshot.codes.filter((savedCode) => savedCode !== result.data),
  ].slice(0, maxSavedOrderCodes);
  let storageError: string | null = null;

  try {
    if (typeof window === "undefined") {
      throw new Error("Order codes can only be saved in the browser.");
    }

    window.localStorage.setItem(
      ORDER_CODES_STORAGE_KEY,
      JSON.stringify(nextCodes),
    );
  } catch (error) {
    console.error("Unable to persist QuickOrder order codes to localStorage.", error);
    storageError =
      "Pesanan berhasil dibuat, tetapi kode tidak tersimpan otomatis. Catat kode yang ditampilkan.";
  }

  snapshot = {
    codes: nextCodes,
    isHydrated: true,
    storageError,
  };
  emitChange();

  return storageError === null;
}

function removeSavedOrderCode(code: string) {
  const result = orderCodeSchema.safeParse(code);
  if (!result.success) {
    throw new Error("Cannot remove an invalid order code.");
  }

  const nextCodes = snapshot.codes.filter(
    (savedCode) => savedCode !== result.data,
  );
  let storageError: string | null = null;

  try {
    if (typeof window === "undefined") {
      throw new Error("Order codes can only be removed in the browser.");
    }

    window.localStorage.setItem(
      ORDER_CODES_STORAGE_KEY,
      JSON.stringify(nextCodes),
    );
  } catch (error) {
    console.error("Unable to remove QuickOrder order code from localStorage.", error);
    storageError =
      "Kode dihapus dari tampilan ini, tetapi perubahan tidak tersimpan. Periksa penyimpanan browser.";
  }

  snapshot = {
    codes: nextCodes,
    isHydrated: true,
    storageError,
  };
  emitChange();

  return storageError === null;
}

export function MyOrdersProvider({ children }: { children: ReactNode }) {
  const orders = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  useEffect(() => {
    hydrateOrderCodes();
  }, []);

  const rememberOrderCode = useCallback((code: string) => {
    return persistOrderCode(code);
  }, []);
  const removeOrderCode = useCallback((code: string) => {
    return removeSavedOrderCode(code);
  }, []);
  const value = useMemo(
    () => ({ ...orders, rememberOrderCode, removeOrderCode }),
    [orders, rememberOrderCode, removeOrderCode],
  );

  return (
    <MyOrdersContext.Provider value={value}>
      {children}
    </MyOrdersContext.Provider>
  );
}

export function useMyOrders() {
  const context = useContext(MyOrdersContext);
  if (!context) {
    throw new Error("useMyOrders must be used within a MyOrdersProvider.");
  }

  return context;
}
