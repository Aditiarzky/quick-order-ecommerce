import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/features/auth/AdminLoginForm";
import { getAdminAccess } from "@/lib/supabase/admin";

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginLoading />}>
      <LoginContent />
    </Suspense>
  );
}

async function LoginContent() {
  const access = await getAdminAccess();

  if (access.isAdmin) {
    redirect("/admin");
  }

  return (
    <AdminLoginForm
      initialMessage={
        access.user ? "Akun ini tidak terdaftar sebagai admin." : null
      }
    />
  );
}

function LoginLoading() {
  return (
    <div
      data-storefront
      className="flex min-h-screen flex-col bg-[#fafaf8] text-[#1d252b]"
    >
      <header className="border-b border-[#d9dedb]">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center px-4 sm:px-8 lg:px-12">
          <span className="text-lg font-bold tracking-tight">QuickOrder</span>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[520px] flex-1 px-4 py-12 sm:px-8 sm:py-16">
        <h1 className="text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
          Masuk sebagai admin
        </h1>
        <p className="mt-4 text-sm text-[#59666c]" aria-live="polite">
          Memeriksa sesi...
        </p>
      </main>
    </div>
  );
}
