"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";

export function useOrdersRealtime(onOrderChange: () => void) {
  const queryClient = useQueryClient();

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("admin-orders-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        (payload) => {
          void queryClient.invalidateQueries({ queryKey: ["admin"] });
          onOrderChange();

          if (payload.eventType !== "INSERT") {
            return;
          }

          const orderCode = payload.new.order_code;

          toast.success(
            typeof orderCode === "string"
              ? `Pesanan baru: ${orderCode}`
              : "Pesanan baru masuk.",
          );
        },
      )
      .subscribe((channelStatus, error) => {
        if (
          channelStatus === "CHANNEL_ERROR" ||
          channelStatus === "TIMED_OUT"
        ) {
          console.error(
            `QuickOrder orders Realtime subscription ${channelStatus}.`,
            error,
          );
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [onOrderChange, queryClient]);
}
