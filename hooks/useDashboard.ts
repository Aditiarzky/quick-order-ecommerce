"use client";

import { useQuery } from "@tanstack/react-query";
import { qk } from "@/lib/queryKeys";
import {
  dashboardSummarySchema,
  salesByDaySchema,
  topProductsSchema,
} from "@/lib/validators";
import { createClient } from "@/lib/supabase/client";

export type DashboardRange = {
  from: string;
  to: string;
};

export function useDashboard(range: DashboardRange) {
  return useQuery({
    queryKey: qk.dashboard(range),
    queryFn: async () => {
      const supabase = createClient();
      const [summaryResult, salesResult, productsResult] = await Promise.all([
        supabase.rpc("dashboard_summary", {
          p_from: range.from,
          p_to: range.to,
        }),
        supabase.rpc("sales_by_day", {
          p_from: range.from,
          p_to: range.to,
        }),
        supabase.rpc("top_products", {
          p_from: range.from,
          p_to: range.to,
          p_limit: 5,
        }),
      ]);

      if (summaryResult.error) {
        console.error(
          "QuickOrder dashboard_summary RPC failed.",
          summaryResult.error,
        );
        throw summaryResult.error;
      }

      if (salesResult.error) {
        console.error(
          "QuickOrder sales_by_day RPC failed.",
          salesResult.error,
        );
        throw salesResult.error;
      }

      if (productsResult.error) {
        console.error(
          "QuickOrder top_products RPC failed.",
          productsResult.error,
        );
        throw productsResult.error;
      }

      const summary = dashboardSummarySchema.safeParse(summaryResult.data);
      if (!summary.success) {
        console.error(
          "Dashboard summary RPC returned an invalid shape.",
          summary.error,
        );
        throw new Error("Data ringkasan dashboard memiliki format tidak valid.");
      }

      const sales = salesByDaySchema.safeParse(salesResult.data);
      if (!sales.success) {
        console.error(
          "Sales by day RPC returned an invalid shape.",
          sales.error,
        );
        throw new Error("Data tren penjualan memiliki format tidak valid.");
      }

      const products = topProductsSchema.safeParse(productsResult.data);
      if (!products.success) {
        console.error(
          "Top products RPC returned an invalid shape.",
          products.error,
        );
        throw new Error("Data produk terlaris memiliki format tidak valid.");
      }

      return {
        summary: summary.data,
        salesByDay: sales.data,
        topProducts: products.data,
      };
    },
  });
}
