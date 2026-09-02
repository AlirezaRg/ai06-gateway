import createIntlMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { routing } from "./i18n/routing";

const intlMiddleware = createIntlMiddleware(routing);

/** Locale-agnostic pathnames that require an authenticated session. */
const PROTECTED_SEGMENTS = ["ejari", "cheques", "maintenance", "dashboard", "account", "landlord"];

function stripLocale(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean);
  const locales: readonly string[] = routing.locales;
  if (segments.length > 0 && locales.includes(segments[0])) {
    segments.shift();
  }
  return "/" + segments.join("/");
}

function getLocaleFromPath(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean);
  const locales: readonly string[] = routing.locales;
  if (segments.length > 0 && locales.includes(segments[0])) {
    return segments[0];
  }
  return routing.defaultLocale;
}

export default async function middleware(request: NextRequest) {
  // Run the next-intl middleware first (locale detection/redirect/rewrite),
  // then layer Supabase session refresh + route protection on top of the
  // response it produced, so both continue to behave as before.
  const response = intlMiddleware(request);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    // Supabase not configured (e.g. CI without secrets) — skip auth checks.
    return response;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const bare = stripLocale(request.nextUrl.pathname);
  const firstSegment = bare.split("/").filter(Boolean)[0] ?? "";

  if (!user && PROTECTED_SEGMENTS.includes(firstSegment)) {
    const locale = getLocaleFromPath(request.nextUrl.pathname);
    const loginUrl = new URL(`/${locale}/auth/login`, request.url);
    loginUrl.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: ["/((?!api|trpc|auth/callback|_next|_vercel|.*\\..*).*)"],
};
