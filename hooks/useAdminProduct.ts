"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { qk } from "@/lib/queryKeys";
import {
  deleteCloudinaryImageBestEffort,
  getCloudinaryPublicId,
} from "@/lib/cloudinary";
import { productRecordSchema } from "@/lib/validators";
import type { AdminProductValues } from "@/hooks/useAdminProducts";
import type { Product } from "@/types/domain";

function toProductRecord(values: AdminProductValues) {
  return {
    ...values,
    description: values.description || null,
    category: values.category || null,
    image_url: values.image_url ?? null,
    image_public_id: values.image_public_id ?? null,
  };
}

export class ProductHasOrdersError extends Error {
  constructor() {
    super("Produk sudah pernah dipesan.");
    this.name = "ProductHasOrdersError";
  }
}

export function useAdminProduct(productId: string | null) {
  return useQuery({
    queryKey: qk.adminProduct(productId ?? "new"),
    enabled: productId !== null,
    queryFn: async () => {
      if (!productId) {
        throw new Error("ID produk tidak tersedia.");
      }

      const { data, error } = await createClient()
        .from("products")
        .select(
          "id,name,description,price,stock,category,image_url,image_public_id,is_active,created_at",
        )
        .eq("id", productId)
        .maybeSingle();

      if (error) {
        throw error;
      }
      if (!data) {
        throw new Error("Produk tidak ditemukan atau tidak dapat diakses.");
      }

      const parsed = productRecordSchema.safeParse(data);
      if (!parsed.success) {
        throw new Error("Data produk memiliki format yang tidak valid.");
      }

      return parsed.data;
    },
  });
}

export function useCreateAdminProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: AdminProductValues) => {
      const { data, error } = await createClient()
        .from("products")
        .insert(toProductRecord(values))
        .select("id")
        .single();

      if (error) {
        throw error;
      }

      return data.id;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["products"] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "products"] }),
      ]);
    },
  });
}

export function useUpdateAdminProduct(productId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      values,
      previousImageUrl,
      previousPublicId,
    }: {
      values: AdminProductValues;
      previousImageUrl: string | null;
      previousPublicId: string | null;
    }) => {
      const { data, error } = await createClient()
        .from("products")
        .update(toProductRecord(values))
        .eq("id", productId)
        .select("id")
        .single();

      if (error) {
        throw error;
      }

      const previousId =
        previousPublicId ?? getCloudinaryPublicId(previousImageUrl);
      const nextId = values.image_public_id ?? null;

      return {
        id: data.id,
        oldImageToDelete:
          previousId && previousId !== nextId ? previousId : null,
      };
    },
    onSuccess: async ({ oldImageToDelete }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["products"] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "products"] }),
        queryClient.invalidateQueries({
          queryKey: qk.adminProduct(productId),
        }),
      ]);
      await deleteCloudinaryImageBestEffort(oldImageToDelete);
    },
  });
}

export function useSetProductActive() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      productId,
      isActive,
    }: {
      productId: string;
      isActive: boolean;
    }) => {
      const { error } = await createClient()
        .from("products")
        .update({ is_active: isActive })
        .eq("id", productId)
        .select("id")
        .single();

      if (error) {
        throw error;
      }
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["products"] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "products"] }),
      ]);
    },
  });
}

export function useDeleteAdminProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (product: Product) => {
      const { error } = await createClient()
        .from("products")
        .delete()
        .eq("id", product.id)
        .select("id")
        .single();

      if (error?.code === "23503") {
        throw new ProductHasOrdersError();
      }
      if (error) {
        throw error;
      }

      return {
        publicId:
          product.image_public_id ?? getCloudinaryPublicId(product.image_url),
      };
    },
    onSuccess: async ({ publicId }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["products"] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "products"] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "product"] }),
      ]);
      await deleteCloudinaryImageBestEffort(publicId);
    },
  });
}
