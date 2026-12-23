import { NextResponse } from "next/server";

import { safeInternalPath } from "@/lib/security/redirect";
import { getAppUrl, getPublicSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const next = safeInternalPath(requestUrl.searchParams.get("next"));
  const redirectTo = new URL(next, getAppUrl());

  if (!getPublicSupabaseEnv()) {
    return NextResponse.redirect(new URL("/login", getAppUrl()));
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return NextResponse.redirect(
        new URL("/login?error=auth_callback", getAppUrl()),
      );
    }
  }

  return NextResponse.redirect(redirectTo);
}
