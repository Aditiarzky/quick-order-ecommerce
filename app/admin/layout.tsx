import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { AdminLogoutButton } from "@/features/auth/AdminLogoutButton";
import { requireAdmin } from "@/lib/supabase/admin";

export default function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AdminContent>{children}</AdminContent>
    </Suspense>
  );
}

async function AdminContent({ children }: { children: ReactNode }) {
  await requireAdmin();

  return (
    <div
      data-storefront
      className="min-h-screen bg-[#fafaf8] text-[#1d252b]"
    >
      <header className="border-b border-[#d9dedb]">
        <div className="mx-auto flex min-h-16 max-w-[1440px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 sm:flex-nowrap sm:px-8 sm:py-0 lg:px-12">
          <Link
            href="/"
            className="text-lg font-bold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#175c9c]"
          >
            QuickOrder
          </Link>
          <div className="order-1 flex w-full items-center justify-between gap-3 sm:order-none sm:w-auto sm:gap-4">
            <nav
              aria-label="Navigasi admin"
              className="flex items-center gap-2 text-sm sm:gap-3"
            >
              <Link
                href="/admin"
                className="inline-flex min-h-11 items-center text-[#59666c] transition-colors hover:text-[#175c9c] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#175c9c]"
              >
                Ringkasan
              </Link>
              <Link
                href="/admin/orders"
                className="inline-flex min-h-11 items-center text-[#59666c] transition-colors hover:text-[#175c9c] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#175c9c]"
              >
                Transaksi
              </Link>
              <Link
                href="/admin/products"
                className="inline-flex min-h-11 items-center text-[#59666c] transition-colors hover:text-[#175c9c] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#175c9c]"
              >
                Produk
              </Link>
            </nav>
            <span className="hidden text-sm font-medium text-[#59666c] sm:inline">
              Admin
            </span>
            <AdminLogoutButton />
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}

function AdminLoading() {
  return (
    <div
      data-storefront
      className="min-h-screen bg-[#fafaf8] text-[#1d252b]"
    >
      <header className="border-b border-[#d9dedb]">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center px-4 sm:px-8 lg:px-12">
          <span className="text-lg font-bold tracking-tight">QuickOrder</span>
        </div>
      </header>
      <main className="mx-auto max-w-[1200px] px-4 py-10 sm:px-8 lg:px-12">
        <p className="text-sm text-[#59666c]" aria-live="polite">
          Memeriksa akses admin...
        </p>
      </main>
    </div>
  );
}
