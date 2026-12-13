"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminOrder, useUpdateAdminOrder } from "@/hooks/useAdminOrder";
import { formatCurrency, formatDate } from "@/lib/format";
import type { OrderStatus, PaymentStatus } from "@/types/domain";

const orderStatusLabels: Record<OrderStatus, string> = {
  pending: "Menunggu",
  processing: "Diproses",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

const paymentStatusLabels: Record<PaymentStatus, string> = {
  unpaid: "Belum dibayar",
  paid: "Dibayar",
};

function isOrderStatus(value: string | null): value is OrderStatus {
  return (
    value === "pending" ||
    value === "processing" ||
    value === "completed" ||
    value === "cancelled"
  );
}

function isPaymentStatus(value: string | null): value is PaymentStatus {
  return value === "unpaid" || value === "paid";
}

export function AdminOrderDetail({ code }: { code: string }) {
  const orderQuery = useAdminOrder(code);
  const updateOrder = useUpdateAdminOrder();
  const [status, setStatus] = useState<OrderStatus | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | null>(
    null,
  );

  if (orderQuery.isPending) {
    return <AdminOrderDetailSkeleton />;
  }

  if (orderQuery.isError) {
    return (
      <div
        role="alert"
        className="border border-[#b65b4d] bg-[#fbf0ed] px-4 py-5 text-[#7b2f27]"
      >
        <h1 className="font-semibold">Detail pesanan belum dapat dimuat.</h1>
        <p className="mt-1 text-sm">
          Periksa koneksi atau akses admin, lalu coba lagi.
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => void orderQuery.refetch()}
          className="mt-4 border-[#b65b4d] text-[#7b2f27]"
        >
          Coba lagi
        </Button>
      </div>
    );
  }

  const order = orderQuery.data;
  if (!order) {
    return (
      <div
        role="status"
        className="border-y border-[#d9dedb] bg-white px-4 py-8 sm:px-6"
      >
        <h1 className="font-semibold">Pesanan tidak ditemukan.</h1>
        <p className="mt-1 text-sm text-[#59666c]">
          Kode pesanan mungkin tidak valid atau sudah tidak tersedia.
        </p>
      </div>
    );
  }

  const currentOrder = order;
  const selectedStatus = status ?? currentOrder.status;
  const selectedPaymentStatus = paymentStatus ?? currentOrder.payment_status;
  const hasChanges =
    selectedStatus !== currentOrder.status ||
    selectedPaymentStatus !== currentOrder.payment_status;

  async function saveChanges() {
    try {
      await updateOrder.mutateAsync({
        id: currentOrder.id,
        status: selectedStatus,
        paymentStatus: selectedPaymentStatus,
        currentStatus: currentOrder.status,
      });
      setStatus(selectedStatus);
      setPaymentStatus(selectedPaymentStatus);
      toast.success(`Pesanan ${currentOrder.order_code} diperbarui.`);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Pesanan belum dapat diperbarui.",
      );
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 border-b border-[#d9dedb] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-[-0.035em]">
            {order.order_code}
          </h1>
          <p className="mt-2 text-sm text-[#59666c]">
            Dibuat {formatDate(order.created_at)}
          </p>
        </div>
        <p className="text-sm font-medium text-[#59666c]">
          Total {formatCurrency(order.total_amount)}
        </p>
      </div>

      <div className="space-y-8">
        <section
          aria-labelledby="order-items-heading"
          className="border-y border-[#d9dedb] bg-white px-4 py-5 sm:px-6"
        >
          <h2 id="order-items-heading" className="text-lg font-semibold">
            Item pesanan
          </h2>
          <ul className="mt-5 divide-y divide-[#e5e9e6]">
            {order.order_items.map((item) => (
              <li
                key={item.id}
                className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0"
              >
                <div>
                  <p className="font-medium">{item.product_name}</p>
                  <p className="mt-1 text-sm text-[#59666c]">
                    {item.quantity} × {formatCurrency(item.unit_price)}
                  </p>
                </div>
                <p className="font-medium tabular-nums">
                  {formatCurrency(item.subtotal)}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="customer-heading"
          className="border-y border-[#d9dedb] bg-white px-4 py-5 sm:px-6"
        >
          <h2 id="customer-heading" className="text-lg font-semibold">
            Pelanggan
          </h2>
          <dl className="mt-5 space-y-4 text-sm">
            <div>
              <dt className="text-[#59666c]">Nama</dt>
              <dd className="mt-1 font-medium">{order.customer_name}</dd>
            </div>
            <div>
              <dt className="text-[#59666c]">Telepon</dt>
              <dd className="mt-1 font-medium">{order.customer_phone}</dd>
            </div>
            <div>
              <dt className="text-[#59666c]">Alamat</dt>
              <dd className="mt-1 whitespace-pre-wrap">
                {order.customer_address || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-[#59666c]">Catatan</dt>
              <dd className="mt-1 whitespace-pre-wrap">
                {order.note || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-[#59666c]">Metode pembayaran</dt>
              <dd className="mt-1 font-medium">
                {order.payment_method === "cod" ? "COD" : "Transfer"}
              </dd>
            </div>
            {order.payment_method === "transfer" && (
              <div>
                <dt className="text-[#59666c]">Bukti pembayaran</dt>
                <dd className="mt-1">
                  {order.payment_proof_url ? (
                    <a
                      href={order.payment_proof_url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-[#175c9c] underline underline-offset-4 hover:text-[#104a7d]"
                    >
                      Lihat bukti transfer
                    </a>
                  ) : (
                    <span className="text-[#7b2f27]">Belum diunggah</span>
                  )}
                </dd>
              </div>
            )}
          </dl>
        </section>
      </div>

      <section
        aria-labelledby="order-status-heading"
        className="border-y border-[#d9dedb] bg-white px-4 py-5 sm:px-6"
      >
        <h2 id="order-status-heading" className="text-lg font-semibold">
          Status pesanan
        </h2>
        <div className="mt-5 grid gap-5">
          <label className="text-sm font-medium text-[#36424a]">
            Status pesanan
            <Select
              value={selectedStatus}
              disabled={
                order.status === "cancelled" || updateOrder.isPending
              }
              onValueChange={(value) => {
                if (isOrderStatus(value)) {
                  setStatus(value);
                }
              }}
            >
              <SelectTrigger
                aria-label="Status pesanan"
                className="mt-1 h-10 w-full border-[#b8c2bd] bg-white px-2"
              >
                <SelectValue>{orderStatusLabels[selectedStatus]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">
                  {orderStatusLabels.pending}
                </SelectItem>
                <SelectItem value="processing">
                  {orderStatusLabels.processing}
                </SelectItem>
                <SelectItem value="completed">
                  {orderStatusLabels.completed}
                </SelectItem>
                <SelectItem value="cancelled">
                  {orderStatusLabels.cancelled}
                </SelectItem>
              </SelectContent>
            </Select>
          </label>

          <label className="text-sm font-medium text-[#36424a]">
            Status pembayaran
            <Select
              value={selectedPaymentStatus}
              disabled={updateOrder.isPending}
              onValueChange={(value) => {
                if (isPaymentStatus(value)) {
                  setPaymentStatus(value);
                }
              }}
            >
              <SelectTrigger
                aria-label="Status pembayaran"
                className="mt-1 h-10 w-full border-[#b8c2bd] bg-white px-2"
              >
                <SelectValue>
                  {paymentStatusLabels[selectedPaymentStatus]}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="unpaid">
                  {paymentStatusLabels.unpaid}
                </SelectItem>
                <SelectItem value="paid">
                  {paymentStatusLabels.paid}
                </SelectItem>
              </SelectContent>
            </Select>
          </label>
        </div>

        {order.status === "cancelled" ? (
          <p className="mt-4 text-sm text-[#7b2f27]">
            Pesanan dibatalkan dan tidak dapat dibuka kembali.
          </p>
        ) : null}
        {updateOrder.isError ? (
          <p role="alert" className="mt-4 text-sm text-[#7b2f27]">
            Perubahan belum tersimpan. Coba lagi.
          </p>
        ) : null}
        <div className="mt-5 flex items-center gap-4">
          <Button
            type="button"
            disabled={!hasChanges || updateOrder.isPending}
            onClick={() => void saveChanges()}
          >
            {updateOrder.isPending ? "Menyimpan..." : "Simpan perubahan"}
          </Button>
          {updateOrder.isSuccess && !hasChanges ? (
            <span className="text-sm text-[#31543f]">
              Perubahan tersimpan.
            </span>
          ) : null}
        </div>
      </section>
    </div>
  );
}

function AdminOrderDetailSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat detail pesanan"
      className="space-y-5"
    >
      <Skeleton className="h-12 w-64 bg-[#e6e9e6]" />
      <Skeleton className="h-64 w-full bg-[#e6e9e6]" />
    </div>
  );
}
