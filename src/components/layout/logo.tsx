import Link from "next/link";

import { siteConfig } from "@/config/site";

export function Logo({
  href = "/",
  compact = false,
}: {
  href?: string;
  compact?: boolean;
}) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 font-semibold">
      <svg
        viewBox="0 0 32 32"
        className="h-8 w-8"
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="8" fill="#4F46E5" />
        <path
          d="M9 16h14"
          stroke="#C7D2FE"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="9" cy="16" r="3.2" fill="#FFFFFF" />
        <circle cx="23" cy="16" r="3.2" fill="#5EEAD4" />
        <path
          d="M16 10.5v11"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      {compact ? (
        <span className="sr-only">{siteConfig.name}</span>
      ) : (
        <span className="leading-tight">
          <span className="block text-foreground">{siteConfig.name}</span>
          <span className="hidden text-[11px] font-medium text-muted-foreground sm:block">
            Backlink exchange
          </span>
        </span>
      )}
    </Link>
  );
}
