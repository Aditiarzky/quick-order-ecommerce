"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StorefrontHeader } from "@/features/cart/StorefrontHeader";
import { useCart } from "@/features/cart/CartContext";
import { useMyOrders } from "@/features/orders/MyOrdersContext";
import { createClient } from "@/lib/supabase/client";
import { formatCurrency } from "@/lib/format";
import { qk } from "@/lib/queryKeys";
import {
  guestOrderDetailSchema,
  orderCodeSchema,
} from "@/lib/validators";
import type {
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

export function OrderConfirmationPage({ code }: { code: string }) {
  const parsedCode = orderCodeSchema.safeParse(code);
  const normalizedCode = parsedCode.success ? parsedCode.data : code;
  const { storageError: cartStorageError } = useCart();
  const { storageError: orderCodesStorageError } = useMyOrders();
  const orderQuery = useQuery({
    queryKey: qk.order(normalizedCode),
    enabled: parsedCode.success,
    retry: false,
    refetchInterval: 15_000,
    queryFn: async () => {
      if (!parsedCode.success) {
        throw new Error("Invalid order code.");
      }

      const { data, error } = await createClient().rpc("get_order_by_code", {
        p_code: parsedCode.data,
      });

      if (error) {
        throw error;
      }
      if (data === null) {
        return null;
      }

      const result = guestOrderDetailSchema.safeParse(data);
      if (!result.success) {
        console.error(
          "Guest order lookup returned data with an invalid shape.",
          result.error,
        );
        throw new Error("Data pesanan memiliki format yang tidak valid.");
      }

      return result.data;
    },
  });

  const storageWarning = cartStorageError ?? orderCodesStorageError;

  return (
    <div
      data-storefront
      className="min-h-screen bg-[#fafaf8] text-[#1d252b]"
    >
      <StorefrontHeader />
      <main className="mx-auto max-w-[900px] px-4 pb-16 pt-8 sm:px-8 sm:pt-12">
        {!parsedCode.success ? (
          <OrderNotFound />
        ) : orderQuery.isPending ? (
          <p className="py-12 text-sm text-[#59666c]" aria-live="polite">
            Memuat detail pesanan...
          </p>
        ) : orderQuery.isError ? (
          <div
            role="alert"
            className="border border-[#b65b4d] bg-[#fbf0ed] px-4 py-4 text-sm text-[#7b2f27]"
          >
            Detail pesanan belum dapat dimuat. Periksa koneksi lalu coba lagi.
            <Button
              type="button"
              variant="outline"
              onClick={() => void orderQuery.refetch()}
              className="mt-4 border-[#175c9c] text-[#175c9c]"
            >
              Coba lagi
            </Button>
          </div>
        ) : !orderQuery.data ? (
          <OrderNotFound />
        ) : (
          <>
            <div className="flex items-start gap-4 border-b border-[#d9dedb] pb-5">
              <span className="mt-1 flex size-10 shrink-0 items-center justify-center border border-[#3f6b51] text-[#3f6b51]">
                <AlertCircle aria-hidden="true" size={20} />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#3f6b51]">
                  Pesanan berhasil dibuat
                </p>
                <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
                  Kode {orderQuery.data.order_code}
                </h1>
                <p className="mt-2 text-sm text-[#59666c]">
                  Simpan kode ini untuk melihat kembali pesanan Anda.
                </p>
              </div>
            </div>

            {storageWarning && (
              <p
                role="alert"
                className="mt-5 border border-[#c17a31] bg-[#fff9ed] px-4 py-3 text-sm text-[#583a1d]"
              >
                {storageWarning}
              </p>
            )}

            <section className="mt-8" aria-labelledby="order-summary-heading">
              <h2 id="order-summary-heading" className="text-lg font-semibold">
                Detail pesanan
              </h2>
              <dl className="mt-4 grid gap-4 border-y border-[#d9dedb] py-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs uppercase tracking-wide text-[#59666c]">
                    Pemesan
                  </dt>
                  <dd className="mt-1 font-medium">
                    {orderQuery.data.customer_name}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-[#59666c]">
                    Status pesanan
                  </dt>
                  <dd className="mt-2">
                    <span
                      className={`inline-flex border px-2 py-1 text-xs font-medium ${orderStatusStyles[orderQuery.data.status]}`}
                    >
                      {orderStatusLabels[orderQuery.data.status]}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-[#59666c]">
                    Pembayaran
                  </dt>
                  <dd className="mt-1 font-medium">
                    {paymentMethodLabels[orderQuery.data.payment_method]} ·{" "}
                    {paymentStatusLabels[orderQuery.data.payment_status]}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-[#59666c]">
                    Total pesanan
                  </dt>
                  <dd className="mt-1 font-semibold tabular-nums">
                    {formatCurrency(orderQuery.data.total_amount)}
                  </dd>
                </div>
              </dl>

              <ul className="divide-y divide-[#d9dedb]">
                {orderQuery.data.items.map((item, index) => (
                  <li
                    key={`${item.product_name}-${index}`}
                    className="flex justify-between gap-4 py-4 text-sm"
                  >
                    <span>
                      <span className="block font-medium">
                        {item.product_name}
                      </span>
                      <span className="mt-1 block text-xs text-[#59666c]">
                        {item.quantity} × {formatCurrency(item.unit_price)}
                      </span>
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums">
                      {formatCurrency(item.subtotal)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            {orderQuery.data.payment_method === "transfer" && (
              <section
                className="mt-8 border-y border-[#d9dedb] py-5"
                aria-labelledby="transfer-instructions-heading"
              >
                <h2
                  id="transfer-instructions-heading"
                  className="text-lg font-semibold"
                >
                  Instruksi transfer
                </h2>
                {process.env.NEXT_PUBLIC_BANK_NAME?.trim() &&
                process.env.NEXT_PUBLIC_BANK_ACCOUNT?.trim() &&
                process.env.NEXT_PUBLIC_BANK_HOLDER?.trim() ? (
                  <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-[#59666c]">
                        Bank
                      </dt>
                      <dd className="mt-1 font-medium">
                        {process.env.NEXT_PUBLIC_BANK_NAME}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-[#59666c]">
                        Nomor rekening
                      </dt>
                      <dd className="mt-1 font-medium tabular-nums">
                        {process.env.NEXT_PUBLIC_BANK_ACCOUNT}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-[#59666c]">
                        Atas nama
                      </dt>
                      <dd className="mt-1 font-medium">
                        {process.env.NEXT_PUBLIC_BANK_HOLDER}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-[#59666c]">
                        Total transfer
                      </dt>
                      <dd className="mt-1 font-semibold tabular-nums">
                        {formatCurrency(orderQuery.data.total_amount)}
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p
                    role="status"
                    className="mt-3 text-sm leading-6 text-[#59666c]"
                  >
                    Informasi rekening belum dikonfigurasi. Jangan lakukan
                    transfer sampai instruksi pembayaran tersedia.
                  </p>
                )}
              </section>
            )}

            <Link
              href="/"
              className="mt-7 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#175c9c] underline underline-offset-4 hover:text-[#104a7d]"
            >
              Kembali ke katalog
              <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </>
        )}
      </main>
    </div>
  );
}

function OrderNotFound() {
  return (
    <section className="py-12">
      <h1 className="text-3xl font-semibold tracking-[-0.035em]">
        Pesanan tidak ditemukan
      </h1>
      <p className="mt-3 text-sm text-[#59666c]">
        Periksa kembali kode pesanan, lalu coba lagi.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#175c9c] underline underline-offset-4 hover:text-[#104a7d]"
      >
        Kembali ke katalog
        <ArrowRight aria-hidden="true" size={16} />
      </Link>
    </section>
  );
}
