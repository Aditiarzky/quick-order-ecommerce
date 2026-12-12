import "server-only";

import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function getAdminAccess() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError && userError.name !== "AuthSessionMissingError") {
    console.error("Unable to verify the QuickOrder session.", userError);
    throw new Error("Sesi belum dapat diverifikasi.");
  }

  if (!user) {
    return { user: null, isAdmin: false };
  }

  const { data: adminRecord, error: adminError } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminError) {
    console.error("Unable to verify QuickOrder admin membership.", adminError);
    throw new Error("Akses admin belum dapat diverifikasi.");
  }

  return { user, isAdmin: adminRecord !== null };
}

export async function requireAdmin() {
  const access = await getAdminAccess();

  if (!access.user) {
    redirect("/login");
  }

  if (!access.isAdmin) {
    redirect("/login?error=not-admin");
  }

  return access.user;
}
