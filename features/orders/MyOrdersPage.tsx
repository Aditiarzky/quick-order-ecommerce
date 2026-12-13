"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StorefrontHeader } from "@/features/cart/StorefrontHeader";
import { useMyOrders } from "@/features/orders/MyOrdersContext";
import { createClient } from "@/lib/supabase/client";
import { formatCurrency, formatDate } from "@/lib/format";
import { qk } from "@/lib/queryKeys";
import { startNavigationProgress } from "@/components/shared/NavigationProgress";
import {
  guestOrderSummariesSchema,
  guestOrderDetailSchema,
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
  pending: "border-[#c17a31] bg-[#fff9ed] text-[#7b4a1b]",
  processing: "border-[#175c9c] bg-[#eef4f8] text-[#175c9c]",
  completed: "border-[#3f6b51] bg-[#f1f6f3] text-[#31553f]",
  cancelled: "border-[#9b3d32] bg-[#fbf0ed] text-[#7b2f27]",
};

const paymentMethodLabels: Record<PaymentMethod, string> = {
  cod: "COD",
  transfer: "Transfer bank",
};

const paymentStatusLabels: Record<PaymentStatus, string> = {
  pending: "Menunggu pembayaran",
  unpaid: "Belum dibayar",
  paid: "Sudah dibayar",
};

