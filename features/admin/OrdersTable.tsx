"use client";

import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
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
import { Calendar } from "@/components/ui/calendar";
import type { DateRange } from "react-day-picker";
import {
  CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Inbox,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { Dialog } from "@/components/ui/dialog";

function parseISODate(value: string): Date | undefined {
  if (!value) return undefined;
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return undefined;
  return new Date(year, month - 1, day);
}

function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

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
  pending: "Menunggu pembayaran",
  unpaid: "Belum dibayar",
  paid: "Dibayar",
} as const;

const paymentStatusStyles = {
  pending: "border-[#c17a31] text-[#88531e]",
  unpaid: "border-[#c17a31] text-[#88531e]",
  paid: "border-[#3f6b51] text-[#31543f]",
} as const;

const statusTabs: { value: OrderStatus | "all"; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "pending", label: "Menunggu" },
  { value: "processing", label: "Diproses" },
  { value: "completed", label: "Selesai" },
  { value: "cancelled", label: "Dibatalkan" },
];

/* ---------- Date preset ---------- */

type DatePreset = "today" | "7d" | "30d" | "custom";

const datePresetLabels: Record<DatePreset, string> = {
  today: "Hari ini",
  "7d": "7 hari terakhir",
  "30d": "30 hari terakhir",
  custom: "Rentang kustom",
};

const datePresetOptions: { value: DatePreset; label: string }[] = [
  { value: "today", label: datePresetLabels.today },
  { value: "7d", label: datePresetLabels["7d"] },
  { value: "30d", label: datePresetLabels["30d"] },
  { value: "custom", label: datePresetLabels.custom },
];

function isDatePreset(value: string | null): value is DatePreset {
  return (
    value === "today" || value === "7d" || value === "30d" || value === "custom"
  );
}

/* ---------- Date helpers ---------- */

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

function getPresetDateRange(preset: Exclude<DatePreset, "custom">) {
  const today = getJakartaDateKey(new Date());
  const days = preset === "today" ? 0 : preset === "7d" ? 6 : 29;
  const start = new Date(`${today}T00:00:00.000Z`);
  start.setUTCDate(start.getUTCDate() - days);

  return {
    from: start.toISOString().slice(0, 10),
    to: today,
  };
}

type MobileView = "table" | "card";
type OrdersData = NonNullable<ReturnType<typeof useAdminOrders>["data"]>;
type OrderRow = OrdersData["orders"][number];

function getPaymentStatusLabel(order: OrderRow) {
  return order.payment_method === "transfer" &&
    order.payment_status === "unpaid" &&
    order.payment_proof_url
    ? "Menunggu verifikasi"
    : paymentStatusLabels[order.payment_status];
}

function getItemCount(order: OrderRow) {
  return order.order_items.reduce((total, item) => total + item.quantity, 0);
}

