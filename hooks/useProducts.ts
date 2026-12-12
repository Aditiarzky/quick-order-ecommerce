"use client";

import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { qk } from "@/lib/queryKeys";
import { productRecordSchema } from "@/lib/validators";

export function useProducts() {
  return useQuery({
    queryKey: qk.products(),
    queryFn: async () => {
      const { data, error } = await createClient()
        .from("products")
        .select(
          "id,name,description,price,stock,category,image_url,image_public_id,is_active,created_at",
        )
        .eq("is_active", true)
        .order("name", { ascending: true });

      if (error) {
        throw error;
      }

      const parsed = productRecordSchema.array().safeParse(data);
      if (!parsed.success) {
        throw new Error("Data produk dari Supabase memiliki format yang tidak valid.");
      }

      return parsed.data;
    },
  });
}
