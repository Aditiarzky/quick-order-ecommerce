"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/format";
import { useDashboard, type DashboardRange } from "@/hooks/useDashboard";
import {
  exportDashboardCsv,
  exportDashboardPdf,
  exportDashboardXlsx,
  type DashboardReport,
  type DashboardReportPeriod,
} from "@/features/admin/dashboardExports";
import { FileDown, FileSpreadsheet, FileText } from "lucide-react";
import { toast } from "sonner";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";

const periodLabels: Record<DashboardReportPeriod, string> = {
  today: "Hari ini",
  yesterday: "Kemarin",
  "7d": "7 hari terakhir",
  "30d": "30 hari terakhir",
  thisMonth: "Bulan ini",
  lastMonth: "Bulan lalu",
};
const periods: { value: DashboardReportPeriod; label: string }[] = [
  { value: "today", label: periodLabels.today },
  { value: "yesterday", label: periodLabels.yesterday },
  { value: "7d", label: periodLabels["7d"] },
  { value: "30d", label: periodLabels["30d"] },
  { value: "thisMonth", label: periodLabels.thisMonth },
  { value: "lastMonth", label: periodLabels.lastMonth },
];
const exportFormats = [
  { value: "csv", label: "CSV", Icon: FileDown },
  { value: "xlsx", label: "XLSX", Icon: FileSpreadsheet },
  { value: "pdf", label: "PDF", Icon: FileText },
] as const;
type DashboardExportFormat = "csv" | "xlsx" | "pdf";
const countFormatter = new Intl.NumberFormat("id-ID");
const percentFormatter = new Intl.NumberFormat("id-ID", {
  style: "percent",
  maximumFractionDigits: 0,
});
const dayLabelFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  timeZone: "Asia/Jakarta",
});

const revenueChartConfig = {
  revenue: {
    label: "Pendapatan",
    color: "#175c9c",
  },
} satisfies ChartConfig;

const productChartConfig = {
  total_qty: {
    label: "Item terjual",
    color: "#175c9c",
  },
} satisfies ChartConfig;

const statusChartConfig = {
  pending: { label: "Menunggu", color: "#c17a31" },
  processing: { label: "Diproses", color: "#175c9c" },
  completed: { label: "Selesai", color: "#3f6b51" },
  cancelled: { label: "Dibatalkan", color: "#9b3d32" },
} satisfies ChartConfig;
const orderStatuses = [
  "pending",
  "processing",
  "completed",
  "cancelled",
] as const;

function getJakartaDatePart(date: Date, type: "year" | "month" | "day") {
  const value = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .formatToParts(date)
    .find((part) => part.type === type)?.value;

  if (!value) {
    throw new Error(`Tanggal Asia/Jakarta tidak memiliki bagian ${type}.`);
  }

  return Number(value);
}

function dateKey(year: number, month: number, day: number) {
  return new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10);
}

function offsetDateKey(value: string, offset: number) {
  const [year, month, day] = value.split("-").map(Number);
  return dateKey(year, month, day + offset);
}

function isDashboardPeriod(
  value: string | null,
): value is DashboardReportPeriod {
  return periods.some((period) => period.value === value);
}

function getDashboardRange(period: DashboardReportPeriod): DashboardRange & {
  startDay: string;
  endDay: string;
} {
  const now = new Date();
  const year = getJakartaDatePart(now, "year");
  const month = getJakartaDatePart(now, "month");
  const day = getJakartaDatePart(now, "day");
  const today = dateKey(year, month, day);
  let startDay = today;
  let endDay = today;

  if (period === "yesterday") {
    startDay = offsetDateKey(today, -1);
    endDay = startDay;
  } else if (period === "7d") {
    startDay = offsetDateKey(today, -6);
  } else if (period === "30d") {
    startDay = offsetDateKey(today, -29);
  } else if (period === "thisMonth") {
    startDay = dateKey(year, month, 1);
  } else if (period === "lastMonth") {
    const previousMonth = new Date(Date.UTC(year, month - 2, 1));
    const previousMonthEnd = new Date(Date.UTC(year, month - 1, 0));
    startDay = dateKey(
      previousMonth.getUTCFullYear(),
      previousMonth.getUTCMonth() + 1,
      1,
    );
    endDay = dateKey(
      previousMonthEnd.getUTCFullYear(),
      previousMonthEnd.getUTCMonth() + 1,
      previousMonthEnd.getUTCDate(),
    );
  }

  return {
    from: new Date(`${startDay}T00:00:00.000+07:00`).toISOString(),
    to:
      endDay === today ? now.toISOString() : `${endDay}T23:59:59.999999+07:00`,
    startDay,
    endDay,
  };
}

