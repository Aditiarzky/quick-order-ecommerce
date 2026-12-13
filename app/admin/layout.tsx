import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { AdminLogoutButton } from "@/features/auth/AdminLogoutButton";
import { requireAdmin } from "@/lib/supabase/admin";
import { BarChart3, ClipboardList, Package } from "lucide-react";
import { Logo } from "@/components/shared/Logo";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AdminContent>{children}</AdminContent>
    </Suspense>
  );
}

async function AdminContent({ children }: { children: ReactNode }) {
  await requireAdmin();

  return (
    <div data-storefront className="min-h-screen bg-[#fafaf8] text-[#1d252b]">
      <header className="sticky top-0 z-20 border-b border-[#d9dedb] bg-[#fafaf8]/90 backdrop-blur-md">
        <div className="mx-auto flex min-h-16 max-w-360 flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 sm:flex-nowrap sm:px-8 sm:py-0 lg:px-12">
          <div className="flex items-center gap-2.5">
            <Logo />
            <span className="border border-[#175c9c]/30 bg-[#eef4f8] px-1.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-[#175c9c]">
              Admin
            </span>
          </div>

         <div className="order-1 flex w-full min-w-0 items-center justify-between gap-2 border-t border-[#e4e6e2] pt-1.5 sm:order-none sm:w-auto sm:gap-5 sm:border-t-0 sm:pt-0">
  <nav
    aria-label="Navigasi admin"
    className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto text-xs sm:flex-none sm:gap-4 sm:overflow-visible sm:text-sm"
  >
    <Link
      href="/admin"
      className="inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap px-1.5 font-medium text-[#36424a] underline-offset-4 transition-colors hover:text-[#175c9c] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#175c9c]"
    >
      <BarChart3 aria-hidden="true" size={16} strokeWidth={1.8} />
      <span>Laporan</span>
    </Link>

    <Link
      href="/admin/orders"
      className="inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap px-1.5 font-medium text-[#36424a] underline-offset-4 transition-colors hover:text-[#175c9c] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#175c9c]"
    >
      <ClipboardList aria-hidden="true" size={16} strokeWidth={1.8} />
      <span>Transaksi</span>
    </Link>

    <Link
      href="/admin/products"
      className="inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap px-1.5 font-medium text-[#36424a] underline-offset-4 transition-colors hover:text-[#175c9c] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#175c9c]"
    >
      <Package aria-hidden="true" size={16} strokeWidth={1.8} />
      <span>Produk</span>
    </Link>
  </nav>

  <div className="shrink-0 border-l border-[#d9dedb] pl-2 sm:pl-4">
    <AdminLogoutButton />
  </div>
</div>

        </div>
      </header>
      <main className="bg-[#fafaf8] bg-[linear-gradient(to_bottom,rgba(23,92,156,0.10)_0px,rgba(23,92,156,0.04)_160px,transparent_320px)] bg-no-repeat text-[#1d252b]">
        {children}
      </main>
    </div>
  );
}

function AdminLoading() {
  return (
    <div data-storefront className="min-h-screen bg-[#fafaf8] text-[#1d252b]">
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
