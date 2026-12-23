"use client";

import { LayoutGrid, List } from "lucide-react";

import { saveMarketplaceViewAction } from "@/features/preferences/actions";
import type { MarketplaceView } from "@/features/preferences/types";
import { cn } from "@/lib/cn";

export function MarketplaceViewToggle({
  view,
  onChange,
}: {
  view: MarketplaceView;
  onChange: (view: MarketplaceView) => void;
}) {
  return (
    <div className="inline-flex rounded-lg border border-border p-1" role="group" aria-label="Marketplace view">
      {(
        [
          ["grid", "Grid", LayoutGrid],
          ["list", "List", List],
        ] as const
      ).map(([value, label, Icon]) => (
        <button
          key={value}
          type="button"
          className={cn(
            "inline-flex h-9 items-center gap-2 rounded-md px-3 text-sm font-medium",
            view === value ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted",
          )}
          aria-pressed={view === value}
          onClick={() => {
            onChange(value);
            void saveMarketplaceViewAction(value);
          }}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  );
}
