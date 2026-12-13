"use client";

import { Suspense, useState, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { Toaster } from "@/components/ui/sonner";
import { CartProvider } from "@/features/cart/CartContext";
import { MyOrdersProvider } from "@/features/orders/MyOrdersContext";
import { NavigationProgress } from "@/components/shared/NavigationProgress";
import { createQueryClient } from "@/lib/queryClient";

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <Suspense fallback={null}>
        <NavigationProgress />
      </Suspense>
      <MyOrdersProvider>
        <CartProvider>{children}</CartProvider>
      </MyOrdersProvider>
      <Toaster />
      {process.env.NODE_ENV === "development" && <ReactQueryDevtools />}
    </QueryClientProvider>
  );
}
