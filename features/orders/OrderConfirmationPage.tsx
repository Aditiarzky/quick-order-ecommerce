"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  Copy,
  ReceiptText,
  SearchX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { StorefrontHeader } from "@/features/cart/StorefrontHeader";
import { PaymentProofUploader } from "@/features/checkout/PaymentProofUploader";
import { useCart } from "@/features/cart/CartContext";
import { useMyOrders } from "@/features/orders/MyOrdersContext";
import { createClient } from "@/lib/supabase/client";
import { formatCurrency } from "@/lib/format";
import { qk } from "@/lib/queryKeys";
import { guestOrderDetailSchema, orderCodeSchema } from "@/lib/validators";
import { startNavigationProgress } from "@/components/shared/NavigationProgress";
import type {
  GuestOrderDetail,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from "@/types/domain";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { useRouter } from "next/navigation";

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
  pending: "Menunggu pembayaran",
  unpaid: "Belum dibayar",
  paid: "Sudah dibayar",
};

export function OrderConfirmationPage({ code }: { code: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const parsedCode = orderCodeSchema.safeParse(code);
  const normalizedCode = parsedCode.success ? parsedCode.data : code;
  const { storageError: cartStorageError } = useCart();
  const { storageError: orderCodesStorageError } = useMyOrders();
  const [paymentProofUrl, setPaymentProofUrl] = useState<
    string | null | undefined
  >(undefined);
  const [isEditingProof, setIsEditingProof] = useState(false);
  const [isUploadingProof, setIsUploadingProof] = useState(false);
  const [isSubmittingProof, setIsSubmittingProof] = useState(false);
  const [proofError, setProofError] = useState<string | null>(null);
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

  const order = orderQuery.data as NonNullable<typeof orderQuery.data>;
  const currentProofUrl =
    paymentProofUrl === undefined
      ? order?.payment_proof_url ?? null
      : paymentProofUrl;
  const displayedOrderStatus =
    order?.status === "pending" && order.payment_method === "transfer"
      ? order.payment_proof_url
        ? "Menunggu verifikasi pembayaran"
        : "Menunggu pembayaran"
      : order
        ? orderStatusLabels[order.status]
        : "";
  const displayedPaymentStatus =
    order?.payment_method === "transfer" &&
    order.payment_status === "unpaid" &&
    order.payment_proof_url
      ? "Menunggu verifikasi"
      : order
        ? paymentStatusLabels[order.payment_status]
        : "";
  const storageWarning = cartStorageError ?? orderCodesStorageError;

  function handleBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }

    startNavigationProgress();
    router.push("/my-orders");
  }

  async function submitPaymentProof() {
    const submittedProofUrl = currentProofUrl;
    if (!submittedProofUrl || isUploadingProof || isSubmittingProof) return;
    setIsSubmittingProof(true);
    setProofError(null);
    try {
      const { data, error } = await createClient().rpc("submit_payment_proof", {
        p_code: normalizedCode,
        p_payment_proof_url: submittedProofUrl,
      });
      if (error) throw error;
      if (!data) throw new Error("Pesanan tidak dapat menerima bukti pembayaran.");
      queryClient.setQueryData<GuestOrderDetail | null>(
        qk.order(normalizedCode),
        (current) =>
          current
            ? { ...current, payment_proof_url: submittedProofUrl }
            : current,
      );
      setPaymentProofUrl(undefined);
      setIsEditingProof(false);
      await orderQuery.refetch();
      toast.success("Bukti pembayaran berhasil dikirim untuk verifikasi.");
    } catch (error) {
      console.error("QuickOrder payment proof submission failed.", error);
      setProofError(
        error instanceof Error
          ? error.message
          : "Bukti pembayaran belum dapat dikirim.",
      );
    } finally {
      setIsSubmittingProof(false);
    }
  }

  return (
    <div data-storefront className="min-h-screen bg-[#fafaf8] text-[#1d252b]">
      <StorefrontHeader />
      <main className="mx-auto max-w-[900px] px-4 pb-16 pt-8 sm:px-8 sm:pt-12">
        {!parsedCode.success ? (
          <OrderNotFound />
        ) : orderQuery.isPending ? (
          <div
            role="status"
            aria-label="Memuat detail pesanan"
            aria-live="polite"
            className="motion-safe:animate-pulse"
          >
            <div className="mb-4 h-7 w-20 bg-[#e8eae7]" />

            <div className="flex flex-col gap-4 border-b border-[#d9dedb] pb-6 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-4">
                <div className="mt-0.5 size-11 shrink-0 border border-[#d9dedb] bg-[#f0f1ee]" />
                <div className="space-y-2.5">
                  <div className="h-3 w-28 bg-[#e8eae7]" />
                  <div className="h-8 w-44 bg-[#e8eae7]" />
                  <div className="h-4 w-72 max-w-[70vw] bg-[#f0f1ee]" />
                </div>
              </div>
              <div className="h-8 w-24 shrink-0 border border-[#d9dedb] bg-[#f0f1ee]" />
            </div>

            <div className="mt-7 space-y-5">
              <div className="border border-[#d9dedb] bg-white p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3 border-b border-[#e4e6e2] pb-4">
                  <div className="space-y-2">
                    <div className="h-3 w-32 bg-[#e8eae7]" />
                    <div className="h-4 w-28 bg-[#e8eae7]" />
                  </div>
                  <div className="h-6 w-28 bg-[#f0f1ee]" />
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  {Array.from({ length: 3 }, (_, index) => (
                    <div key={index} className="space-y-2">
                      <div className="h-3 w-20 bg-[#f0f1ee]" />
                      <div className="h-5 w-32 bg-[#e8eae7]" />
                    </div>
                  ))}
                </div>
              </div>

              <div className="border border-[#d9dedb] bg-white p-5 sm:p-6">
                <div className="flex items-baseline justify-between gap-3 border-b border-[#e4e6e2] pb-3">
                  <div className="h-4 w-28 bg-[#e8eae7]" />
                  <div className="h-3 w-12 bg-[#f0f1ee]" />
                </div>

                <div className="divide-y divide-[#e4e6e2]">
                  {Array.from({ length: 2 }, (_, index) => (
                    <div
                      key={index}
                      className="flex items-start justify-between gap-4 py-3.5"
                    >
                      <div className="space-y-2">
                        <div className="h-4 w-44 bg-[#e8eae7]" />
                        <div className="h-3 w-24 bg-[#f0f1ee]" />
                      </div>
                      <div className="h-4 w-20 bg-[#e8eae7]" />
                    </div>
                  ))}
                </div>

                <div className="mt-1 flex items-center justify-between gap-4 border-t border-[#d9dedb] pt-4">
                  <div className="h-4 w-28 bg-[#e8eae7]" />
                  <div className="h-5 w-24 bg-[#e8eae7]" />
                </div>
              </div>
            </div>
          </div>
        ) : orderQuery.isError ? (
          <div
            role="alert"
            className="border border-[#b65b4d] bg-[#fbf0ed] p-4 text-sm text-[#7b2f27]"
          >
            <p>
              Detail pesanan belum dapat dimuat. Periksa koneksi lalu coba lagi.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void orderQuery.refetch()}
              className="mt-3 border-[#175c9c] bg-white text-[#175c9c] hover:bg-[#eef4f8]"
            >
              Coba lagi
            </Button>
          </div>
        ) : !orderQuery.data ? (
          <OrderNotFound />
        ) : (
          <>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleBack}
              className="mb-4 -ml-2 gap-1.5 text-xs font-medium text-[#36424a] hover:text-[#175c9c]"
            >
              <ArrowLeft aria-hidden="true" size={15} />
              Kembali
            </Button>

            <header className="flex flex-col gap-4 border-b border-[#d9dedb] pb-6 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-4">
                <span className="mt-0.5 flex size-11 shrink-0 items-center justify-center border border-[#d9dedb] bg-white text-[#175c9c]">
                  <ReceiptText aria-hidden="true" size={20} />
                </span>
                <div>
                  <p className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-[#175c9c]">
                    Detail transaksi
                  </p>
                  <h1 className="mt-1.5 font-mono text-2xl font-bold tracking-tight text-[#1d252b] sm:text-3xl">
                    {order.order_code}
                  </h1>
                  <p className="mt-1.5 text-sm leading-6 text-[#59666c]">
                    Simpan kode ini untuk melacak kembali status pesanan Anda.
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  void navigator.clipboard
                    ?.writeText(order.order_code)
                    .then(() => toast.success("Kode pesanan disalin."))
                    .catch(() => toast.error("Gagal menyalin kode pesanan."));
                }}
                className="w-fit shrink-0 gap-1.5 border-[#b8c0bd] bg-white text-xs font-semibold text-[#1d252b] hover:border-[#175c9c] hover:text-[#175c9c]"
              >
                <Copy aria-hidden="true" size={14} />
                Salin kode
              </Button>
            </header>

            {storageWarning && (
              <p
                role="alert"
                className="mt-5 border border-[#c17a31] bg-[#fff9ed] px-4 py-3 text-sm text-[#583a1d]"
              >
                {storageWarning}
              </p>
            )}

            <section
              className="mt-7 space-y-5"
              aria-labelledby="order-summary-heading"
            >
              <Card className="gap-0 border-[#d9dedb] bg-white p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e4e6e2] pb-4">
                  <div>
                    <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[#175c9c]">
                      Ringkasan transaksi
                    </p>
                    <h2
                      id="order-summary-heading"
                      className="mt-1 text-base font-semibold text-[#1d252b]"
                    >
                      Detail pesanan
                    </h2>
                  </div>

                  <span
                    className={`inline-flex items-center border px-2.5 py-1 text-xs font-semibold ${orderStatusStyles[order.status]}`}
                  >
                    {displayedOrderStatus}
                  </span>
                </div>

                <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-[0.68rem] font-semibold uppercase tracking-wide text-[#59666c]">
                      Pemesan
                    </dt>
                    <dd className="mt-1 font-medium text-[#1d252b]">
                      {order.customer_name}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[0.68rem] font-semibold uppercase tracking-wide text-[#59666c]">
                      Pembayaran
                    </dt>
                    <dd className="mt-1 font-medium text-[#1d252b]">
                      {paymentMethodLabels[order.payment_method]} ·{" "}
                      {displayedPaymentStatus}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[0.68rem] font-semibold uppercase tracking-wide text-[#59666c]">
                      Total pesanan
                    </dt>
                    <dd className="mt-1 text-base font-bold tabular-nums text-[#175c9c]">
                      {formatCurrency(order.total_amount)}
                    </dd>
                  </div>
                </dl>
              </Card>

              {order.payment_method === "transfer" && (
                <Card className="gap-0 border-[#d9dedb] bg-white p-5 sm:p-6">
                  <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[#175c9c]">
                    Pembayaran transfer
                  </p>
                  <h3 className="mt-1 text-base font-semibold text-[#1d252b]">
                    Instruksi pembayaran dan bukti transfer
                  </h3>
                  {process.env.NEXT_PUBLIC_BANK_NAME?.trim() &&
                  process.env.NEXT_PUBLIC_BANK_ACCOUNT?.trim() &&
                  process.env.NEXT_PUBLIC_BANK_HOLDER?.trim() ? (
                    <dl className="mt-4 grid gap-3 border-y border-[#e4e6e2] py-4 text-sm sm:grid-cols-3">
                      <div><dt className="text-xs text-[#59666c]">Bank</dt><dd className="mt-1 font-medium">{process.env.NEXT_PUBLIC_BANK_NAME}</dd></div>
                      <div><dt className="text-xs text-[#59666c]">Nomor rekening</dt><dd className="mt-1 font-medium tabular-nums">{process.env.NEXT_PUBLIC_BANK_ACCOUNT}</dd></div>
                      <div><dt className="text-xs text-[#59666c]">Atas nama</dt><dd className="mt-1 font-medium">{process.env.NEXT_PUBLIC_BANK_HOLDER}</dd></div>
                    </dl>
                  ) : (
                    <p className="mt-4 text-sm text-[#7b2f27]">Instruksi rekening belum tersedia. Hubungi toko.</p>
                  )}
                  {order.status === "cancelled" ? (
                    <p className="mt-4 border border-[#c17a31] bg-[#fff9ed] px-3 py-2 text-sm text-[#583a1d]">
                      Pesanan dibatalkan. Hubungi toko jika Anda perlu
                      menanyakan pembayaran.
                    </p>
                  ) : order.payment_status === "paid" ? (
                    <p className="mt-4 border border-[#3f6b51] bg-[#f1f7f2] px-3 py-2 text-sm text-[#31553f]">Pembayaran sudah diverifikasi admin.</p>
                  ) : order.status === "pending" ? (
                    order.payment_proof_url && !isEditingProof ? (
                      <div
                        role="status"
                        className="mt-4 border border-[#c17a31] bg-[#fff9ed] p-4 text-sm text-[#583a1d]"
                      >
                        <p className="font-semibold">
                          Bukti pembayaran sedang diverifikasi
                        </p>
                        <p className="mt-1 leading-6">
                          Admin akan memeriksa bukti Anda. Anda masih dapat
                          menggantinya sebelum pembayaran diverifikasi.
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-4">
                          <a
                            href={order.payment_proof_url}
                            target="_blank"
                            rel="noreferrer"
                            className="font-medium underline underline-offset-4"
                          >
                            Lihat bukti yang dikirim
                          </a>
                          <Button
                            type="button"
                            variant="outline"
                            disabled={isSubmittingProof}
                            onClick={() => {
                              setPaymentProofUrl(order.payment_proof_url);
                              setIsEditingProof(true);
                              setProofError(null);
                            }}
                            className="border-[#b8c0bd] bg-white text-[#1d252b]"
                          >
                            Ganti bukti
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-5 space-y-4">
                        <p className="text-sm leading-6 text-[#59666c]">
                          {order.payment_proof_url
                            ? "Unggah bukti pengganti. Bukti baru akan menggantikan bukti yang dikirim sebelumnya setelah Anda mengirimkannya."
                            : "Transfer sesuai total pesanan, lalu unggah bukti. Admin akan memverifikasi pembayaran sebelum pesanan diproses."}
                        </p>
                        <PaymentProofUploader
                          value={currentProofUrl}
                          onChange={(url) => {
                            setPaymentProofUrl(url);
                            setProofError(null);
                          }}
                          onUploadingChange={setIsUploadingProof}
                        />
                        {proofError && (
                          <p role="alert" className="text-sm text-[#9b3d32]">
                            {proofError}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            disabled={
                              !currentProofUrl ||
                              isUploadingProof ||
                              isSubmittingProof
                            }
                            onClick={() => void submitPaymentProof()}
                            className="bg-[#175c9c] text-white hover:bg-[#104a7d]"
                          >
                            {isSubmittingProof
                              ? "Mengirim bukti..."
                              : order.payment_proof_url
                                ? "Kirim bukti pengganti"
                                : "Kirim bukti pembayaran"}
                          </Button>
                          {order.payment_proof_url && (
                            <Button
                              type="button"
                              variant="outline"
                              disabled={isUploadingProof || isSubmittingProof}
                              onClick={() => {
                                setPaymentProofUrl(undefined);
                                setIsEditingProof(false);
                                setProofError(null);
                              }}
                              className="border-[#b8c0bd] bg-white text-[#1d252b]"
                            >
                              Batal mengganti
                            </Button>
                          )}
                        </div>
                      </div>
                    )
                  ) : (
                    <p className="mt-4 text-sm text-[#59666c]">
                      Pembayaran belum terverifikasi. Hubungi toko untuk
                      mendapatkan bantuan.
                    </p>
                  )}
                </Card>
              )}

              <Card className="gap-0 border-[#d9dedb] bg-white p-5 sm:p-6">
                <div className="flex items-baseline justify-between gap-3 border-b border-[#e4e6e2] pb-3">
                  <h3 className="text-base font-semibold text-[#1d252b]">
                    Produk dipesan
                  </h3>
                  <span className="text-xs tabular-nums text-[#59666c]">
                    {order.items.reduce((sum, item) => sum + item.quantity, 0)}{" "}
                    item
                  </span>
                </div>

                <ul className="divide-y divide-[#e4e6e2]">
                  {order.items.map((item, index) => (
                    <li
                      key={`${item.product_name}-${index}`}
                      className="flex items-start justify-between gap-4 py-3.5 text-sm"
                    >
                      <span className="min-w-0">
                        <span className="block font-medium text-[#1d252b]">
                          {item.product_name}
                        </span>
                        <span className="mt-0.5 block text-xs tabular-nums text-[#59666c]">
                          {item.quantity} × {formatCurrency(item.unit_price)}
                        </span>
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums text-[#1d252b]">
                        {formatCurrency(item.subtotal)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-1 flex items-baseline justify-between gap-4 border-t border-[#d9dedb] pt-4 text-sm">
                  <span className="font-semibold text-[#1d252b]">
                    Total pesanan
                  </span>
                  <span className="text-base font-bold tabular-nums text-[#175c9c]">
                    {formatCurrency(order.total_amount)}
                  </span>
                </div>
              </Card>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

function OrderNotFound() {
  return (
    <section
      aria-labelledby="order-not-found-heading"
      className="py-12 sm:py-16"
    >
      <span className="flex size-11 items-center justify-center border border-[#c17a31] bg-[#fff9ed] text-[#7b4a1b]">
        <SearchX aria-hidden="true" size={20} />
      </span>

      <p className="mt-5 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-[#7b4a1b]">
        Kode tidak terdaftar
      </p>
      <h1
        id="order-not-found-heading"
        className="mt-1.5 text-3xl font-semibold tracking-[-0.03em] text-[#1d252b] sm:text-4xl"
      >
        Pesanan tidak ditemukan
      </h1>
      <p className="mt-2.5 max-w-md text-sm leading-6 text-[#59666c]">
        Pastikan format kode sesuai (
        <span className="font-mono">QO-XXXXXX</span>) dan tidak ada huruf atau
        angka yang tertukar, lalu coba lacak ulang.
      </p>

      <div className="mt-7 flex flex-wrap items-center gap-3">
        <Link
          href="/my-orders"
          className="inline-flex min-h-11 items-center gap-2 bg-[#175c9c] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#104a7d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#175c9c]"
        >
          Lacak kode lain
          <ArrowRight aria-hidden="true" size={16} />
        </Link>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 border border-[#b8c0bd] bg-white px-4 text-sm font-semibold text-[#1d252b] transition-colors hover:border-[#175c9c] hover:text-[#175c9c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#175c9c]"
        >
          <ArrowLeft aria-hidden="true" size={16} />
          Kembali ke katalog
        </Link>
      </div>
    </section>
  );
}