export function OrdersTable() {
  const [datePreset, setDatePreset] = useState<DatePreset>("7d");
  const [dateRange, setDateRange] = useState(() => getPresetDateRange("7d"));
  const [status, setStatus] = useState<OrderStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [mobileView, setMobileView] = useState<MobileView>("card");
  const [selectedOrderCode, setSelectedOrderCode] = useState<string | null>(
    null,
  );
  const [isCustomCalendarOpen, setIsCustomCalendarOpen] = useState(false);

  const selectedCalendarRange: DateRange | undefined =
    dateRange.from || dateRange.to
      ? {
          from: parseISODate(dateRange.from),
          to: parseISODate(dateRange.to),
        }
      : undefined;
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

  function handlePresetChange(value: string | null) {
    if (!isDatePreset(value)) return;
    setDatePreset(value);
    if (value !== "custom") {
      setDateRange(getPresetDateRange(value));
    }
    setPage(0);
  }

  function resetFilters() {
    setDatePreset("7d");
    setDateRange(getPresetDateRange("7d"));
    setStatus("all");
    setSearch("");
    setPage(0);
  }

  const firstOrder = orderCount === 0 ? 0 : page * pageSize + 1;
  const lastOrder = Math.min((page + 1) * pageSize, orderCount);
  const totalPages = Math.max(1, Math.ceil(orderCount / pageSize));
  const isLastPage = (page + 1) * pageSize >= orderCount;
  const hasActiveFilter =
    datePreset !== "7d" || status !== "all" || search.trim().length > 0;
  const hasOrders = (ordersQuery.data?.orders.length ?? 0) > 0;

  return (
    <Dialog
      open={selectedOrderCode !== null}
      onOpenChange={(open) => {
        if (!open) {
          setSelectedOrderCode(null);
        }
      }}
    >
      <header className="flex flex-col gap-5 border-b border-[#d9dedb] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="min-w-0">
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h2
                id="orders-heading"
                className="text-3xl font-semibold tracking-[-0.035em] sm:text-4xl"
              >
                Transaksi
              </h2>
              {!ordersQuery.isPending && !ordersQuery.isError && (
                <span className="inline-flex items-center bg-[#f0f1ee] px-2 py-0.5 text-xs font-semibold tabular-nums text-[#36424a]">
                  {countFormatter.format(orderCount)}
                </span>
              )}
              {ordersQuery.isFetching && !ordersQuery.isPending && (
                <span className="inline-flex items-center gap-1.5 text-xs text-[#59666c]">
                  <span className="size-1.5 animate-pulse bg-[#175c9c]" />
                  Memperbarui
                </span>
              )}
            </div>
          </div>

          <p className="mt-0.5 text-sm text-[#59666c]">
            Daftar pesanan terbaru. Diperbarui otomatis saat ada transaksi baru.
          </p>
        </div>
      </header>
      <section
        aria-labelledby="orders-heading"
        className="mt-10 border border-[#d9dedb] bg-white"
      >
        {/* FILTER BAR */}
        <div className="border-b border-[#d9dedb] bg-[#f7f8f6] px-4 py-4 sm:px-6">
          <div
            className={`grid gap-3 sm:grid-cols-2 lg:items-end ${
              datePreset === "custom"
                ? "lg:grid-cols-[minmax(14rem,1fr)_minmax(12rem,0.7fr)_minmax(13rem,0.8fr)_auto]"
                : "lg:grid-cols-[minmax(14rem,1fr)_minmax(12rem,0.7fr)_auto]"
            }`}
          >
            {/* Search */}
            <label className="block min-w-0 text-sm font-medium text-[#36424a]">
              Cari transaksi
              <span className="relative mt-1 block">
                <Search
                  aria-hidden="true"
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#59666c]"
                />
                <Input
                  type="search"
                  aria-label="Cari kode pesanan atau nama pelanggan"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(0);
                  }}
                  placeholder="Cari kode pesanan atau nama pelanggan..."
                  className="h-10 w-full border-[#b8c2bd] bg-white pl-9 pr-3 text-sm font-normal placeholder:text-[#8a949a] focus-visible:border-[#175c9c]"
                />
              </span>
            </label>

            {/* Preset select */}
            <label className="block min-w-0 text-sm font-medium text-[#36424a]">
              Rentang waktu
              <Select
                value={datePreset}
                onValueChange={(next) => {
                  handlePresetChange(next);
                  setIsCustomCalendarOpen(next === "custom");
                }}
              >
                <SelectTrigger
                  aria-label="Filter rentang waktu"
                  className="mt-1 h-10 w-full justify-between gap-2 border-[#b8c2bd] bg-white px-3 text-sm font-normal text-[#1d252b] transition-colors hover:border-[#175c9c] focus-visible:border-[#175c9c] data-[size=default]:h-10 data-[size=sm]:h-10"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <CalendarIcon
                      aria-hidden="true"
                      size={16}
                      className="shrink-0 text-[#59666c]"
                    />
                    <SelectValue className="truncate">
                      {datePresetLabels[datePreset]}
                    </SelectValue>
                  </span>
                </SelectTrigger>

                <SelectContent
                  align="start"
                  className="border-[#d9dedb] bg-white p-1 shadow-md"
                >
                  {datePresetOptions.map((option) => (
                    <SelectItem
                      key={option.value}
                      value={option.value}
                      className="cursor-pointer py-2 text-sm text-[#36424a] focus:bg-[#eef4f8] focus:text-[#175c9c] data-selected:font-semibold data-selected:text-[#175c9c] data-[state=checked]:font-semibold data-[state=checked]:text-[#175c9c]"
                    >
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>

            {/* Range calendar — otomatis terbuka saat preset = custom */}
            {datePreset === "custom" && (
              <label className="block min-w-0 text-sm font-medium text-[#36424a]">
                Rentang tanggal kustom
                <Popover
                  open={isCustomCalendarOpen}
                  onOpenChange={setIsCustomCalendarOpen}
                >
                  <PopoverTrigger
                    render={
                      <Button
                        type="button"
                        variant="outline"
                        aria-label="Pilih rentang tanggal kustom"
                        className="mt-1 h-10 w-full justify-start gap-2 border-[#b8c2bd] bg-white px-3 text-sm font-normal text-[#1d252b] tabular-nums hover:border-[#175c9c] hover:bg-white"
                      />
                    }
                  >
                    <CalendarIcon
                      aria-hidden="true"
                      size={16}
                      className="shrink-0 text-[#59666c]"
                    />
                    <span className="truncate">
                      {dateRange.from && dateRange.to
                        ? `${dateRange.from} — ${dateRange.to}`
                        : dateRange.from
                          ? `${dateRange.from} — Pilih akhir`
                          : "Pilih rentang tanggal"}
                    </span>
                  </PopoverTrigger>

                  <PopoverContent
                    align="start"
                    className="w-auto border-[#d9dedb] bg-white p-0 shadow-md"
                  >
                    <Calendar
                      mode="range"
                      defaultMonth={selectedCalendarRange?.from}
                      selected={selectedCalendarRange}
                      numberOfMonths={1}
                      onSelect={(range) => {
                        setDateRange({
                          from: range?.from ? toISODate(range.from) : "",
                          to: range?.to ? toISODate(range.to) : "",
                        });
                        setPage(0);
                        if (range?.from && range?.to) {
                          setIsCustomCalendarOpen(false);
                        }
                      }}
                    />
                  </PopoverContent>
                </Popover>
              </label>
            )}

            {/* Reset */}
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIsCustomCalendarOpen(false);
                resetFilters();
              }}
              disabled={!hasActiveFilter}
              className="h-10 w-full shrink-0 gap-1.5 rounded-none px-3 text-sm font-medium text-[#59666c] hover:bg-[#f0f1ee] hover:text-[#1d252b] disabled:opacity-40 sm:w-auto sm:justify-self-start lg:justify-self-auto"
            >
              <RotateCcw aria-hidden="true" size={16} />
              <span>Reset</span>
            </Button>
          </div>
        </div>

        {/* STATUS TABS + MOBILE VIEW TOGGLE */}
        <div className="flex items-center justify-between gap-2 border-b border-[#e5e9e6] bg-white px-4 py-2.5 sm:px-6">
          <div
            role="tablist"
            aria-label="Filter status pesanan"
            className="-mx-1 flex items-center gap-1 overflow-x-auto pb-0.5"
          >
            {statusTabs.map((tab) => {
              const isActive = status === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setStatus(tab.value);
                    setPage(0);
                  }}
                  className={`shrink-0 border px-3 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? "border-[#175c9c] bg-[#175c9c] text-white"
                      : "border-transparent text-[#59666c] hover:bg-[#f0f1ee] hover:text-[#1d252b]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div
            aria-label="Pilih tampilan"
            role="group"
            className="flex shrink-0 items-center border border-[#d9dedb] sm:hidden"
          >
            <button
              type="button"
              onClick={() => setMobileView("card")}
              aria-pressed={mobileView === "card"}
              className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium transition-colors ${
                mobileView === "card"
                  ? "bg-[#175c9c] text-white"
                  : "bg-white text-[#59666c] hover:bg-[#f0f1ee]"
              }`}
            >
              <LayoutGrid aria-hidden="true" size={12} />
              Kartu
            </button>
            <button
              type="button"
              onClick={() => setMobileView("table")}
              aria-pressed={mobileView === "table"}
              className={`flex items-center gap-1 border-l border-[#d9dedb] px-2.5 py-1.5 text-xs font-medium transition-colors ${
                mobileView === "table"
                  ? "bg-[#175c9c] text-white"
                  : "bg-white text-[#59666c] hover:bg-[#f0f1ee]"
              }`}
            >
              <List aria-hidden="true" size={12} />
              Tabel
            </button>
          </div>
        </div>

        {/* CONTENT */}
        {rangeIsInvalid ? (
          <div role="alert" className="px-4 py-8 text-center sm:px-6">
            <p className="text-sm font-medium text-[#7b2f27]">
              Tanggal mulai tidak boleh melewati tanggal akhir.
            </p>
            <p className="mt-1 text-xs text-[#59666c]">
              Ubah rentang tanggal agar filter bisa diterapkan.
            </p>
          </div>
        ) : ordersQuery.isPending ? (
          <OrdersTableSkeleton />
        ) : ordersQuery.isError ? (
          <div
            role="alert"
            className="flex flex-col items-start gap-3 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6"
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
              className="shrink-0 border-[#b65b4d] text-[#7b2f27] hover:bg-[#f8e6e2]"
            >
              {ordersQuery.isFetching ? "Memuat..." : "Coba lagi"}
            </Button>
          </div>
        ) : !hasOrders ? (
          <div
            role="status"
            className="flex flex-col items-center justify-center px-4 py-12 text-center sm:px-6"
          >
            <div className="flex size-12 items-center justify-center bg-[#f0f1ee]">
              <Inbox aria-hidden="true" className="size-5 text-[#59666c]" />
            </div>
            <h3 className="mt-4 font-semibold text-[#1d252b]">
              Belum ada transaksi yang cocok
            </h3>
            <p className="mt-1 max-w-md text-sm text-[#59666c]">
              Ubah rentang waktu, status, atau kata kunci pencarian untuk
              melihat transaksi lain.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetFilters}
              className="mt-4 gap-1.5 border-[#d9dedb] text-[#36424a] hover:bg-[#f0f1ee]"
            >
              <RotateCcw aria-hidden="true" size={13} />
              Reset filter
            </Button>
          </div>
        ) : (
          <>
            <div
              className={mobileView === "table" ? "block" : "hidden sm:block"}
            >
              <OrdersTableView
                orders={ordersQuery.data.orders}
                onSelect={setSelectedOrderCode}
              />
            </div>

            {mobileView === "card" && (
              <div className="sm:hidden">
                <OrdersCardView
                  orders={ordersQuery.data.orders}
                  onSelect={setSelectedOrderCode}
                />
              </div>
            )}

            <div className="flex flex-col gap-3 border-t border-[#e5e9e6] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p aria-live="polite" className="text-xs text-[#59666c]">
                Menampilkan{" "}
                <span className="font-semibold tabular-nums text-[#36424a]">
                  {countFormatter.format(firstOrder)}–
                  {countFormatter.format(lastOrder)}
                </span>{" "}
                dari{" "}
                <span className="font-semibold tabular-nums text-[#36424a]">
                  {countFormatter.format(orderCount)}
                </span>{" "}
                pesanan
              </p>
              <nav
                aria-label="Navigasi halaman transaksi"
                className="flex items-center gap-1"
              >
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page === 0 || ordersQuery.isFetching}
                  onClick={() => setPage((current) => Math.max(0, current - 1))}
                  className="h-8 gap-1 px-2 text-xs"
                >
                  <ChevronLeft aria-hidden="true" size={14} />
                  <span className="hidden sm:inline">Sebelumnya</span>
                </Button>
                <span className="min-w-14 text-center text-xs tabular-nums text-[#36424a]">
                  <span className="font-semibold">{page + 1}</span>
                  <span className="text-[#8a949a]"> / {totalPages}</span>
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isLastPage || ordersQuery.isFetching}
                  onClick={() => setPage((current) => current + 1)}
                  className="h-8 gap-1 px-2 text-xs"
                >
                  <span className="hidden sm:inline">Berikutnya</span>
                  <ChevronRight aria-hidden="true" size={14} />
                </Button>
              </nav>
            </div>
          </>
        )}
      </section>

      <Sheet
        open={Boolean(selectedOrderCode)}
        onOpenChange={(open) => {
          if (!open) setSelectedOrderCode(null);
        }}
      >
        <SheetContent
          side="right"
          aria-label="Detail pesanan"
          className="w-full gap-0 overflow-y-auto rounded-none border-l border-[#d9dedb] bg-[#fafaf8] p-0 text-[#1d252b] shadow-2xl ring-0 data-[side=right]:w-full data-[side=right]:max-w-[min(100vw,42rem)]!"
        >
          <SheetTitle className="sr-only">Detail pesanan</SheetTitle>
          <SheetDescription className="sr-only">
            Rincian informasi pemesan, status pembayaran, dan daftar produk.
          </SheetDescription>

          {selectedOrderCode ? (
            <div className="px-6 pb-8 pt-6 sm:px-8">
              <AdminOrderDetail
                key={selectedOrderCode}
                code={selectedOrderCode}
              />
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
    </Dialog>
  );
}

