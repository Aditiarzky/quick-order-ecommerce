"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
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

type DashboardPeriod = "today" | "7d" | "30d";

const periods: { value: DashboardPeriod; label: string }[] = [
  { value: "today", label: "Hari ini" },
  { value: "7d", label: "7 hari" },
  { value: "30d", label: "30 hari" },
];

const countFormatter = new Intl.NumberFormat("id-ID");
const compactCurrencyFormatter = new Intl.NumberFormat("id-ID", {
  notation: "compact",
  maximumFractionDigits: 1,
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

function getDashboardRange(period: DashboardPeriod): DashboardRange & {
  startDay: string;
  endDay: string;
} {
  const now = new Date();
  const year = getJakartaDatePart(now, "year");
  const month = getJakartaDatePart(now, "month");
  const day = getJakartaDatePart(now, "day");
  const dayCount = period === "today" ? 1 : period === "7d" ? 7 : 30;
  const startDay = dateKey(year, month, day - dayCount + 1);
  const endDay = dateKey(year, month, day);

  return {
    from: new Date(`${startDay}T00:00:00.000+07:00`).toISOString(),
    to: now.toISOString(),
    startDay,
    endDay,
  };
}

function getRevenueSeries(
  startDay: string,
  endDay: string,
  salesByDay: { day: string; revenue: number }[],
) {
  const revenueByDay = new Map(
    salesByDay.map(({ day, revenue }) => [day, revenue]),
  );
  const start = Date.parse(`${startDay}T00:00:00.000Z`);
  const end = Date.parse(`${endDay}T00:00:00.000Z`);
  const series: { day: string; label: string; revenue: number }[] = [];

  for (let timestamp = start; timestamp <= end; timestamp += 86_400_000) {
    const day = new Date(timestamp).toISOString().slice(0, 10);
    series.push({
      day,
      label: dayLabelFormatter.format(new Date(`${day}T00:00:00.000+07:00`)),
      revenue: revenueByDay.get(day) ?? 0,
    });
  }

  return series;
}

export function AdminDashboard() {
  const [period, setPeriod] = useState<DashboardPeriod>("7d");
  const range = useMemo(() => getDashboardRange(period), [period]);
  const dashboardQuery = useDashboard({
    from: range.from,
    to: range.to,
  });

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8 lg:px-12">
      <div className="flex flex-col gap-5 border-b border-[#d9dedb] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-[-0.035em]">
            Ringkasan toko
          </h1>
          <p className="mt-2 max-w-[65ch] text-sm leading-6 text-[#59666c]">
            Pendapatan menghitung pesanan yang sudah dibayar. Pesanan yang
            dibatalkan tidak masuk ke ringkasan penjualan.
          </p>
        </div>
        <div
          aria-label="Rentang waktu dashboard"
          className="flex w-full border border-[#d9dedb] p-1 sm:w-auto"
          role="group"
        >
          {periods.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={period === option.value}
              onClick={() => setPeriod(option.value)}
              className={`min-h-10 flex-1 px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#175c9c] sm:flex-none ${
                period === option.value
                  ? "bg-[#175c9c] text-white"
                  : "text-[#36424a] hover:bg-[#f0f1ee]"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {dashboardQuery.isPending ? (
        <DashboardSkeleton />
      ) : dashboardQuery.isError ? (
        <DashboardError
          isFetching={dashboardQuery.isFetching}
          onRetry={() => void dashboardQuery.refetch()}
        />
      ) : (
        <DashboardData
          data={dashboardQuery.data}
          range={range}
        />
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

  const metrics = [
    {
      label: "Total pendapatan",
      value: formatCurrency(data.summary.total_revenue),
    },
    {
      label: "Jumlah pesanan",
      value: countFormatter.format(data.summary.total_orders),
    },
    {
      label: "Rata-rata nilai pesanan",
      value: formatCurrency(data.summary.avg_order_value),
    },
    {
      label: "Pesanan pending",
      value: countFormatter.format(data.summary.pending_orders),
    },
    {
      label: "Item terjual",
      value: countFormatter.format(data.summary.items_sold),
    },
  ];

  return (
    <div className="pb-12">
      <dl className="mt-2 grid grid-cols-2 border-b border-[#d9dedb] sm:grid-cols-3 lg:grid-cols-5">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="min-w-0 border-b border-[#d9dedb] py-5 pr-3 sm:pr-5 lg:border-b-0"
          >
            <dt className="text-sm leading-5 text-[#59666c]">
              {metric.label}
            </dt>
            <dd className="mt-2 break-words text-2xl font-semibold tracking-tight tabular-nums text-[#1d252b]">
              {metric.value}
            </dd>
          </div>
        ))}
      </dl>

      <section
        aria-labelledby="revenue-chart-heading"
        className="mt-8 border-y border-[#d9dedb] bg-white px-4 py-5 sm:px-6"
      >
        <div className="mb-5">
          <h2 id="revenue-chart-heading" className="text-lg font-semibold">
            Tren pendapatan per hari
          </h2>
          <p className="mt-1 text-sm text-[#59666c]">
            Hanya pesanan yang sudah dibayar dan tidak dibatalkan.
          </p>
        </div>
        {revenueSeries.some((item) => item.revenue > 0) ? (
          <ChartContainer
            config={revenueChartConfig}
            className="h-[280px] w-full aspect-auto"
          >
            <LineChart
              data={revenueSeries}
              margin={{ top: 8, right: 12, bottom: 0, left: 8 }}
            >
              <CartesianGrid vertical={false} stroke="#e5e9e6" />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                minTickGap={18}
                tick={{ fill: "#59666c", fontSize: 12 }}
              />
              <YAxis
                width={68}
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#59666c", fontSize: 12 }}
                tickFormatter={(value: number) =>
                  `Rp${compactCurrencyFormatter.format(value)}`
                }
              />
              <ChartTooltip
                cursor={{ stroke: "#d9dedb", strokeDasharray: "4 4" }}
                content={
                  <ChartTooltipContent
                    formatter={(value) => formatCurrency(Number(value))}
                  />
                }
              />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke="var(--color-revenue)"
                strokeWidth={2}
                dot={{ r: 3, fill: "var(--color-revenue)" }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ChartContainer>
        ) : (
          <ChartEmptyState>
            Belum ada pendapatan yang dibayar pada rentang ini.
          </ChartEmptyState>
        )}
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section
          aria-labelledby="top-products-heading"
          className="min-w-0 border-y border-[#d9dedb] bg-white px-4 py-5 sm:px-6"
        >
          <div className="mb-5">
            <h2 id="top-products-heading" className="text-lg font-semibold">
              Produk terlaris
            </h2>
            <p className="mt-1 text-sm text-[#59666c]">
              Diurutkan berdasarkan jumlah item dari pesanan yang tidak
              dibatalkan.
            </p>
          </div>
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
        </section>

        <section
          aria-labelledby="status-chart-heading"
          className="min-w-0 border-y border-[#d9dedb] bg-white px-4 py-5 sm:px-6"
        >
          <div className="mb-5">
            <h2 id="status-chart-heading" className="text-lg font-semibold">
              Komposisi status pesanan
            </h2>
            <p className="mt-1 text-sm text-[#59666c]">
              Termasuk pesanan yang dibatalkan.
            </p>
          </div>
          {statusData.length > 0 ? (
            <div className="grid items-center gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(120px,0.8fr)]">
              <ChartContainer
                config={statusChartConfig}
                className="mx-auto h-[240px] w-full max-w-[320px] aspect-auto"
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
                {statusData.map((status) => (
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
                    <span className="font-medium tabular-nums text-[#1d252b]">
                      {countFormatter.format(status.count)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <ChartEmptyState>
              Belum ada pesanan pada rentang ini.
            </ChartEmptyState>
          )}
        </section>
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat ringkasan dashboard"
      className="mt-2 animate-pulse pb-12"
    >
      <div className="grid grid-cols-2 border-b border-[#d9dedb] sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => (
          <div
            key={index}
            className="border-b border-[#d9dedb] py-5 pr-4"
          >
            <Skeleton className="h-4 w-28 bg-[#e6e9e6]" />
            <Skeleton className="mt-3 h-7 w-32 bg-[#e6e9e6]" />
          </div>
        ))}
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <Skeleton className="h-[340px] w-full bg-[#e6e9e6] lg:col-span-2" />
        <Skeleton className="h-[340px] w-full bg-[#e6e9e6]" />
        <Skeleton className="h-[340px] w-full bg-[#e6e9e6]" />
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
      className="mt-8 border border-[#b65b4d] bg-[#fbf0ed] px-4 py-5 text-[#7b2f27] sm:px-6"
    >
      <h2 className="font-semibold">Ringkasan dashboard belum dapat dimuat.</h2>
      <p className="mt-1 text-sm leading-6">
        Periksa koneksi atau akses admin, lalu coba lagi.
      </p>
      <Button
        type="button"
        variant="outline"
        disabled={isFetching}
        onClick={onRetry}
        className="mt-4 border-[#b65b4d] text-[#7b2f27] hover:bg-[#f8e6e2]"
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
