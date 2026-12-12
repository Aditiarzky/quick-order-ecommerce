"use client";

import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/format";
import type { OrderStatus } from "@/types/domain";
import { useAdminOrders } from "@/hooks/useAdminOrders";
import { useOrdersRealtime } from "@/hooks/useOrdersRealtime";
import { AdminOrderDetail } from "@/features/admin/AdminOrderDetail";

const pageSize = 10;
const countFormatter = new Intl.NumberFormat("id-ID");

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
  unpaid: "Belum dibayar",
  paid: "Dibayar",
} as const;

const paymentStatusStyles = {
  unpaid: "border-[#c17a31] text-[#88531e]",
  paid: "border-[#3f6b51] text-[#31543f]",
} as const;

function getJakartaDateKey(date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  if (!year || !month || !day) {
    throw new Error("Tanggal Asia/Jakarta tidak dapat ditentukan.");
  }

  return `${year}-${month}-${day}`;
}

function getInitialDateRange() {
  const today = getJakartaDateKey(new Date());
  const start = new Date(`${today}T00:00:00.000Z`);
  start.setUTCDate(start.getUTCDate() - 6);

  return {
    from: start.toISOString().slice(0, 10),
    to: today,
  };
}

function isOrderStatusFilter(
  value: string | null,
): value is OrderStatus | "all" {
  return (
    value === "all" ||
    value === "pending" ||
    value === "processing" ||
    value === "completed" ||
    value === "cancelled"
  );
}