function getRevenueSeries(
  startDay: string,
  endDay: string,
  salesByDay: { day: string; revenue: number; order_count: number }[],
) {
  const revenueByDay = new Map(salesByDay.map((sale) => [sale.day, sale]));
  const start = Date.parse(`${startDay}T00:00:00.000Z`);
  const end = Date.parse(`${endDay}T00:00:00.000Z`);
  const series: {
    day: string;
    label: string;
    revenue: number;
    order_count: number;
  }[] = [];

  for (let timestamp = start; timestamp <= end; timestamp += 86_400_000) {
    const day = new Date(timestamp).toISOString().slice(0, 10);
    series.push({
      day,
      label: dayLabelFormatter.format(new Date(`${day}T00:00:00.000+07:00`)),
      revenue: revenueByDay.get(day)?.revenue ?? 0,
      order_count: revenueByDay.get(day)?.order_count ?? 0,
    });
  }

  return series;
}

export function AdminDashboard() {
  const [period, setPeriod] = useState<DashboardReportPeriod>("7d");
  const [exportingFormat, setExportingFormat] =
    useState<DashboardExportFormat | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const range = useMemo(() => getDashboardRange(period), [period]);
  const dashboardQuery = useDashboard({
    from: range.from,
    to: range.to,
  });

  async function exportReport(format: DashboardExportFormat) {
    const data = dashboardQuery.data;
    if (!data || dashboardQuery.isFetching || exportingFormat) return;

    setExportingFormat(format);
    setExportError(null);
    const report: DashboardReport = {
      data,
      dailySales: getRevenueSeries(
        range.startDay,
        range.endDay,
        data.salesByDay,
      ),
      period,
      periodLabel: periodLabels[period],
      startDay: range.startDay,
      endDay: range.endDay,
    };

    try {
      if (format === "csv") {
        exportDashboardCsv(report);
      } else if (format === "xlsx") {
        await exportDashboardXlsx(report);
      } else {
        await exportDashboardPdf(report);
      }
      toast.success(`Laporan berhasil diekspor ke ${format.toUpperCase()}.`);
    } catch (error) {
      console.error("QuickOrder sales report export failed.", error);
      setExportError("File laporan gagal dibuat. Coba ekspor kembali.");
      toast.error("Laporan belum dapat diekspor.");
    } finally {
      setExportingFormat(null);
    }
  }

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8 lg:px-12">
      <header className="flex flex-col gap-6 border-b border-[#d9dedb] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h1 className="mt-1 text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
            Laporan penjualan
          </h1>
          <p className="mt-2 max-w-[65ch] text-sm leading-6 text-[#59666c]">
            Pantau performa penjualan dan ekspor laporan sesuai periode.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="block text-sm font-medium text-[#36424a]">
            <span className="block">Periode laporan</span>
            <Select
              value={period}
              disabled={exportingFormat !== null}
              onValueChange={(value) => {
                if (isDashboardPeriod(value)) {
                  setPeriod(value);
                  setExportError(null);
                }
              }}
            >
              <SelectTrigger
                aria-label="Pilih periode laporan"
                className="mt-1.5 h-10 w-full min-w-[190px] border-[#b8c0bd] bg-white px-3"
              >
                <SelectValue>{periodLabels[period]}</SelectValue>
              </SelectTrigger>
              <SelectContent align="end">
                {periods.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>

          <div
            aria-label="Ekspor laporan"
            className="grid grid-cols-3 gap-2"
            role="group"
          >
            {exportFormats.map(({ value, label, Icon }) => (
              <Button
                key={value}
                type="button"
                variant="outline"
                aria-label={`Ekspor laporan ${label}`}
                disabled={
                  !dashboardQuery.data ||
                  dashboardQuery.isFetching ||
                  exportingFormat !== null
                }
                onClick={() => void exportReport(value)}
                className="min-h-10 gap-1.5 border-[#b8c0bd] bg-white px-2 text-xs sm:px-3"
              >
                <Icon aria-hidden="true" size={15} />
                {exportingFormat === value ? "Menyiapkan..." : label}
              </Button>
            ))}
          </div>
        </div>
      </header>

      {exportError && (
        <p
          role="alert"
          className="mt-4 border border-[#b65b4d] bg-[#fbf0ed] px-4 py-3 text-sm text-[#7b2f27]"
        >
          {exportError}
        </p>
      )}

      {dashboardQuery.isPending ? (
        <DashboardSkeleton />
      ) : dashboardQuery.isError ? (
        <DashboardError
          isFetching={dashboardQuery.isFetching}
          onRetry={() => void dashboardQuery.refetch()}
        />
      ) : (
        <DashboardData data={dashboardQuery.data} range={range} />
      )}
    </main>
  );
}

