import type { MetadataRoute } from "next";

import { getAppUrl } from "@/lib/supabase/env";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getAppUrl().replace(/\/$/, "");
  const pages = [
    "",
    "/about",
    "/contact",
    "/guidelines",
    "/terms",
    "/privacy",
  ];

  return pages.map((path) => ({
    url: `${base}${path || "/"}`,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : 0.6,
  }));
}
