import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/env";

const noCacheHeaders = ["cache-control", "expires", "pragma"];

export async function proxy(request: NextRequest) {
  const { url, key } = getSupabaseEnv();
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });

        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
        Object.entries(headers).forEach(([name, value]) => {
          supabaseResponse.headers.set(name, value);
        });
      },
    },
  });

  const { data, error } = await supabase.auth.getClaims();
  const hasSupabaseCookies = request.cookies
    .getAll()
    .some(({ name }) => name.startsWith("sb-"));

  if (error && hasSupabaseCookies) {
    console.error("Unable to verify the Supabase session in Proxy.", error);
  }

  const pathname = request.nextUrl.pathname;
  const isAdminRoute =
    pathname === "/admin" || pathname.startsWith("/admin/");

  if (isAdminRoute && !data?.claims?.sub) {
    const redirectResponse = NextResponse.redirect(
      new URL("/login", request.url),
    );

    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
    noCacheHeaders.forEach((name) => {
      const value = supabaseResponse.headers.get(name);
      if (value) {
        redirectResponse.headers.set(name, value);
      }
    });

    return redirectResponse;
  }

  return supabaseResponse;
}

export const config = {
  matcher: ["/admin/:path*", "/login"],
};
