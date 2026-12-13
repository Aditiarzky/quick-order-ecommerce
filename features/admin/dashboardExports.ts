import type { useDashboard } from "@/hooks/useDashboard";
import { strToU8, zipSync } from "fflate";
import { formatCurrency } from "@/lib/format";

type DashboardData = NonNullable<ReturnType<typeof useDashboard>["data"]>;

export type DashboardReportPeriod =
  | "today"
  | "yesterday"
  | "7d"
  | "30d"
  | "thisMonth"
  | "lastMonth";

export type DashboardReport = {
  data: DashboardData;
  dailySales: {
    day: string;
    label: string;
    revenue: number;
    order_count: number;
  }[];
  period: DashboardReportPeriod;
  periodLabel: string;
  startDay: string;
  endDay: string;
};

const countFormatter = new Intl.NumberFormat("id-ID");

function getOrderStatusRows(data: DashboardData) {
  return [
    ["Menunggu", data.summary.status_breakdown.pending],
    ["Diproses", data.summary.status_breakdown.processing],
    ["Selesai", data.summary.status_breakdown.completed],
    ["Dibatalkan", data.summary.status_breakdown.cancelled],
  ] as const;
}

const reportMetrics = (data: DashboardData): [string, number][] => [
  ["Pendapatan terkonfirmasi", data.summary.total_revenue],
  ["Pesanan lunas", data.summary.total_orders],
  ["Rata-rata nilai pesanan lunas", data.summary.avg_order_value],
  ["Pesanan pending (operasional)", data.summary.pending_orders],
  ["Item terjual", data.summary.items_sold],
];

function getFilename(report: DashboardReport, extension: string) {
  return `laporan-penjualan-${report.period}-${report.startDay}-${report.endDay}.${extension}`;
}

function downloadFile(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function safeText(value: string) {
  return /^[\s]*[=+\-@]/.test(value) ? `'${value}` : value;
}

function toCsvCell(value: string | number) {
  const text = typeof value === "string" ? safeText(value) : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

export function exportDashboardCsv(report: DashboardReport) {
  const { data } = report;
  const rows: (string | number)[][] = [
    ["Laporan penjualan"],
    ["Periode", report.periodLabel],
    ["Tanggal mulai", report.startDay],
    ["Tanggal akhir", report.endDay],
    [],
    ["Ringkasan", "Nilai"],
    ...reportMetrics(data).map(([label, value]) => [label, value]),
    [],
    ["Tren harian", "Tanggal", "Pendapatan terkonfirmasi", "Pesanan lunas"],
    ...report.dailySales.map((day) => [
      "Tren harian",
      day.day,
      day.revenue,
      day.order_count,
    ]),
    [],
    ["Produk terlaris (5 teratas)", "Produk", "Item terjual", "Nilai penjualan"],
    ...data.topProducts.map((product) => [
      "Produk terlaris (5 teratas)",
      product.product_name,
      product.total_qty,
      product.total_sales,
    ]),
    [],
    ["Status pesanan", "Status", "Jumlah pesanan"],
    ...getOrderStatusRows(data).map(([status, count]) => [
      "Status pesanan",
      status,
      count,
    ]),
  ];
  const csv = rows.map((row) => row.map(toCsvCell).join(",")).join("\r\n");

  downloadFile(
    getFilename(report, "csv"),
    new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
  );
}

function escapeXml(value: string) {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function getColumnName(columnNumber: number) {
  let number = columnNumber;
  let name = "";
  while (number > 0) {
    const remainder = (number - 1) % 26;
    name = String.fromCharCode(65 + remainder) + name;
    number = Math.floor((number - 1) / 26);
  }
  return name;
}

function createWorksheetXml(rows: (string | number)[][]) {
  const sheetRows = rows
    .map(
      (row, rowIndex) =>
        `<row r="${rowIndex + 1}">${row
          .map((value, columnIndex) => {
            const reference = `${getColumnName(columnIndex + 1)}${rowIndex + 1}`;
            if (typeof value === "number" && Number.isFinite(value)) {
              return `<c r="${reference}"><v>${value}</v></c>`;
            }
            return `<c r="${reference}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(String(value))}</t></is></c>`;
          })
          .join("")}</row>`,
    )
    .join("");

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${sheetRows}</sheetData></worksheet>`;
}

function createXlsxArchive(report: DashboardReport) {
  const sheetRows: { name: string; rows: (string | number)[][] }[] = [
    {
      name: "Ringkasan",
      rows: [
        ["Laporan penjualan"],
        ["Periode", report.periodLabel],
        ["Tanggal mulai", report.startDay],
        ["Tanggal akhir", report.endDay],
        [],
        ["Metrik", "Nilai"],
        ...reportMetrics(report.data),
      ],
    },
    {
      name: "Tren harian",
      rows: [
        ["Tanggal", "Pendapatan terkonfirmasi", "Pesanan lunas"],
        ...report.dailySales.map((day) => [
          day.day,
          day.revenue,
          day.order_count,
        ]),
      ],
    },
    {
      name: "Produk terlaris",
      rows: [
        ["Produk terlaris (5 teratas)", "Item terjual", "Nilai penjualan"],
        ...report.data.topProducts.map((product) => [
          product.product_name,
          product.total_qty,
          product.total_sales,
        ]),
      ],
    },
    {
      name: "Status pesanan",
      rows: [
        ["Status pesanan", "Jumlah"],
        ...getOrderStatusRows(report.data).map(([status, count]) => [
          status,
          count,
        ]),
      ],
    },
  ];
  const sheetXml = sheetRows
    .map((sheet, index) => {
      const sheetId = index + 1;
      return [
        `xl/worksheets/sheet${sheetId}.xml`,
        strToU8(createWorksheetXml(sheet.rows)),
      ] as const;
    });
  const relationships = sheetRows
    .map(
      (_, index) =>
        `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`,
    )
    .join("");
  const workbookSheets = sheetRows
    .map(
      (sheet, index) =>
        `<sheet name="${escapeXml(sheet.name)}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`,
    )
    .join("");
  const contentTypes = sheetRows
    .map(
      (_, index) =>
        `<Override PartName="/xl/worksheets/sheet${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
    )
    .join("");
  const archive = zipSync({
    "[Content_Types].xml": strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${contentTypes}</Types>`,
    ),
    "_rels/.rels": strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    ),
    "xl/workbook.xml": strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${workbookSheets}</sheets></workbook>`,
    ),
    "xl/_rels/workbook.xml.rels": strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${relationships}</Relationships>`,
    ),
    ...Object.fromEntries(sheetXml),
  });

  return archive;
}

