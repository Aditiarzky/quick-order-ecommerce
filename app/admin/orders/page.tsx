import { Suspense } from "react";
import { OrdersTable } from "@/features/admin/OrdersTable";

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<OrdersTableFallback />}>
      <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8 lg:px-12">
        <OrdersTable />
      </main>
    </Suspense>
  );
}

function OrdersTableFallback() {
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8 lg:px-12">
      <p className="text-sm text-[#59666c]" aria-live="polite">
        Memuat transaksi...
      </p>
    </main>
  );
}
