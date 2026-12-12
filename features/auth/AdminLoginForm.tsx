"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { LoaderCircle, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import {
  adminLoginSchema,
  type AdminLoginValues,
} from "@/lib/validators";

export function AdminLoginForm({
  initialMessage,
}: {
  initialMessage: string | null;
}) {
  const router = useRouter();
  const [submitError, setSubmitError] = useState(initialMessage);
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
      className="flex min-h-screen flex-col bg-[#fafaf8] text-[#1d252b]"
    >
      <header className="border-b border-[#d9dedb]">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center px-4 sm:px-8 lg:px-12">
          <Link
            href="/"
            className="text-lg font-bold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#175c9c]"
          >
            QuickOrder
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[520px] flex-1 px-4 py-12 sm:px-8 sm:py-16">
        <div className="border-b border-[#d9dedb] pb-5">
          <h1 className="text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
            Masuk sebagai admin
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#59666c]">
            Gunakan email dan password akun admin yang terdaftar.
          </p>
        </div>

        {submitError && (
          <p
            role="alert"
            className="mt-6 border border-[#b65b4d] bg-[#fbf0ed] px-4 py-3 text-sm text-[#7b2f27]"
          >
            {submitError}
          </p>
        )}

        <form
          noValidate
          onSubmit={handleSubmit(submitLogin)}
          className="mt-7 space-y-6"
        >
          <div className="space-y-2">
            <Label htmlFor="admin-email">Email</Label>
            <Input
              id="admin-email"
              type="email"
              autoComplete="username"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "admin-email-error" : undefined}
              {...register("email")}
            />
            {errors.email?.message && (
              <p
                id="admin-email-error"
                role="alert"
                className="text-sm text-[#9b3d32]"
              >
                {errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="admin-password">Password</Label>
            <Input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password ? "admin-password-error" : undefined
              }
              {...register("password")}
            />
            {errors.password?.message && (
              <p
                id="admin-password-error"
                role="alert"
                className="text-sm text-[#9b3d32]"
              >
                {errors.password.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-[#175c9c] text-white hover:bg-[#104a7d]"
          >
            {isSubmitting ? (
              <>
                <LoaderCircle
                  aria-hidden="true"
                  size={16}
                  className="animate-spin"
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

        <Link
          href="/"
          className="mt-8 inline-flex min-h-11 items-center text-sm font-medium text-[#175c9c] underline underline-offset-4 hover:text-[#104a7d]"
        >
          Kembali ke katalog
        </Link>
      </main>
    </div>
  );
}
