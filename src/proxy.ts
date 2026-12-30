import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { ROLE_HOME, getPostAuthPath, isAuthPage, requiredRole } from "@/lib/navigation";
import { getSupabaseEnv } from "@/lib/supabase/env";
import type { UserRole } from "@/lib/types";

// Refreshes the Supabase session cookie and redirects by session and role.
// Pages re-check the role (src/lib/auth.ts) and RLS protects the data itself.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  // Supabase only passes these on the first cookie write, so keep them across response rebuilds.
  const cacheHeaders: Record<string, string> = {};
  const { url, key } = getSupabaseEnv();

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet, headers) => {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        // Keeps shared caches from storing a response that carries refreshed session cookies.
        Object.assign(cacheHeaders, headers);
        for (const [name, value] of Object.entries(cacheHeaders)) {
          response.headers.set(name, value);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname, search } = request.nextUrl;
  const redirectTo = (path: string) => {
    const redirect = NextResponse.redirect(new URL(path, request.url));
    for (const cookie of response.cookies.getAll()) {
      redirect.cookies.set(cookie);
    }
    for (const [name, value] of Object.entries(cacheHeaders)) {
      redirect.headers.set(name, value);
    }
    return redirect;
  };

  const needed = requiredRole(pathname);
  const onAuthPage = isAuthPage(pathname);

  if (!user) {
    if (!needed) return response;
    return redirectTo(`/login?next=${encodeURIComponent(`${pathname}${search}`)}`);
  }
  if (!needed && !onAuthPage) return response;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single<{ role: UserRole }>();
  // A session without a profile cannot be routed by role; let the auth pages render.
  if (!profile) return onAuthPage ? response : redirectTo("/login");

  if (onAuthPage) {
    return redirectTo(getPostAuthPath(profile.role, request.nextUrl.searchParams.get("next")));
  }
  if (needed !== profile.role) return redirectTo(ROLE_HOME[profile.role]);

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