export function exportDashboardXlsx(report: DashboardReport) {
  const buffer = createXlsxArchive(report);
  downloadFile(
    getFilename(report, "xlsx"),
    new Blob([buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
  );
}

export async function exportDashboardPdf(report: DashboardReport) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const document = new jsPDF({ unit: "mm", format: "a4" });
  const tableStyles = {
    styles: { fontSize: 8, cellPadding: 2, textColor: [29, 37, 43] as [
      number,
      number,
      number,
    ] },
    headStyles: { fillColor: [23, 92, 156] as [number, number, number] },
    margin: { left: 14, right: 14 },
  };

  document.setProperties({ title: "Laporan penjualan QuickOrder" });
  document.setFont("helvetica", "bold");
  document.setFontSize(16);
  document.text("Laporan penjualan", 14, 16);
  document.setFont("helvetica", "normal");
  document.setFontSize(9);
  document.text(`Periode: ${report.periodLabel}`, 14, 23);
  document.text(
    `Tanggal: ${report.startDay} sampai ${report.endDay}`,
    14,
    28,
  );

  autoTable(document, {
    ...tableStyles,
    startY: 34,
    head: [["Ringkasan", "Nilai"]],
    body: reportMetrics(report.data).map(([label, value], index) => [
      label,
      index === 1 || index === 3 || index === 4
        ? countFormatter.format(value)
        : formatCurrency(value),
    ]),
  });
  autoTable(document, {
    ...tableStyles,
    startY: 100,
    head: [["Produk terlaris (5 teratas)", "Item terjual", "Nilai penjualan"]],
    body: report.data.topProducts.map((product) => [
      product.product_name,
      countFormatter.format(product.total_qty),
      formatCurrency(product.total_sales),
    ]),
  });
  autoTable(document, {
    ...tableStyles,
    startY: 160,
    head: [["Status pesanan", "Jumlah"]],
    body: getOrderStatusRows(report.data).map(([status, count]) => [
      status,
      countFormatter.format(count),
    ]),
  });

  document.addPage();
  document.setFont("helvetica", "bold");
  document.setFontSize(14);
  document.text("Tren pendapatan harian", 14, 18);
  document.setFont("helvetica", "normal");
  document.setFontSize(9);
  document.text(
    `Pendapatan pesanan lunas, ${report.startDay} sampai ${report.endDay}`,
    14,
    25,
  );
  autoTable(document, {
    ...tableStyles,
    startY: 31,
    head: [["Tanggal", "Pendapatan terkonfirmasi", "Pesanan lunas"]],
    body: report.dailySales.map((day) => [
      day.day,
      formatCurrency(day.revenue),
      countFormatter.format(day.order_count),
    ]),
  });

  document.save(getFilename(report, "pdf"));
}
