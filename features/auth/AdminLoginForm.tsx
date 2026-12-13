"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ArrowLeft, Eye, EyeOff, LoaderCircle, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { adminLoginSchema, type AdminLoginValues } from "@/lib/validators";
import { startNavigationProgress } from "@/components/shared/NavigationProgress";

export function AdminLoginForm({
  initialMessage,
}: {
  initialMessage: string | null;
}) {
  const router = useRouter();
  const [submitError, setSubmitError] = useState(initialMessage);
  const [showPassword, setShowPassword] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AdminLoginValues>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function submitLogin(values: AdminLoginValues) {
    setSubmitError(null);

    try {
      const { data, error } = await createClient().auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });

      if (error) {
        console.error("QuickOrder admin sign-in failed.", error);
        setSubmitError(
          error.code === "invalid_credentials"
            ? "Email atau password tidak benar."
            : "Login belum berhasil. Periksa koneksi lalu coba lagi.",
        );
        return;
      }

      if (!data.user || !data.session) {
        setSubmitError("Sesi login belum tersedia. Silakan coba lagi.");
        return;
      }

      startNavigationProgress();
      router.replace("/admin");
      router.refresh();
    } catch (error) {
      console.error("Unable to complete QuickOrder admin sign-in.", error);
      setSubmitError("Login belum berhasil. Periksa koneksi lalu coba lagi.");
    }
  }

  return (
    <div
      data-storefront
      className="flex min-h-screen flex-col bg-[#fafaf8] bg-[linear-gradient(to_bottom,rgba(23,92,156,0.10)_0px,rgba(23,92,156,0.04)_160px,transparent_320px)] bg-no-repeat text-[#1d252b]"
    >
      <header className="sticky top-0 z-20 border-b border-[#d9dedb] bg-[#fafaf8]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-360 items-center justify-between gap-4 px-4 sm:px-8 lg:px-12">
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="text-lg font-bold tracking-tight text-[#1d252b] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#175c9c]"
            >
              QuickOrder
            </Link>
            <span className="border border-[#175c9c]/30 bg-[#eef4f8] px-1.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-[#175c9c]">
              Admin
            </span>
          </div>

          <Link
            href="/"
            className="inline-flex min-h-10 items-center gap-1.5 text-xs font-medium text-[#36424a] underline-offset-4 transition-colors hover:text-[#175c9c] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#175c9c] sm:text-sm"
          >
            <ArrowLeft aria-hidden="true" size={15} />
            <span>Katalog</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[460px] flex-1 flex-col justify-center px-4 py-12 sm:px-6">
        <Card className="gap-0 border-[#d9dedb] bg-white p-6 sm:p-7">
          <div className="border-b border-[#e4e6e2] pb-5">
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[#175c9c]">
              Panel pengelola
            </p>
            <h1 className="mt-1.5 text-2xl font-semibold tracking-[-0.03em] text-[#1d252b] sm:text-3xl">
              Masuk sebagai admin
            </h1>
            <p className="mt-1.5 text-xs leading-5 text-[#59666c] sm:text-sm">
              Gunakan email dan password akun admin yang terdaftar.
            </p>
          </div>

          {submitError && (
            <p
              role="alert"
              className="mt-5 border border-[#b65b4d] border-l-4 bg-[#fbf0ed] px-4 py-3 text-xs leading-5 text-[#7b2f27] sm:text-sm"
            >
              {submitError}
            </p>
          )}

          <form
            noValidate
            onSubmit={handleSubmit(submitLogin)}
            className="mt-6 space-y-5"
          >
            <div className="space-y-1.5">
              <Label htmlFor="admin-email" className="text-xs font-semibold">
                Email
              </Label>
              <Input
                id="admin-email"
                type="email"
                autoComplete="username"
                placeholder="admin@contoh.com"
                className="placeholder:text-xs"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={
                  errors.email ? "admin-email-error" : undefined
                }
                {...register("email")}
              />
              {errors.email?.message && (
                <p
                  id="admin-email-error"
                  role="alert"
                  className="text-xs text-[#9b3d32]"
                >
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-password" className="text-xs font-semibold">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Masukkan password"
                  className="pr-10 placeholder:text-xs"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={
                    errors.password ? "admin-password-error" : undefined
                  }
                  {...register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={
                    showPassword ? "Sembunyikan password" : "Tampilkan password"
                  }
                  className="absolute right-0 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center text-[#59666c] transition-colors hover:text-[#175c9c] focus-visible:outline-2 focus-visible:outline-[#175c9c]"
                >
                  {showPassword ? (
                    <EyeOff aria-hidden="true" size={16} />
                  ) : (
                    <Eye aria-hidden="true" size={16} />
                  )}
                </button>
              </div>
              {errors.password?.message && (
                <p
                  id="admin-password-error"
                  role="alert"
                  className="text-xs text-[#9b3d32]"
                >
                  {errors.password.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="min-h-11 w-full gap-2 bg-[#175c9c] text-white hover:bg-[#104a7d]"
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle
                    aria-hidden="true"
                    size={16}
                    className="motion-safe:animate-spin"
                  />
                  Memeriksa akun...
                </>
              ) : (
                <>
                  <LogIn aria-hidden="true" size={16} />
                  Masuk
                </>
              )}
            </Button>
          </form>
        </Card>
      </main>
    </div>
  );
}
