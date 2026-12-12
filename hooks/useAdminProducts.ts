"use client";

import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { qk } from "@/lib/queryKeys";
import { productRecordSchema, productSchema } from "@/lib/validators";
import type { z } from "zod";

export type AdminProductFilters = {
  search: string;
  category: string;
  status: "all" | "active" | "inactive";
  page: number;
  pageSize: number;
};

export type AdminProductValues = z.infer<typeof productSchema>;

const productFields =
  "id,name,description,price,stock,category,image_url,image_public_id,is_active,created_at";

export function useAdminProducts(filters: AdminProductFilters, enabled = true) {
  return useQuery({
    queryKey: qk.adminProducts(filters),
    enabled,
    queryFn: async () => {
      const supabase = createClient();
      let productsRequest = supabase
        .from("products")
        .select(productFields, { count: "exact" })
        .order("created_at", { ascending: false })
        .order("id", { ascending: false });

      if (filters.search) {
        const search = filters.search.replace(/[\\%_]/g, "\\$&");
        productsRequest = productsRequest.ilike("name", `%${search}%`);
      }

      if (filters.category) {
        productsRequest = productsRequest.eq("category", filters.category);
      }

      if (filters.status === "active") {
        productsRequest = productsRequest.eq("is_active", true);
      } else if (filters.status === "inactive") {
        productsRequest = productsRequest.eq("is_active", false);
      }

      const start = filters.page * filters.pageSize;
      const [productsResult, categoriesResult] = await Promise.all([
        productsRequest.range(start, start + filters.pageSize - 1),
        supabase
          .from("products")
          .select("category")
          .not("category", "is", null)
          .order("category", { ascending: true }),
      ]);

      if (productsResult.error) {
        throw productsResult.error;
      }
      if (categoriesResult.error) {
        throw categoriesResult.error;
      }
      if (productsResult.count === null) {
        throw new Error("Jumlah produk belum dapat ditentukan.");
      }

      const parsedProducts = productRecordSchema
        .array()
        .safeParse(productsResult.data);
      if (!parsedProducts.success) {
        throw new Error("Data produk admin memiliki format yang tidak valid.");
      }

      return {
        products: parsedProducts.data,
        count: productsResult.count,
        categories: [
          ...new Set(
            categoriesResult.data
              .map(({ category }) => category)
              .filter((category): category is string => Boolean(category)),
          ),
        ],
      };
    },
  });
}
