import type { MetadataRoute } from "next";

import { getAppUrl } from "@/lib/supabase/env";

export default function robots(): MetadataRoute.Robots {
  const base = getAppUrl().replace(/\/$/, "");

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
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
        "/login",
        "/register",
        "/forgot-password",
        "/reset-password",
        "/verify-email",
        "/account-disabled",
        "/auth/",
        "/api/",
      ],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
