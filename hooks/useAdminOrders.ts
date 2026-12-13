"use client";

import { useQuery } from "@tanstack/react-query";
import { qk } from "@/lib/queryKeys";
import { createClient } from "@/lib/supabase/client";
import {
  adminOrdersSchema,
} from "@/lib/validators";
import type { OrderStatus } from "@/types/domain";

export type AdminOrderFilters = {
  from: string;
  to: string;
  status: OrderStatus | "all";
  search: string;
  page: number;
  pageSize: number;
};

function jakartaStartOfDay(date: string) {
  return new Date(`${date}T00:00:00.000+07:00`).toISOString();
}

function dayAfter(date: string) {
  const nextDay = new Date(`${date}T00:00:00.000Z`);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);
  return nextDay.toISOString().slice(0, 10);
}

function escapePostgrestSearch(value: string) {
  return value
    .replace(/[\\"]/g, "\\$&")
    .replace(/[%_*]/g, "\\$&");
}

export function useAdminOrders(
  filters: AdminOrderFilters,
  enabled = true,
) {
  return useQuery({
    queryKey: qk.adminOrders(filters),
    enabled,
    queryFn: async () => {
      const supabase = createClient();
      let query = supabase
        .from("orders")
        .select(
          "id, order_code, customer_name, customer_phone, payment_method, payment_proof_url, payment_status, status, total_amount, created_at, order_items(id, product_name, unit_price, quantity, subtotal)",
          { count: "exact" },
        );

      if (filters.from) {
        query = query.gte("created_at", jakartaStartOfDay(filters.from));
      }

      if (filters.to) {
        query = query.lt("created_at", jakartaStartOfDay(dayAfter(filters.to)));
      }

      if (filters.status !== "all") {
        query = query.eq("status", filters.status);
      }

      const search = filters.search
        .trim()
        .replace(/[\u0000-\u001f\u007f]/g, "");
      if (search) {
        const escapedSearch = escapePostgrestSearch(search);
        query = query.or(
          `order_code.ilike."%${escapedSearch}%",customer_name.ilike."%${escapedSearch}%"`,
        );
      }

      const { data, error, count } = await query
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(
          filters.page * filters.pageSize,
          (filters.page + 1) * filters.pageSize - 1,
        );

      if (error) {
        console.error("QuickOrder admin orders query failed.", error);
        throw error;
      }

      if (count === null) {
        const countError = new Error(
          "Data jumlah pesanan tidak tersedia dari server.",
        );
        console.error("Admin orders query returned no exact count.");
        throw countError;
      }

      const orders = adminOrdersSchema.safeParse(data);
      if (!orders.success) {
        console.error(
          "Admin orders query returned an invalid shape.",
          orders.error,
        );
        throw new Error("Data pesanan memiliki format tidak valid.");
      }

      return { orders: orders.data, count };
    },
  });
}