export function OrdersTable() {
  const [dateRange, setDateRange] = useState(getInitialDateRange);
  const [status, setStatus] = useState<OrderStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [selectedOrderCode, setSelectedOrderCode] = useState<string | null>(
    null,
  );
  const resetPageForRealtime = useCallback(() => setPage(0), []);
  const rangeIsInvalid =
    Boolean(dateRange.from && dateRange.to) && dateRange.from > dateRange.to;
  const ordersQuery = useAdminOrders(
    {
      ...dateRange,
      status,
      search: search.trim(),
      page,
      pageSize,
    },
    !rangeIsInvalid,
  );
  useOrdersRealtime(resetPageForRealtime);
  const orderCount = ordersQuery.data?.count ?? 0;

  function resetFilters() {
    setDateRange(getInitialDateRange());
    setStatus("all");
    setSearch("");
    setPage(0);
  }

  const firstOrder = orderCount === 0 ? 0 : page * pageSize + 1;
  const lastOrder = Math.min((page + 1) * pageSize, orderCount);
  const totalPages = Math.max(1, Math.ceil(orderCount / pageSize));

  return (
    <Dialog
      open={selectedOrderCode !== null}
      onOpenChange={(open) => {
        if (!open) {
          setSelectedOrderCode(null);
        }
      }}
    >
      <section
        aria-labelledby="orders-heading"
        className="mt-10 border-y border-[#d9dedb] bg-white"
      >
        <div className="px-4 py-5 sm:px-6">
          <h2
            id="orders-heading"
            className="text-xl font-semibold tracking-tight"
          >
            Transaksi
          </h2>
          <p className="mt-1 text-sm text-[#59666c]">
            Daftar pesanan terbaru.
          </p>
        </div>

        <div className="grid gap-x-6 gap-y-4 border-y border-[#e5e9e6] bg-[#f7f8f6] px-4 py-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-[1fr_1fr_1.2fr_1fr_auto] lg:items-end">
          <div className="grid grid-cols-2 gap-3">
            <label className="min-w-0 text-sm font-medium text-[#36424a]">
              Dari tanggal
              <Input
                type="date"
                aria-label="Filter tanggal mulai"
                value={dateRange.from}
                onChange={(event) => {
                  setDateRange((current) => ({
                    ...current,
                    from: event.target.value,
                  }));
                  setPage(0);
                }}
                className="mt-1 border-[#b8c2bd] bg-white px-2 text-sm"
              />
            </label>
            <label className="min-w-0 text-sm font-medium text-[#36424a]">
              Sampai tanggal
              <Input
                type="date"
                aria-label="Filter tanggal akhir"
                value={dateRange.to}
                onChange={(event) => {
                  setDateRange((current) => ({
                    ...current,
                    to: event.target.value,
                  }));
                  setPage(0);
                }}
                className="mt-1 border-[#b8c2bd] bg-white px-2 text-sm"
              />
            </label>
          </div>

          <label className="min-w-0 text-sm font-medium text-[#36424a]">
            Status pesanan
            <Select
              value={status}
              onValueChange={(value) => {
                if (isOrderStatusFilter(value)) {
                  setStatus(value);
                  setPage(0);
                }
              }}
            >
              <SelectTrigger
                aria-label="Filter status pesanan"
                className="mt-1 h-10 w-full border-[#b8c2bd] bg-white px-2"
              >
                <SelectValue>
                  {status === "all"
                    ? "Semua status"
                    : orderStatusLabels[status]}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua status</SelectItem>
                <SelectItem value="pending">Menunggu</SelectItem>
                <SelectItem value="processing">Diproses</SelectItem>
                <SelectItem value="completed">Selesai</SelectItem>
                <SelectItem value="cancelled">Dibatalkan</SelectItem>
              </SelectContent>
            </Select>
          </label>

          <label className="min-w-0 text-sm font-medium text-[#36424a]">
            Kode pesanan atau nama pelanggan
            <Input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(0);
              }}
              placeholder="Cari transaksi..."
              className="mt-1 border-[#b8c2bd] bg-white px-2 text-sm"
            />
          </label>

          <p className="text-xs leading-5 text-[#59666c]">
            Kosongkan tanggal untuk menampilkan semua transaksi.
          </p>

          <Button
            type="button"
            variant="outline"
            onClick={resetFilters}
            className="border-[#b8c2bd] bg-white"
          >
            Atur ulang
          </Button>
        </div>

        {rangeIsInvalid ? (
          <div
            role="alert"
            className="px-4 py-5 text-sm text-[#7b2f27] sm:px-6"
          >
            Tanggal mulai tidak boleh melewati tanggal akhir.
          </div>
        ) : ordersQuery.isPending ? (
          <OrdersTableSkeleton />
        ) : ordersQuery.isError ? (
          <div
            role="alert"
            className="flex flex-col items-start gap-3 px-4 py-5 sm:px-6"
          >
            <div>
              <h3 className="font-semibold text-[#7b2f27]">
                Transaksi belum dapat dimuat.
              </h3>
              <p className="mt-1 text-sm text-[#59666c]">
                Periksa koneksi atau akses admin, lalu coba lagi.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={ordersQuery.isFetching}
              onClick={() => void ordersQuery.refetch()}
              className="border-[#b65b4d] text-[#7b2f27] hover:bg-[#f8e6e2]"
            >
              {ordersQuery.isFetching ? "Memuat..." : "Coba lagi"}
            </Button>
          </div>
        ) : ordersQuery.data.orders.length === 0 ? (
          <div role="status" className="px-4 py-8 text-center sm:px-6">
            <h3 className="font-semibold">Belum ada transaksi yang cocok.</h3>
            <p className="mt-1 text-sm text-[#59666c]">
              Ubah rentang tanggal atau filter pencarian untuk melihat transaksi
              lain.
            </p>
          </div>
        ) : (
          <>
            <div className="px-4 pt-4 text-xs text-[#59666c] sm:px-6">
              {ordersQuery.isFetching ? "Memperbarui data..." : null}
              <span className="sm:hidden">
                Geser tabel ke samping untuk melihat semua kolom.
              </span>
            </div>
            <Table aria-label="Daftar transaksi" className="min-w-[920px]">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Waktu</TableHead>
                  <TableHead>Pesanan</TableHead>
                  <TableHead>Pelanggan</TableHead>
                  <TableHead>Item</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ordersQuery.data.orders.map((order) => {
                  const itemCount = order.order_items.reduce(
                    (total, item) => total + item.quantity,
                    0,
                  );
                  return (
                    <TableRow key={order.id}>
                      <TableCell className="text-[#59666c]">
                        {formatDate(order.created_at)}
                      </TableCell>
                      <TableCell>
                        <span className="font-semibold text-[#1d252b]">
                          {order.order_code}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-[#1d252b]">
                          {order.customer_name}
                        </div>
                        <div className="mt-1 text-xs text-[#59666c]">
                          {order.customer_phone}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">
                          {countFormatter.format(itemCount)} item
                        </div>
                        <ul className="mt-1 space-y-0.5 text-xs text-[#59666c]">
                          {order.order_items.slice(0, 2).map((item) => (
                            <li key={item.id}>
                              {item.quantity} × {item.product_name}
                            </li>
                          ))}
                          {order.order_items.length > 2 ? (
                            <li>
                              +{order.order_items.length - 2} produk lainnya
                            </li>
                          ) : null}
                        </ul>
                      </TableCell>
                      <TableCell className="text-right font-medium tabular-nums">
                        {formatCurrency(order.total_amount)}
                      </TableCell>
                      <TableCell>
                        <div
                          className={`inline-flex border px-2 py-1 text-xs font-medium ${orderStatusStyles[order.status]}`}
                        >
                          {orderStatusLabels[order.status]}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                          <span
                            className={`inline-flex border px-2 py-1 ${paymentStatusStyles[order.payment_status]}`}
                          >
                            {paymentStatusLabels[order.payment_status]}
                          </span>
                          <span className="text-[#59666c]">
                            {order.payment_method === "cod"
                              ? "COD"
                              : "Transfer"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Button
                          type="button"
                          variant="link"
                          onClick={() =>
                            setSelectedOrderCode(order.order_code)
                          }
                          className="h-auto p-0 text-sm font-medium text-[#175c9c] underline underline-offset-4 hover:text-[#10436f]"
                        >
                          Detail
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            <div className="flex flex-col gap-3 border-t border-[#e5e9e6] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="text-sm text-[#59666c]" aria-live="polite">
                Menampilkan {countFormatter.format(firstOrder)}–
                {countFormatter.format(lastOrder)} dari{" "}
                {countFormatter.format(orderCount)} pesanan
              </p>
              <nav
                aria-label="Navigasi halaman transaksi"
                className="flex items-center gap-2"
              >
                <Button
                  type="button"
                  variant="outline"
                  disabled={page === 0 || ordersQuery.isFetching}
                  onClick={() =>
                    setPage((current) => Math.max(0, current - 1))
                  }
                >
                  Sebelumnya
                </Button>
                <span className="min-w-24 text-center text-sm tabular-nums text-[#36424a]">
                  Halaman {page + 1} dari {totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  disabled={
                    (page + 1) * pageSize >= orderCount ||
                    ordersQuery.isFetching
                  }
                  onClick={() => setPage((current) => current + 1)}
                >
                  Berikutnya
                </Button>
              </nav>
            </div>
          </>
        )}
      </section>
      <DialogContent
        aria-label="Detail pesanan"
        className="!fixed !inset-y-0 !left-auto !right-0 !top-0 !h-dvh !w-[min(100vw,42rem)] !max-w-none !translate-x-0 !translate-y-0 !gap-0 !overflow-y-auto !rounded-none !border-l !border-[#d9dedb] !bg-[#fafaf8] !p-0 !text-[#1d252b] !shadow-2xl !ring-0 data-open:animate-in data-open:slide-in-from-right data-closed:animate-out data-closed:slide-out-to-right"
      >
        <DialogTitle className="sr-only">Detail pesanan</DialogTitle>
        {selectedOrderCode ? (
          <div className="p-6 sm:p-8">
            <AdminOrderDetail
              key={selectedOrderCode}
              code={selectedOrderCode}
            />
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function OrdersTableSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat transaksi"
      className="space-y-4 px-4 py-5 sm:px-6"
    >
      {Array.from({ length: 5 }, (_, index) => (
        <div
          key={index}
          className="grid grid-cols-2 gap-3 border-b border-[#e5e9e6] pb-4 sm:grid-cols-6"
        >
          <Skeleton className="h-4 w-24 bg-[#e6e9e6]" />
          <Skeleton className="h-4 w-28 bg-[#e6e9e6]" />
          <Skeleton className="h-4 w-32 bg-[#e6e9e6]" />
          <Skeleton className="h-4 w-24 bg-[#e6e9e6]" />
          <Skeleton className="h-4 w-28 bg-[#e6e9e6]" />
          <Skeleton className="h-4 w-24 bg-[#e6e9e6]" />
        </div>
      ))}
    </div>
  );
}