function DashboardData({
  data,
  range,
}: {
  data: NonNullable<ReturnType<typeof useDashboard>["data"]>;
  range: DashboardRange & { startDay: string; endDay: string };
}) {
  const revenueSeries = useMemo(
    () => getRevenueSeries(range.startDay, range.endDay, data.salesByDay),
    [data.salesByDay, range.endDay, range.startDay],
  );
  const statusData = orderStatuses
    .map((status) => ({
      status,
      count: data.summary.status_breakdown[status],
      color: statusChartConfig[status].color,
    }))
    .filter((status) => status.count > 0);
  const totalStatusCount = statusData.reduce(
    (sum, status) => sum + status.count,
    0,
  );

  const metrics = [
    {
      label: "Pendapatan terkonfirmasi",
      value: formatCurrency(data.summary.total_revenue),
    },
    {
      label: "Pesanan lunas",
      value: countFormatter.format(data.summary.total_orders),
    },
    {
      label: "Rata-rata pesanan lunas",
      value: formatCurrency(data.summary.avg_order_value),
    },
    {
      label: "Pesanan pending",
      value: countFormatter.format(data.summary.pending_orders),
      hint: "Metrik operasional",
    },
    {
      label: "Item terjual",
      value: countFormatter.format(data.summary.items_sold),
      hint: "Hanya pesanan lunas",
    },
  ];

  return (
    <div className="pb-12">
      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
        {metrics.map((metric, index) => (
          <div
            key={metric.label}
            className={`flex min-w-0 flex-col justify-between border border-[#d9dedb] bg-white px-4 py-4 last:col-span-2 sm:px-5 sm:py-5 sm:last:col-span-1 ${
              index === 0 ? "border-t-2 border-t-[#175c9c]" : ""
            }`}
          >
            <dt className="text-[0.68rem] font-semibold text-[#59666c]">
              {metric.label}
            </dt>
            <div className="mt-2.5">
              <dd
                className={`wrap-break-word text-xl font-bold tracking-tight tabular-nums sm:text-2xl ${
                  index === 0 ? "text-[#175c9c]" : "text-[#1d252b]"
                }`}
              >
                {metric.value}
              </dd>
              {metric.hint && (
                <p className="mt-1 text-[0.7rem] leading-4 text-[#59666c]">
                  {metric.hint}
                </p>
              )}
            </div>
          </div>
        ))}
      </dl>

      <section className="mt-6 border border-[#d9dedb] bg-white">
        <header className="flex flex-col gap-3 border-b border-[#e4e6e2] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="mt-1 text-base font-semibold text-[#1d252b]">
              Tren pendapatan per hari
            </h2>
            <p className="mt-0.5 text-xs text-[#59666c]">
              Pendapatan dan jumlah pesanan lunas per hari.
            </p>
          </div>

          {revenueSeries.some((item) => item.revenue > 0) && (
            <div className="shrink-0 sm:text-right">
              <p className="text-[0.68rem] font-semibold uppercase tracking-wide text-[#59666c]">
                Total rentang
              </p>
              <p className="mt-0.5 text-base font-bold tabular-nums text-[#1d252b]">
                {formatCurrency(
                  revenueSeries.reduce((sum, item) => sum + item.revenue, 0),
                )}
              </p>
            </div>
          )}
        </header>

        <div className="px-2 py-4 sm:px-4 sm:py-5">
          {revenueSeries.some((item) => item.revenue > 0) ? (
            <ChartContainer
              config={revenueChartConfig}
              className="h-[260px] w-full aspect-auto"
            >
              <LineChart
                data={revenueSeries}
                margin={{ top: 16, right: 16, bottom: 4, left: 16 }}
              >
                <defs>
                  <linearGradient
                    id="revenueLineStroke"
                    x1="0"
                    y1="0"
                    x2="1"
                    y2="0"
                  >
                    <stop
                      offset="0%"
                      stopColor="var(--color-revenue)"
                      stopOpacity={0.28}
                    />
                    <stop
                      offset="45%"
                      stopColor="var(--color-revenue)"
                      stopOpacity={0.78}
                    />
                    <stop
                      offset="100%"
                      stopColor="var(--color-revenue)"
                      stopOpacity={1}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  vertical={false}
                  stroke="#eceee9"
                  strokeDasharray="2 4"
                />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={10}
                  minTickGap={22}
                  tick={{ fill: "#69757a", fontSize: 11 }}
                />
                <ChartTooltip
                  cursor={{ stroke: "#b8c0bd", strokeDasharray: "3 3" }}
                  content={
                    <ChartTooltipContent
                      indicator="line"
                      className="rounded-none border-[#d9dedb] bg-white shadow-md"
                      formatter={(value) => formatCurrency(Number(value))}
                    />
                  }
                />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke="url(#revenueLineStroke)"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  dot={false}
                  activeDot={{
                    r: 5,
                    fill: "var(--color-revenue)",
                    stroke: "#ffffff",
                    strokeWidth: 2,
                  }}
                />
              </LineChart>
            </ChartContainer>
          ) : (
            <ChartEmptyState>
              Belum ada pendapatan terkonfirmasi pada rentang ini.
            </ChartEmptyState>
          )}
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="min-w-0 border border-[#d9dedb] bg-white">
          <header className="border-b border-[#e4e6e2] px-5 py-4 sm:px-6">
            <h2 className="text-base font-semibold text-[#1d252b]">
              Produk terlaris
            </h2>
            <p className="mt-0.5 text-xs text-[#59666c]">
              Lima produk teratas dari pesanan lunas dan tidak dibatalkan.
            </p>
          </header>
          <div className="px-2 py-4 sm:px-4 sm:py-5">
            {data.topProducts.length > 0 ? (
              <ChartContainer
                config={productChartConfig}
                className="h-[280px] w-full aspect-auto"
              >
                <BarChart
                  accessibilityLayer
                  data={data.topProducts}
                  layout="vertical"
                  margin={{ top: 4, right: 12, bottom: 4, left: 4 }}
                >
                  <CartesianGrid horizontal={false} stroke="#e5e9e6" />
                  <XAxis type="number" hide />
                  <YAxis
                    type="category"
                    dataKey="product_name"
                    width={110}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "#36424a", fontSize: 12 }}
                  />
                  <ChartTooltip
                    cursor={{ fill: "#f0f1ee" }}
                    content={
                      <ChartTooltipContent
                        formatter={(value) =>
                          `${countFormatter.format(Number(value))} item`
                        }
                      />
                    }
                  />
                  <Bar
                    dataKey="total_qty"
                    fill="var(--color-total_qty)"
                    radius={2}
                    barSize={24}
                  />
                </BarChart>
              </ChartContainer>
            ) : (
              <ChartEmptyState>
                Belum ada produk terjual pada rentang ini.
              </ChartEmptyState>
            )}
          </div>
        </section>

        <section className="min-w-0 border border-[#d9dedb] bg-white">
          <header className="border-b border-[#e4e6e2] px-5 py-4 sm:px-6">
            <h2 className="text-base font-semibold text-[#1d252b]">
              Komposisi status pesanan
            </h2>
            <p className="mt-0.5 text-xs text-[#59666c]">
              Termasuk pesanan yang dibatalkan.
            </p>
          </header>
          <div className="p-5 sm:p-6">
            {statusData.length > 0 ? (
              <div className="grid items-center gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(130px,0.8fr)]">
                <ChartContainer
                  config={statusChartConfig}
                  className="mx-auto h-[240px] w-full max-w-[300px] aspect-auto"
                >
                  <PieChart>
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          nameKey="status"
                          formatter={(value) =>
                            `${countFormatter.format(Number(value))} pesanan`
                          }
                        />
                      }
                    />
                    <Pie
                      data={statusData}
                      dataKey="count"
                      nameKey="status"
                      innerRadius={62}
                      outerRadius={94}
                      paddingAngle={2}
                      stroke="#fff"
                      strokeWidth={2}
                    >
                      {statusData.map((status) => (
                        <Cell
                          key={status.status}
                          fill={status.color}
                          aria-label={`${statusChartConfig[status.status].label}: ${countFormatter.format(status.count)}`}
                        />
                      ))}
                    </Pie>
                  </PieChart>
                </ChartContainer>
                <ul className="space-y-3">
                  {statusData.map((status) => {
                    const pct =
                      totalStatusCount > 0
                        ? status.count / totalStatusCount
                        : 0;
                    return (
                      <li
                        key={status.status}
                        className="flex items-center justify-between gap-3 text-sm"
                      >
                        <span className="flex min-w-0 items-center gap-2 text-[#59666c]">
                          <span
                            aria-hidden="true"
                            className="size-2 shrink-0"
                            style={{ backgroundColor: status.color }}
                          />
                          <span className="truncate">
                            {statusChartConfig[status.status].label}
                          </span>
                        </span>
                        <span className="flex shrink-0 items-baseline gap-2">
                          <span className="font-semibold tabular-nums text-[#1d252b]">
                            {countFormatter.format(status.count)}
                          </span>
                          <span className="w-9 text-right text-xs tabular-nums text-[#59666c]">
                            {percentFormatter.format(pct)}
                          </span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : (
              <ChartEmptyState>
                Belum ada pesanan pada rentang ini.
              </ChartEmptyState>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat laporan penjualan"
      className="mt-6 animate-pulse pb-12"
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => (
          <div
            key={index}
            className="border border-[#e4e6e2] bg-white px-4 py-4 sm:px-5 sm:py-5"
          >
            <Skeleton className="h-3 w-24 bg-[#e6e9e6]" />
            <Skeleton className="mt-3 h-7 w-28 bg-[#e6e9e6]" />
          </div>
        ))}
      </div>

      <div className="mt-6 border border-[#e4e6e2] bg-white">
        <div className="border-b border-[#e4e6e2] px-5 py-4 sm:px-6">
          <Skeleton className="h-5 w-48 bg-[#e6e9e6]" />
          <Skeleton className="mt-2 h-3 w-64 bg-[#e6e9e6]" />
        </div>
        <div className="px-4 py-5 sm:px-6">
          <Skeleton className="h-[260px] w-full bg-[#e6e9e6]" />
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {Array.from({ length: 2 }, (_, index) => (
          <div key={index} className="border border-[#e4e6e2] bg-white">
            <div className="border-b border-[#e4e6e2] px-5 py-4 sm:px-6">
              <Skeleton className="h-5 w-40 bg-[#e6e9e6]" />
              <Skeleton className="mt-2 h-3 w-56 bg-[#e6e9e6]" />
            </div>
            <div className="p-5 sm:p-6">
              <Skeleton className="h-[260px] w-full bg-[#e6e9e6]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function DashboardError({
  isFetching,
  onRetry,
}: {
  isFetching: boolean;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="mt-6 flex flex-col items-start gap-4 border border-[#b65b4d] bg-[#fbf0ed] px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6"
    >
      <div>
        <h2 className="font-semibold text-[#7b2f27]">
          Laporan penjualan belum dapat dimuat.
        </h2>
        <p className="mt-1 text-sm leading-6 text-[#7b2f27]">
          Periksa koneksi atau akses admin, lalu coba lagi.
        </p>
      </div>
      <Button
        type="button"
        variant="outline"
        disabled={isFetching}
        onClick={onRetry}
        className="shrink-0 border-[#b65b4d] bg-white text-[#7b2f27] hover:bg-[#f8e6e2]"
      >
        {isFetching ? "Memuat..." : "Coba lagi"}
      </Button>
    </div>
  );
}

function ChartEmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="status"
      className="flex h-[280px] items-center justify-center px-4 text-center text-sm text-[#59666c]"
    >
      {children}
    </div>
  );
}
