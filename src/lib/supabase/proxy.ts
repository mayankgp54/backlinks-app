import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { getPublicSupabaseEnv } from "@/lib/supabase/env";

const protectedPrefixes = [
  "/dashboard",
  "/profile",
  "/websites",
  "/marketplace",
  "/requests",
  "/analytics",
  "/chat",
  "/links",
  "/notifications",
  "/settings",
  "/admin",
  "/account-disabled",
];

const guestOnlyPrefixes = [
  "/login",
  "/register",
  "/forgot-password",
];

function matchesPrefix(pathname: string, prefixes: string[]) {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function copySessionCookies(from: NextResponse, to: NextResponse) {
  from.cookies.getAll().forEach((cookie) => {
    to.cookies.set(cookie);
  });
  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = from.headers.get(header);
    if (value) {
      to.headers.set(header, value);
    }
  }
  return to;
}

export async function updateSession(request: NextRequest) {
  const supabaseResponse = NextResponse.next({ request });
  const env = getPublicSupabaseEnv();

  if (!env) {
    return supabaseResponse;
  }

  try {
    return await updateSessionWithEnv(request, env, supabaseResponse);
  } catch {
    return supabaseResponse;
  }
}

async function updateSessionWithEnv(
  request: NextRequest,
  env: { url: string; key: string },
  initialResponse: NextResponse,
) {
  let supabaseResponse = initialResponse;

  const supabase = createServerClient(env.url, env.key, {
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
        Object.entries(headers).forEach(([key, value]) => {
          supabaseResponse.headers.set(key, value);
        });
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const pathname = request.nextUrl.pathname;
  const isAuthenticated = Boolean(claims?.sub);

  if (!isAuthenticated && matchesPrefix(pathname, protectedPrefixes)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return copySessionCookies(
      supabaseResponse,
      NextResponse.redirect(url),
    );
  }

  if (isAuthenticated && matchesPrefix(pathname, guestOnlyPrefixes)) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return copySessionCookies(
      supabaseResponse,
      NextResponse.redirect(url),
    );
  }

  return supabaseResponse;
}
