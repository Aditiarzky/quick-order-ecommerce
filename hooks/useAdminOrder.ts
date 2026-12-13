"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { qk } from "@/lib/queryKeys";
import { adminOrderSchema } from "@/lib/validators";
import type { OrderStatus, PaymentStatus } from "@/types/domain";

const orderSelect =
  "id, order_code, customer_name, customer_phone, customer_address, note, payment_method, payment_proof_url, payment_status, status, total_amount, created_at, order_items(id, product_name, unit_price, quantity, subtotal)";

const adminOrderDetailSchema = adminOrderSchema.extend({
  customer_address: adminOrderSchema.shape.customer_name.nullable(),
  note: adminOrderSchema.shape.customer_name.nullable(),
});

export function useAdminOrder(code: string, enabled = true) {
  return useQuery({
    queryKey: qk.adminOrder(code),
    enabled,
    retry: false,
    queryFn: async () => {
      const { data, error } = await createClient()
        .from("orders")
        .select(orderSelect)
        .eq("order_code", code)
        .maybeSingle();

      if (error) {
        console.error("QuickOrder admin order query failed.", error);
        throw error;
      }

      if (data === null) {
        return null;
      }

      const result = adminOrderDetailSchema.safeParse(data);
      if (!result.success) {
        console.error("Admin order query returned an invalid shape.", result.error);
        throw new Error("Data pesanan memiliki format tidak valid.");
      }

      return result.data;
    },
  });
}

export function useVerifyTransferPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (orderId: string) => {
      const { data, error } = await createClient().rpc("verify_transfer_payment", { p_order_id: orderId });
      if (error) throw error;
      return data;
    },
    onSuccess: async (data: { order_code: string }) => {
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      await queryClient.invalidateQueries({ queryKey: qk.order(data.order_code) });
    },
  });
}

export function useStartProcessingOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (orderId: string) => {
      const { data, error } = await createClient().rpc("start_processing_order", { p_order_id: orderId });
      if (error) throw error;
      return data;
    },
    onSuccess: async (data: { order_code: string }) => {
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      await queryClient.invalidateQueries({ queryKey: qk.order(data.order_code) });
    },
  });
}
export function useCompleteOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (orderId: string) => {
      const { data, error } = await createClient().rpc("complete_order", { p_order_id: orderId });
      if (error) throw error;
      return data;
    },
    onSuccess: async (data: { order_code: string }) => {
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      await queryClient.invalidateQueries({ queryKey: qk.order(data.order_code) });
    },
  });
}

export function useUpdateAdminOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      status,
      paymentStatus,
      currentStatus,
    }: {
      id: string;
      status: OrderStatus;
      paymentStatus: PaymentStatus;
      currentStatus: OrderStatus;
    }) => {
      if (currentStatus === "cancelled" && status !== "cancelled") {
        throw new Error("Pesanan yang dibatalkan tidak dapat dibuka kembali.");
      }

      const { data, error } = await createClient()
        .from("orders")
        .update({ status, payment_status: paymentStatus })
        .eq("id", id)
        .select("id, order_code")
        .single();

      if (error) {
        console.error("QuickOrder admin order update failed.", error);
        if (
          error.code === "23514" &&
          error.message === "Cancelled orders cannot be reopened"
        ) {
          throw new Error(
            "Pesanan yang dibatalkan tidak dapat dibuka kembali.",
          );
        }
        throw error;
      }

      return data;
    },
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      await queryClient.invalidateQueries({ queryKey: qk.order(data.order_code) });
    },
  });
}
