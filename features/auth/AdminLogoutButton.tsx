"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

export function AdminLogoutButton() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function signOut() {
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const { error } = await createClient().auth.signOut();
      if (error) {
        console.error("QuickOrder admin sign-out failed.", error);
        setErrorMessage("Belum berhasil keluar. Periksa koneksi lalu coba lagi.");
        return;
      }

      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("Unable to complete QuickOrder admin sign-out.", error);
      setErrorMessage("Belum berhasil keluar. Periksa koneksi lalu coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        type="button"
        variant="outline"
        onClick={() => void signOut()}
        disabled={isSubmitting}
        className="min-h-11 border-[#b8c0bd] text-[#36424a]"
      >
        <LogOut aria-hidden="true" size={15} />
        {isSubmitting ? "Keluar..." : "Keluar"}
      </Button>
      {errorMessage && (
        <p role="alert" className="max-w-56 text-right text-xs text-[#7b2f27]">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