/* ==================== TABLE VIEW ==================== */

function OrdersTableView({
  orders,
  onSelect,
}: {
  orders: OrderRow[];
  onSelect: (code: string) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <Table aria-label="Daftar transaksi" className="min-w-[860px]">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="h-10 text-[0.7rem] font-semibold uppercase tracking-wide text-[#59666c]">
              Waktu
            </TableHead>
            <TableHead className="text-[0.7rem] font-semibold uppercase tracking-wide text-[#59666c]">
              Pesanan
            </TableHead>
            <TableHead className="text-[0.7rem] font-semibold uppercase tracking-wide text-[#59666c]">
              Pelanggan
            </TableHead>
            <TableHead className="text-[0.7rem] font-semibold uppercase tracking-wide text-[#59666c]">
              Item
            </TableHead>
            <TableHead className="text-right text-[0.7rem] font-semibold uppercase tracking-wide text-[#59666c]">
              Total
            </TableHead>
            <TableHead className="text-[0.7rem] font-semibold uppercase tracking-wide text-[#59666c]">
              Status
            </TableHead>
            <TableHead className="w-16 text-right text-[0.7rem] font-semibold uppercase tracking-wide text-[#59666c]">
              Aksi
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map((order) => {
            const itemCount = getItemCount(order);
            const paymentStatusLabel = getPaymentStatusLabel(order);
            return (
              <TableRow
                key={order.id}
                className="transition-colors hover:bg-[#fafaf8]"
              >
                <TableCell className="text-xs text-[#59666c]">
                  {formatDate(order.created_at)}
                </TableCell>
                <TableCell>
                  <span className="font-mono text-xs font-semibold text-[#1d252b]">
                    {order.order_code}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="text-sm font-medium text-[#1d252b]">
                    {order.customer_name}
                  </div>
                  <div className="mt-0.5 text-xs tabular-nums text-[#59666c]">
                    {order.customer_phone}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="text-xs font-medium text-[#36424a]">
                    {countFormatter.format(itemCount)} item
                  </div>
                  <ul className="mt-1 space-y-0.5 text-[0.7rem] leading-4 text-[#59666c]">
                    {order.order_items.slice(0, 2).map((item) => (
                      <li key={item.id}>
                        {item.quantity} × {item.product_name}
                      </li>
                    ))}
                    {order.order_items.length > 2 ? (
                      <li className="text-[#8a949a]">
                        +{order.order_items.length - 2} produk lainnya
                      </li>
                    ) : null}
                  </ul>
                </TableCell>
                <TableCell className="text-right text-sm font-semibold tabular-nums text-[#1d252b]">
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
                      {paymentStatusLabel}
                    </span>
                    <span className="text-[#59666c]">
                      {order.payment_method === "cod" ? "COD" : "Transfer"}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onSelect(order.order_code)}
                    className="h-8 gap-1 px-2 text-xs font-medium text-[#175c9c] hover:bg-[#eef4fb] hover:text-[#10436f]"
                  >
                    Detail
                    <ChevronRight aria-hidden="true" size={13} />
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

/* ==================== CARD VIEW (mobile) ==================== */

function OrdersCardView({
  orders,
  onSelect,
}: {
  orders: OrderRow[];
  onSelect: (code: string) => void;
}) {
  return (
    <ul className="divide-y divide-[#e5e9e6]">
      {orders.map((order) => {
        const itemCount = getItemCount(order);
        const paymentStatusLabel = getPaymentStatusLabel(order);
        return (
          <li key={order.id} className="px-4 py-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="font-mono text-sm font-semibold text-[#1d252b]">
                  {order.order_code}
                </div>
                <div className="mt-0.5 text-xs text-[#59666c]">
                  {formatDate(order.created_at)}
                </div>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-sm font-semibold tabular-nums text-[#1d252b]">
                  {formatCurrency(order.total_amount)}
                </div>
                <div className="mt-0.5 text-xs text-[#59666c]">
                  {countFormatter.format(itemCount)} item
                </div>
              </div>
            </div>

            <div className="mt-2 text-sm">
              <div className="font-medium text-[#1d252b]">
                {order.customer_name}
              </div>
              <div className="text-xs tabular-nums text-[#59666c]">
                {order.customer_phone}
              </div>
            </div>

            <ul className="mt-2 space-y-0.5 text-xs text-[#59666c]">
              {order.order_items.slice(0, 2).map((item) => (
                <li key={item.id}>
                  {item.quantity} × {item.product_name}
                </li>
              ))}
              {order.order_items.length > 2 ? (
                <li className="text-[#8a949a]">
                  +{order.order_items.length - 2} produk lainnya
                </li>
              ) : null}
            </ul>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <div
                className={`inline-flex border px-2 py-1 font-medium ${orderStatusStyles[order.status]}`}
              >
                {orderStatusLabels[order.status]}
              </div>
              <span
                className={`inline-flex border px-2 py-1 ${paymentStatusStyles[order.payment_status]}`}
              >
                {paymentStatusLabel}
              </span>
              <span className="text-[#59666c]">
                {order.payment_method === "cod" ? "COD" : "Transfer"}
              </span>
            </div>

            <div className="mt-3 flex justify-end">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onSelect(order.order_code)}
                className="h-8 gap-1 px-2 text-xs font-medium text-[#175c9c] hover:bg-[#eef4fb] hover:text-[#10436f]"
              >
                Detail
                <ChevronRight aria-hidden="true" size={13} />
              </Button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/* ==================== SKELETON ==================== */

function OrdersTableSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat transaksi"
      className="divide-y divide-[#e5e9e6]"
    >
      {Array.from({ length: 6 }, (_, index) => (
        <div
          key={index}
          className="grid grid-cols-2 items-center gap-3 px-4 py-3.5 sm:grid-cols-6 sm:px-6"
        >
          <Skeleton className="h-3 w-20 bg-[#e6e9e6]" />
          <Skeleton className="h-3 w-24 bg-[#e6e9e6]" />
          <Skeleton className="h-3 w-28 bg-[#e6e9e6]" />
          <Skeleton className="h-3 w-24 bg-[#e6e9e6]" />
          <Skeleton className="ml-auto h-3 w-20 bg-[#e6e9e6]" />
          <Skeleton className="h-5 w-20 bg-[#e6e9e6]" />
        </div>
      ))}
    </div>
  );
}