function SavedOrderRow({
  order,
  onRemove,
}: {
  order: GuestOrderSummary;
  onRemove: () => void;
}) {
  return (
    <Card className="flex flex-col gap-4 border-[#d9dedb] bg-white p-4 transition-colors hover:border-[#175c9c] sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/order/${encodeURIComponent(order.order_code)}`}
            className="font-mono text-sm font-bold tracking-wide text-[#1d252b] underline-offset-4 hover:text-[#175c9c] hover:underline"
          >
            {order.order_code}
          </Link>
          <span
            className={`inline-flex items-center border px-2 py-0.5 text-[0.7rem] font-semibold ${orderStatusStyles[order.status]}`}
          >
            {orderStatusLabels[order.status]}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#59666c]">
          <span>{formatDate(order.created_at)}</span>
          <span aria-hidden="true">·</span>
          <span>{paymentMethodLabels[order.payment_method]}</span>
          <span aria-hidden="true">·</span>
          <span
            className={
              order.payment_status === "paid"
                ? "font-medium text-[#31553f]"
                : "text-[#59666c]"
            }
          >
            {paymentStatusLabels[order.payment_status]}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-[#e4e6e2] pt-3 sm:justify-end sm:border-t-0 sm:pt-0">
        <p className="text-sm font-bold tabular-nums text-[#1d252b] sm:mr-2">
          {formatCurrency(order.total_amount)}
        </p>

        <div className="flex items-center gap-1.5">
          <Link
            href={`/order/${encodeURIComponent(order.order_code)}`}
            className="inline-flex min-h-9 items-center gap-1.5 border border-[#b8c0bd] bg-white px-3 text-xs font-semibold text-[#1d252b] transition-colors hover:border-[#175c9c] hover:text-[#175c9c]"
          >
            Detail
            <ArrowRight aria-hidden="true" size={14} />
          </Link>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onRemove}
            aria-label={`Hapus kode ${order.order_code} dari daftar`}
            className="text-[#8b3c32] hover:bg-[#f8eeeb] hover:text-[#8b3c32]"
          >
            <Trash2 aria-hidden="true" size={15} />
          </Button>
        </div>
      </div>
    </Card>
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
    <Card className="flex flex-col gap-3 border-dashed border-[#c5cbc9] bg-[#f5f6f3] p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-2.5">
        <AlertCircle
          aria-hidden="true"
          size={16}
          className="mt-0.5 shrink-0 text-[#7b4a1b]"
        />
        <div className="min-w-0">
          <p className="font-mono text-sm font-semibold text-[#1d252b]">
            {code}
          </p>
          <p className="mt-0.5 text-xs text-[#59666c]">
            Data pesanan tidak ditemukan atau sudah tidak tersedia.
          </p>
        </div>
      </div>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onRemove}
        className="w-fit shrink-0 gap-1.5 text-xs text-[#8b3c32] hover:bg-[#f8eeeb] hover:text-[#8b3c32]"
      >
        <Trash2 aria-hidden="true" size={14} />
        Hapus
      </Button>
    </Card>
  );
}
export function MyOrdersPage() {
  const router = useRouter();
  const {
    codes,
    isHydrated,
    storageError,
    rememberOrderCode,
    removeOrderCode,
  } = useMyOrders();
  const [trackError, setTrackError] = useState<string | null>(null);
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
    setTrackError(null);

    try {
      const { data, error } = await createClient().rpc("get_order_by_code", {
        p_code: code,
      });

      if (error) throw error;
      if (data === null) {
        setTrackError("Pesanan dengan kode tersebut tidak ditemukan.");
        return;
      }

      const result = guestOrderDetailSchema.safeParse(data);
      if (!result.success) {
        setTrackError("Data pesanan memiliki format yang tidak valid.");
        return;
      }

      const saved = rememberOrderCode(result.data.order_code);
      if (!saved) {
        toast.warning(
          "Kode tetap akan dilacak, tetapi tidak dapat disimpan di browser ini.",
        );
      } else {
        toast.success(
          `Kode ${result.data.order_code} disimpan di Pesanan Saya.`,
        );
      }

      startNavigationProgress();
      router.push(`/order/${encodeURIComponent(result.data.order_code)}`);
    } catch (error) {
      console.error("QuickOrder order lookup failed.", error);
      setTrackError(
        "Pesanan belum dapat dicari. Periksa koneksi lalu coba lagi.",
      );
    }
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
      className="relative isolate min-h-screen bg-[#fafaf8] text-[#1d252b]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-80 bg-linear-to-b from-[#175c9c]/10 via-[#175c9c]/4 to-transparent"
      />

      <div className="relative z-10">
        <StorefrontHeader />
        <main className="mx-auto max-w-[900px] px-4 pb-16 pt-8 sm:px-8 sm:pt-11">
          <header className="border-b border-[#d9dedb] pb-5">
            <h1 className=" text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
              Pesanan Saya
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#59666c]">
              Pantau status pesanan yang tersimpan di perangkat ini atau
              masukkan kode pesanan lain.
            </p>
          </header>

          {storageError && (
            <p
              role="alert"
              className="mt-5 border border-[#c17a31] border-l-4 bg-[#fff9ed] px-4 py-3 text-sm text-[#583a1d]"
            >
              {storageError}
            </p>
          )}

          <Card className="mt-7 border-[#d9dedb] bg-white p-4 sm:p-5">
            <form
              noValidate
              onSubmit={handleSubmit(trackOrder)}
              className="space-y-2"
            >
              <Label htmlFor="order-code" className="text-xs font-semibold">
                Lacak dengan kode pesanan
              </Label>

              <div className="sm:flex sm:items-center sm:gap-3">
                <div className="relative min-w-0 flex-1">
                  <Search
                    aria-hidden="true"
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#59666c]"
                  />
                  <Input
                    id="order-code"
                    autoComplete="off"
                    autoCapitalize="characters"
                    placeholder="QO-XXXXXX"
                    aria-invalid={Boolean(errors.code)}
                    aria-describedby={
                      errors.code ? "order-code-error" : undefined
                    }
                    className="h-11 border-[#b8c0bd] bg-white pl-9 font-mono text-sm uppercase tracking-wider placeholder:font-sans placeholder:normal-case placeholder:tracking-normal focus-visible:border-[#175c9c]"
                    {...register("code")}
                  />
                </div>

                <Button
                  type="submit"
                  disabled={!isHydrated || isSubmitting}
                  className="mt-3 min-h-11 w-full shrink-0 gap-2 bg-[#175c9c] px-5 text-white hover:bg-[#104a7d] sm:mt-0 sm:w-auto"
                >
                  Lacak pesanan
                  <ArrowRight aria-hidden="true" size={16} />
                </Button>
              </div>

              {errors.code?.message && (
                <p
                  id="order-code-error"
                  role="alert"
                  className="text-sm text-[#9b3d32]"
                >
                  {errors.code.message}
                </p>
              )}
              {trackError && (
                <p role="alert" className="text-sm text-[#9b3d32]">
                  {trackError}
                </p>
              )}
            </form>
          </Card>

          <section className="mt-9" aria-labelledby="saved-orders-heading">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-baseline gap-2.5 md:flex-row flex-col ">
                <h2 id="saved-orders-heading" className="text-lg font-semibold">
                  Pesanan tersimpan
                </h2>
                {isHydrated && codes.length > 0 && (
                  <span className="text-xs tabular-nums text-[#59666c]">
                    {codes.length} kode
                  </span>
                )}
              </div>

              {isHydrated && codes.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={ordersQuery.isFetching}
                  onClick={() => void ordersQuery.refetch()}
                  className="gap-1.5 text-xs text-[#36424a] hover:text-[#175c9c]"
                >
                  <RefreshCw
                    aria-hidden="true"
                    size={14}
                    className={
                      ordersQuery.isFetching
                        ? "motion-safe:animate-spin"
                        : undefined
                    }
                  />
                  Perbarui
                </Button>
              )}
            </div>

            {!isHydrated || (codes.length > 0 && ordersQuery.isPending) ? (
              <div
                role="status"
                className="mt-4 space-y-3 motion-safe:animate-pulse"
                aria-label="Memuat pesanan"
              >
                <div className="h-24 border border-[#d9dedb] bg-[#f0f1ee]" />
                <div className="h-24 border border-[#d9dedb] bg-[#f0f1ee]" />
              </div>
            ) : ordersQuery.isError ? (
              <div
                role="alert"
                className="mt-4 border border-[#b65b4d] bg-[#fbf0ed] px-4 py-4 text-sm text-[#7b2f27]"
              >
                <p>
                  Daftar pesanan belum dapat dimuat. Periksa koneksi lalu coba
                  lagi.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void ordersQuery.refetch()}
                  className="mt-3 border-[#175c9c] bg-white text-[#175c9c] hover:bg-[#eef4f8]"
                >
                  Coba lagi
                </Button>
              </div>
            ) : codes.length === 0 ? (
              <div className="mt-4 border border-dashed border-[#b8c0bd] bg-white px-6 py-10 text-center">
                <p className="font-semibold text-[#1d252b]">
                  Belum ada pesanan tersimpan
                </p>
                <p className="mt-1.5 text-sm leading-6 text-[#59666c]">
                  Pesanan yang dibuat di perangkat ini akan muncul otomatis di
                  sini setelah checkout.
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
              <ul className="mt-4 space-y-3">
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
    </div>
  );
}
