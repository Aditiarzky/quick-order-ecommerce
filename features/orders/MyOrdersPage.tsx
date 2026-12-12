"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StorefrontHeader } from "@/features/cart/StorefrontHeader";
import { useMyOrders } from "@/features/orders/MyOrdersContext";
import { createClient } from "@/lib/supabase/client";
import { formatCurrency, formatDate } from "@/lib/format";
import { qk } from "@/lib/queryKeys";
import {
  guestOrderSummariesSchema,
  trackCodeSchema,
  type TrackCodeValues,
} from "@/lib/validators";
import type {
  GuestOrderSummary,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from "@/types/domain";

const orderStatusLabels: Record<OrderStatus, string> = {
  pending: "Menunggu diproses",
  processing: "Sedang diproses",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

const orderStatusStyles: Record<OrderStatus, string> = {
  pending: "border-[#c17a31] text-[#7b4a1b]",
  processing: "border-[#175c9c] text-[#175c9c]",
  completed: "border-[#3f6b51] text-[#31553f]",
  cancelled: "border-[#9b3d32] text-[#7b2f27]",
};

const paymentMethodLabels: Record<PaymentMethod, string> = {
  cod: "COD",
  transfer: "Transfer bank",
};

const paymentStatusLabels: Record<PaymentStatus, string> = {
  unpaid: "Belum dibayar",
  paid: "Sudah dibayar",
};

export function MyOrdersPage() {
  const router = useRouter();
  const {
    codes,
    isHydrated,
    storageError,
    rememberOrderCode,
    removeOrderCode,
  } = useMyOrders();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TrackCodeValues>({
    resolver: zodResolver(trackCodeSchema),
    defaultValues: { code: "" },
  });
  const ordersQuery = useQuery({
    queryKey: qk.myOrders(codes),
    enabled: isHydrated && codes.length > 0,
    retry: false,
    refetchInterval: 15_000,
    queryFn: async () => {
      const { data, error } = await createClient().rpc("get_orders_by_codes", {
        p_codes: codes,
      });

      if (error) {
        console.error("QuickOrder get_orders_by_codes RPC failed.", error);
        throw error;
      }

      const result = guestOrderSummariesSchema.safeParse(data);
      if (!result.success) {
        console.error(
          "Guest order list returned data with an invalid shape.",
          result.error,
        );
        throw new Error("Data pesanan memiliki format yang tidak valid.");
      }

      return result.data;
    },
  });

  async function trackOrder({ code }: TrackCodeValues) {
    const saved = rememberOrderCode(code);
    if (!saved) {
      toast.warning(
        "Kode tetap akan dilacak, tetapi tidak dapat disimpan di browser ini.",
      );
    } else {
      toast.success(`Kode ${code} disimpan di Pesanan Saya.`);
    }

    router.push(`/order/${encodeURIComponent(code)}`);
  }

  function forgetOrder(code: string) {
    const removed = removeOrderCode(code);
    if (removed) {
      toast.success(`Kode ${code} dihapus dari daftar.`);
    } else {
      toast.warning(
        "Kode dihapus dari tampilan ini, tetapi perubahan belum tersimpan.",
      );
    }
  }

  const summaries = ordersQuery.data ?? [];
  const summariesByCode = new Map(
    summaries.map((order) => [order.order_code, order]),
  );
  const missingCodes = codes.filter((code) => !summariesByCode.has(code));

  return (
    <div
      data-storefront
      className="min-h-screen bg-[#fafaf8] text-[#1d252b]"
    >
      <StorefrontHeader />
      <main className="mx-auto max-w-[900px] px-4 pb-16 pt-8 sm:px-8 sm:pt-12">
        <div className="border-b border-[#d9dedb] pb-5">
          <h1 className="text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
            Pesanan Saya
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#59666c]">
            Lihat status pesanan tersimpan atau masukkan kode untuk melacak
            pesanan lain.
          </p>
        </div>

        {storageError && (
          <p
            role="alert"
            className="mt-5 border border-[#c17a31] bg-[#fff9ed] px-4 py-3 text-sm text-[#583a1d]"
          >
            {storageError}
          </p>
        )}

        <form
          noValidate
          onSubmit={handleSubmit(trackOrder)}
          className="mt-7 border-y border-[#d9dedb] py-5 sm:flex sm:items-end sm:gap-4"
        >
          <div className="min-w-0 flex-1 space-y-2">
            <Label htmlFor="order-code">Kode pesanan</Label>
            <Input
              id="order-code"
              autoComplete="off"
              autoCapitalize="characters"
              placeholder="QO-XXXXXX"
              aria-invalid={Boolean(errors.code)}
              aria-describedby={errors.code ? "order-code-error" : undefined}
              {...register("code")}
            />
            {errors.code?.message && (
              <p
                id="order-code-error"
                role="alert"
                className="text-sm text-[#9b3d32]"
              >
                {errors.code.message}
              </p>
            )}
          </div>
          <Button
            type="submit"
            disabled={!isHydrated || isSubmitting}
            className="mt-4 w-full bg-[#175c9c] text-white hover:bg-[#104a7d] sm:mt-0 sm:w-auto"
          >
            Lacak pesanan
            <ArrowRight aria-hidden="true" size={16} />
          </Button>
        </form>

        <section className="mt-9" aria-labelledby="saved-orders-heading">
          <h2 id="saved-orders-heading" className="text-lg font-semibold">
            Pesanan tersimpan
          </h2>

          {!isHydrated || (codes.length > 0 && ordersQuery.isPending) ? (
            <div
              role="status"
              className="mt-4 animate-pulse space-y-3"
              aria-label="Memuat pesanan"
            >
              <div className="h-20 border-y border-[#d9dedb] bg-[#f0f1ee]" />
              <div className="h-20 border-y border-[#d9dedb] bg-[#f0f1ee]" />
            </div>
          ) : ordersQuery.isError ? (
            <div
              role="alert"
              className="mt-4 border border-[#b65b4d] bg-[#fbf0ed] px-4 py-4 text-sm text-[#7b2f27]"
            >
              Daftar pesanan belum dapat dimuat. Periksa koneksi lalu coba
              lagi.
              <Button
                type="button"
                variant="outline"
                onClick={() => void ordersQuery.refetch()}
                className="mt-4 border-[#175c9c] text-[#175c9c]"
              >
                Coba lagi
              </Button>
            </div>
          ) : codes.length === 0 ? (
            <div className="mt-4 border-y border-[#d9dedb] py-6">
              <p className="font-medium">Belum ada pesanan tersimpan.</p>
              <p className="mt-2 text-sm leading-6 text-[#59666c]">
                Pesanan yang dibuat di perangkat ini akan muncul di sini setelah
                checkout.
              </p>
              <Link
                href="/"
                className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#175c9c] underline underline-offset-4 hover:text-[#104a7d]"
              >
                Lihat katalog
                <ArrowRight aria-hidden="true" size={16} />
              </Link>
            </div>
          ) : (
            <ul className="mt-4">
              {summaries.map((order) => (
                <li key={order.order_code}>
                  <SavedOrderRow
                    order={order}
                    onRemove={() => forgetOrder(order.order_code)}
                  />
                </li>
              ))}
              {missingCodes.map((code) => (
                <li key={code}>
                  <MissingOrderRow
                    code={code}
                    onRemove={() => forgetOrder(code)}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}

function SavedOrderRow({
  order,
  onRemove,
}: {
  order: GuestOrderSummary;
  onRemove: () => void;
}) {
  return (
    <div className="flex flex-col gap-4 border-y border-[#d9dedb] py-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <Link
          href={`/order/${encodeURIComponent(order.order_code)}`}
          className="inline-flex min-h-8 items-center gap-2 font-semibold text-[#175c9c] underline underline-offset-4 hover:text-[#104a7d]"
        >
          {order.order_code}
          <ArrowRight aria-hidden="true" size={15} />
        </Link>
        <p className="mt-1 text-xs text-[#59666c]">
          {formatDate(order.created_at)} · {order.item_count} item
        </p>
        <p className="mt-2 text-sm text-[#36424a]">
          {paymentMethodLabels[order.payment_method]} ·{" "}
          {paymentStatusLabels[order.payment_status]}
        </p>
      </div>
      <div className="flex items-center justify-between gap-4 sm:justify-end">
        <div className="text-left sm:text-right">
          <p
            className={`inline-flex border px-2 py-1 text-xs font-medium ${orderStatusStyles[order.status]}`}
          >
            {orderStatusLabels[order.status]}
          </p>
          <p className="mt-2 font-semibold tabular-nums">
            {formatCurrency(order.total_amount)}
          </p>
        </div>
        <RemoveOrderButton code={order.order_code} onRemove={onRemove} />
      </div>
    </div>
  );
}

function MissingOrderRow({
  code,
  onRemove,
}: {
  code: string;
  onRemove: () => void;
}) {
  return (
    <div className="flex flex-col gap-4 border-y border-[#d9dedb] py-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <Link
          href={`/order/${encodeURIComponent(code)}`}
          className="inline-flex min-h-8 items-center gap-2 font-semibold text-[#175c9c] underline underline-offset-4 hover:text-[#104a7d]"
        >
          {code}
          <ArrowRight aria-hidden="true" size={15} />
        </Link>
        <p className="mt-1 text-sm text-[#9b3d32]">Pesanan tidak ditemukan.</p>
      </div>
      <RemoveOrderButton code={code} onRemove={onRemove} />
    </div>
  );
}

function RemoveOrderButton({
  code,
  onRemove,
}: {
  code: string;
  onRemove: () => void;
}) {
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      aria-label={`Hapus kode ${code} dari daftar`}
      onClick={onRemove}
      className="shrink-0 border-[#b8c0bd] text-[#36424a] hover:border-[#9b3d32] hover:text-[#7b2f27]"
    >
      <Trash2 aria-hidden="true" size={15} />
      Hapus
    </Button>
  );
}
