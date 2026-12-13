"use client";

import { toast } from "sonner";
import {
  CheckCircle2,
  ExternalLink,
  LoaderCircle,
  Package,
  Play,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAdminOrder,
  useCompleteOrder,
  useStartProcessingOrder,
  useVerifyTransferPayment,
} from "@/hooks/useAdminOrder";
import { formatCurrency, formatDate } from "@/lib/format";
import type { OrderStatus } from "@/types/domain";

const orderStatusLabels: Record<OrderStatus, string> = {
  pending: "Menunggu",
  processing: "Diproses",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

const orderStatusStyles: Record<OrderStatus, string> = {
  pending: "border-[#c17a31] text-[#88531e]",
  processing: "border-[#175c9c] text-[#175c9c]",
  completed: "border-[#3f6b51] text-[#31543f]",
  cancelled: "border-[#9b3d32] text-[#7b2f27]",
};

const paymentStatusLabels = {
  pending: "Menunggu pembayaran",
  unpaid: "Belum dibayar",
  paid: "Dibayar",
} as const;

const paymentStatusStyles = {
  pending: "border-[#c17a31] text-[#88531e]",
  unpaid: "border-[#c17a31] text-[#88531e]",
  paid: "border-[#3f6b51] text-[#31543f]",
} as const;

function getPaymentStatusLabel(order: {
  payment_method: string;
  payment_status: keyof typeof paymentStatusLabels;
  payment_proof_url: string | null;
}) {
  return order.payment_method === "transfer" &&
    order.payment_status === "unpaid" &&
    order.payment_proof_url
    ? "Menunggu verifikasi"
    : paymentStatusLabels[order.payment_status];
}

export function AdminOrderDetail({ code }: { code: string }) {
  const orderQuery = useAdminOrder(code);
  const verifyPayment = useVerifyTransferPayment();
  const completeOrder = useCompleteOrder();
  const startProcessing = useStartProcessingOrder();

  if (orderQuery.isPending) {
    return <AdminOrderDetailSkeleton />;
  }

  if (orderQuery.isError) {
    return (
      <div
        role="alert"
        className="flex flex-col items-start gap-3 border border-[#b65b4d] bg-[#fbf0ed] px-4 py-5 text-[#7b2f27] sm:flex-row sm:items-center sm:justify-between sm:px-6"
      >
        <div>
          <h2 className="font-semibold">Detail pesanan belum dapat dimuat.</h2>
          <p className="mt-1 text-sm text-[#59666c]">
            Periksa koneksi atau akses admin, lalu coba lagi.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={orderQuery.isFetching}
          onClick={() => void orderQuery.refetch()}
          className="shrink-0 border-[#b65b4d] bg-white text-[#7b2f27] hover:bg-[#f8e6e2]"
        >
          {orderQuery.isFetching ? "Memuat..." : "Coba lagi"}
        </Button>
      </div>
    );
  }

  const order = orderQuery.data;
  if (!order) {
    return (
      <div
        role="status"
        className="flex flex-col items-center border border-[#d9dedb] bg-white px-4 py-10 text-center sm:px-6"
      >
        <div className="flex size-12 items-center justify-center bg-[#f0f1ee]">
          <Package aria-hidden="true" className="size-5 text-[#59666c]" />
        </div>
        <h2 className="mt-4 font-semibold text-[#1d252b]">
          Pesanan tidak ditemukan
        </h2>
        <p className="mt-1 max-w-md text-sm text-[#59666c]">
          Kode pesanan mungkin tidak valid atau sudah tidak tersedia.
        </p>
      </div>
    );
  }

  const canVerifyTransferPayment =
    order.status === "pending" &&
    order.payment_method === "transfer" &&
    order.payment_status !== "paid" &&
    Boolean(order.payment_proof_url);
  const canStartCodProcessing =
    order.status === "pending" && order.payment_method === "cod";
  const canCompleteOrder =
    order.status === "processing" &&
    (order.payment_method === "cod" || order.payment_status === "paid");
  const transferAwaitingVerification =
    order.status === "processing" &&
    order.payment_method === "transfer" &&
    order.payment_status === "unpaid";

  const workflowHeading =
    order.status === "completed"
      ? "Pesanan selesai"
      : order.status === "cancelled"
        ? "Pesanan dibatalkan"
        : order.status === "processing"
          ? transferAwaitingVerification
            ? "Status pesanan perlu ditinjau"
            : "Penyelesaian pesanan"
          : order.payment_method === "transfer"
            ? order.payment_status === "paid"
              ? "Pembayaran terverifikasi"
              : order.payment_proof_url
                ? "Verifikasi pembayaran"
                : "Menunggu pembayaran"
            : "Proses pesanan COD";
  const workflowDescription =
    order.status === "completed"
      ? "Pesanan ini telah diselesaikan."
      : order.status === "cancelled"
        ? "Pesanan dibatalkan dan tidak memiliki tindakan lanjutan."
        : order.status === "processing"
          ? transferAwaitingVerification
            ? "Pembayaran transfer belum terverifikasi. Penyelesaian pesanan ditahan sampai status pembayaran diperiksa."
            : "Pesanan sedang diproses. Tandai selesai setelah transaksi selesai."
          : order.payment_method === "transfer"
            ? order.payment_status === "paid"
              ? "Pembayaran sudah terverifikasi. Periksa status pesanan sebelum memulai proses."
              : order.payment_proof_url
                ? "Bukti pembayaran tersedia untuk diperiksa sebelum pesanan diproses."
                : "Menunggu pelanggan melakukan transfer dan mengunggah bukti pembayaran."
            : "Pesanan COD menunggu untuk mulai diproses.";

  const itemCount = order.order_items.reduce(
    (total, item) => total + item.quantity,
    0,
  );
  const paymentStatusLabel = getPaymentStatusLabel(order);

  return (
    <div className="space-y-5">
      {/* ============ HEADER CARD ============ */}
      <div className="border border-[#d9dedb] bg-white px-4 py-4 sm:px-6 sm:py-5">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-mono text-xl font-semibold tracking-tight text-[#1d252b] sm:text-2xl">
            {order.order_code}
          </h1>
          <span
            className={`inline-flex border px-2 py-0.5 text-[0.7rem] font-medium ${orderStatusStyles[order.status]}`}
          >
            {orderStatusLabels[order.status]}
          </span>
          <span
            className={`inline-flex border px-2 py-0.5 text-[0.7rem] font-medium ${paymentStatusStyles[order.payment_status]}`}
          >
            {paymentStatusLabel}
          </span>
        </div>
        <p className="mt-2 text-xs text-[#59666c]">
          Dibuat {formatDate(order.created_at)} ·{" "}
          {order.payment_method === "cod" ? "COD" : "Transfer bank"}
        </p>
        <div className="mt-3 flex items-baseline justify-between gap-3 border-t border-[#e5e9e6] pt-3">
          <span className="text-xs font-medium text-[#59666c]">
            Total pembayaran
          </span>
          <span className="text-lg font-semibold tabular-nums text-[#1d252b] sm:text-xl">
            {formatCurrency(order.total_amount)}
          </span>
        </div>
      </div>

      {/* ============ ITEM PESANAN ============ */}
      <section
        aria-labelledby="order-items-heading"
        className="border border-[#d9dedb] bg-white"
      >
        <header className="flex items-center justify-between gap-2 border-b border-[#e5e9e6] px-4 py-3 sm:px-6">
          <h2
            id="order-items-heading"
            className="text-sm font-semibold text-[#1d252b]"
          >
            Item pesanan
          </h2>
          <span className="bg-[#f0f1ee] px-2 py-0.5 text-[0.7rem] font-semibold tabular-nums text-[#36424a]">
            {itemCount} item
          </span>
        </header>
        <ul className="divide-y divide-[#e5e9e6]">
          {order.order_items.map((item) => (
            <li
              key={item.id}
              className="flex items-start justify-between gap-4 px-4 py-3 sm:px-6"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#1d252b]">
                  {item.product_name}
                </p>
                <p className="mt-0.5 text-xs tabular-nums text-[#59666c]">
                  {item.quantity} × {formatCurrency(item.unit_price)}
                </p>
              </div>
              <p className="shrink-0 text-sm font-semibold tabular-nums text-[#1d252b]">
                {formatCurrency(item.subtotal)}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* ============ PELANGGAN ============ */}
      <section
        aria-labelledby="customer-heading"
        className="border border-[#d9dedb] bg-white"
      >
        <header className="border-b border-[#e5e9e6] px-4 py-3 sm:px-6">
          <h2
            id="customer-heading"
            className="text-sm font-semibold text-[#1d252b]"
          >
            Pelanggan
          </h2>
        </header>
        <dl className="grid grid-cols-1 gap-x-4 gap-y-4 px-4 py-4 text-sm sm:grid-cols-2 sm:px-6">
          <div>
            <dt className="text-[0.7rem] uppercase tracking-wide text-[#59666c]">
              Nama
            </dt>
            <dd className="mt-1 font-medium text-[#1d252b]">
              {order.customer_name}
            </dd>
          </div>
          <div>
            <dt className="text-[0.7rem] uppercase tracking-wide text-[#59666c]">
              Telepon
            </dt>
            <dd className="mt-1 font-medium tabular-nums text-[#1d252b]">
              {order.customer_phone}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-[0.7rem] uppercase tracking-wide text-[#59666c]">
              Alamat
            </dt>
            <dd className="mt-1 whitespace-pre-wrap text-[#36424a]">
              {order.customer_address || "—"}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-[0.7rem] uppercase tracking-wide text-[#59666c]">
              Catatan
            </dt>
            <dd className="mt-1 whitespace-pre-wrap text-[#36424a]">
              {order.note || "—"}
            </dd>
          </div>
        </dl>
      </section>

      {/* ============ PEMBAYARAN ============ */}
      <section
        aria-labelledby="payment-heading"
        className="border border-[#d9dedb] bg-white"
      >
        <header className="border-b border-[#e5e9e6] px-4 py-3 sm:px-6">
          <h2
            id="payment-heading"
            className="text-sm font-semibold text-[#1d252b]"
          >
            Pembayaran
          </h2>
        </header>
        <dl className="grid grid-cols-2 gap-4 px-4 py-4 text-sm sm:px-6">
          <div>
            <dt className="text-[0.7rem] uppercase tracking-wide text-[#59666c]">
              Metode
            </dt>
            <dd className="mt-1 font-medium text-[#1d252b]">
              {order.payment_method === "cod" ? "COD" : "Transfer bank"}
            </dd>
          </div>
          <div>
            <dt className="text-[0.7rem] uppercase tracking-wide text-[#59666c]">
              Status
            </dt>
            <dd className="mt-1">
              <span
                className={`inline-flex border px-2 py-0.5 text-[0.7rem] font-medium ${paymentStatusStyles[order.payment_status]}`}
              >
                {paymentStatusLabel}
              </span>
            </dd>
          </div>
          {order.payment_method === "transfer" && (
            <div className="col-span-2">
              <dt className="text-[0.7rem] uppercase tracking-wide text-[#59666c]">
                Bukti transfer
              </dt>
              <dd className="mt-1">
                {order.payment_proof_url ? (
                  <a
                    href={order.payment_proof_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 border border-[#d9dedb] bg-white px-2.5 py-1 text-xs font-medium text-[#175c9c] transition-colors hover:border-[#175c9c] hover:bg-[#eef4fb] hover:text-[#10436f]"
                  >
                    <ExternalLink aria-hidden="true" className="size-3" />
                    Lihat bukti transfer
                  </a>
                ) : (
                  <span className="text-xs font-medium text-[#7b2f27]">
                    Belum diunggah
                  </span>
                )}
              </dd>
            </div>
          )}
        </dl>
      </section>

      {/* ============ WORKFLOW ============ */}
      <section
        aria-labelledby="order-workflow-heading"
        className="border border-[#d9dedb] bg-white"
      >
        <header className="border-b border-[#e5e9e6] px-4 py-3 sm:px-6">
          <h2
            id="order-workflow-heading"
            className="text-sm font-semibold text-[#1d252b]"
          >
            {workflowHeading}
          </h2>
        </header>
        <div className="space-y-4 px-4 py-4 sm:px-6">
          <p className="text-sm leading-6 text-[#59666c]">
            {workflowDescription}
          </p>

          {canStartCodProcessing && (
            <Button
              type="button"
              className="w-full gap-2 bg-[#175c9c] text-white hover:bg-[#104a7d] sm:w-auto"
              disabled={startProcessing.isPending}
              onClick={() =>
                void startProcessing
                  .mutateAsync(order.id)
                  .then(() => toast.success("Pesanan mulai diproses."))
                  .catch((error) =>
                    toast.error(
                      error instanceof Error
                        ? error.message
                        : "Pesanan belum dapat diproses.",
                    ),
                  )
              }
            >
              {startProcessing.isPending ? (
                <LoaderCircle
                  aria-hidden="true"
                  size={16}
                  className="animate-spin"
                />
              ) : (
                <Play aria-hidden="true" size={16} />
              )}
              {startProcessing.isPending
                ? "Memproses..."
                : "Mulai proses pesanan"}
            </Button>
          )}

          {canVerifyTransferPayment && (
            <Button
              type="button"
              className="w-full gap-2 bg-[#175c9c] text-white hover:bg-[#104a7d] sm:w-auto"
              disabled={verifyPayment.isPending}
              onClick={() =>
                void verifyPayment
                  .mutateAsync(order.id)
                  .then(() =>
                    toast.success(
                      "Pembayaran diverifikasi dan pesanan diproses.",
                    ),
                  )
                  .catch((error) =>
                    toast.error(
                      error instanceof Error
                        ? error.message
                        : "Pembayaran belum dapat diverifikasi.",
                    ),
                  )
              }
            >
              {verifyPayment.isPending ? (
                <LoaderCircle
                  aria-hidden="true"
                  size={16}
                  className="animate-spin"
                />
              ) : (
                <ShieldCheck aria-hidden="true" size={16} />
              )}
              {verifyPayment.isPending
                ? "Memverifikasi..."
                : "Verifikasi pembayaran"}
            </Button>
          )}

          {canCompleteOrder && (
            <Button
              type="button"
              className="w-full gap-2 bg-[#3f6b51] text-white hover:bg-[#31553f] sm:w-auto"
              disabled={completeOrder.isPending}
              onClick={() =>
                void completeOrder
                  .mutateAsync(order.id)
                  .then(() => toast.success("Pesanan ditandai selesai."))
                  .catch((error) =>
                    toast.error(
                      error instanceof Error
                        ? error.message
                        : "Pesanan belum dapat diselesaikan.",
                    ),
                  )
              }
            >
              {completeOrder.isPending ? (
                <LoaderCircle
                  aria-hidden="true"
                  size={16}
                  className="animate-spin"
                />
              ) : (
                <CheckCircle2 aria-hidden="true" size={16} />
              )}
              {completeOrder.isPending
                ? "Menyimpan..."
                : "Tandai pesanan selesai"}
            </Button>
          )}
        </div>
      </section>
    </div>
  );
}

function AdminOrderDetailSkeleton() {
  return (
    <div role="status" aria-label="Memuat detail pesanan" className="space-y-5">
      <div className="border border-[#e5e9e6] bg-white px-4 py-4 sm:px-6">
        <Skeleton className="h-6 w-48 bg-[#e6e9e6]" />
        <Skeleton className="mt-2 h-3 w-40 bg-[#e6e9e6]" />
        <div className="mt-3 flex justify-between border-t border-[#e5e9e6] pt-3">
          <Skeleton className="h-3 w-24 bg-[#e6e9e6]" />
          <Skeleton className="h-4 w-28 bg-[#e6e9e6]" />
        </div>
      </div>
      {[1, 2, 3].map((index) => (
        <div key={index} className="border border-[#e5e9e6] bg-white">
          <div className="border-b border-[#e5e9e6] px-4 py-3 sm:px-6">
            <Skeleton className="h-4 w-32 bg-[#e6e9e6]" />
          </div>
          <div className="space-y-3 p-4 sm:p-6">
            <Skeleton className="h-3 w-full bg-[#e6e9e6]" />
            <Skeleton className="h-3 w-2/3 bg-[#e6e9e6]" />
          </div>
        </div>
      ))}
    </div>
  );
}
