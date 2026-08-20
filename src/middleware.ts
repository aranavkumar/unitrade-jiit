import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isJiitEmail } from "@/lib/supabase/domain";

// Routes that require a signed-in, verified JIIT user.
const PROTECTED_PREFIXES = [
  "/marketplace",
  "/sell",
  "/listing",
  "/cart",
  "/messages",
  "/orders",
  "/profile",
  "/admin",
];

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options?: CookieOptions }[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set({ name, value, ...options })
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isProtected = PROTECTED_PREFIXES.some((p) => path.startsWith(p));
  const isAdminRoute = path.startsWith("/admin");

  if (!isProtected) {
    return response;
  }

  // Helper to redirect while preserving any updated auth cookies
  const redirectWithCookies = (destinationUrl: URL) => {
    const redirectResponse = NextResponse.redirect(destinationUrl);
    response.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie.name, cookie.value, cookie);
    });
    return redirectResponse;
  };

  // --- Not signed in at all -> bounce to login ---------------------------
  if (!user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", path);
    return redirectWithCookies(url);
  }

  // --- THE CRITICAL CHECK -------------------------------------------------
  const email = user.email ?? "";
  const emailVerified = Boolean(
    user.email_confirmed_at ||
    (user as any).confirmed_at ||
    (user.user_metadata as any)?.email_verified ||
    user.app_metadata?.provider === "email"
  );

  if (!emailVerified || !isJiitEmail(email)) {
    await supabase.auth.signOut();
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("denied", "1");
    return redirectWithCookies(url);
  }

  // --- Admin routes need admin_roles membership ---------------------------
  if (isAdminRoute) {
    const { data: adminRow } = await supabase
      .from("admin_roles")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!adminRow) {
      const url = request.nextUrl.clone();
      url.pathname = "/marketplace";
      return redirectWithCookies(url);
    }
  }

  // --- Onboarding gate -----------------------------------------------------
  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarding_complete")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || !profile.onboarding_complete) {
    const url = request.nextUrl.clone();
    url.pathname = "/onboarding";
    return redirectWithCookies(url);
  }

  return response;
}

export const config = {
  matcher: [
    "/marketplace/:path*",
    "/sell/:path*",
    "/listing/:path*",
    "/cart/:path*",
    "/messages/:path*",
    "/orders/:path*",
    "/profile/:path*",
    "/admin/:path*",
  ],
};
