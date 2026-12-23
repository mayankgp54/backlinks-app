"use client";

import { useState } from "react";
import Link from "next/link";

import {
  deleteSavedSearchAction,
  saveSearchAction,
} from "@/features/matching/actions";
import { marketplaceQuery } from "@/features/marketplace/params";
import type { MarketplaceFilters } from "@/features/marketplace/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function SavedSearches({
  filters,
  searches,
}: {
  filters: MarketplaceFilters;
  searches: Array<{ id: string; name: string; filters: MarketplaceFilters }>;
}) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="mb-4 rounded-2xl border border-border bg-card p-4">
      <h2 className="text-sm font-semibold">Saved searches</h2>
      <form
        className="mt-3 flex flex-col gap-2 sm:flex-row"
        onSubmit={async (event) => {
          event.preventDefault();
          const result = await saveSearchAction(name, filters);
          if (result.error) setError(result.error);
          else {
            setName("");
            setError(null);
          }
        }}
      >
        <Input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Name this search"
          aria-label="Saved search name"
        />
        <Button type="submit">Save current filters</Button>
      </form>
      {error ? <p className="mt-2 text-sm text-error">{error}</p> : null}
      <div className="mt-3 flex flex-wrap gap-2">
        {searches.map((search) => (
          <span
            key={search.id}
            className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-sm"
          >
            <Link href={marketplaceQuery({ ...filters, ...search.filters, page: 1 })}>
              {search.name}
            </Link>
            <button
              type="button"
              className="text-muted-foreground"
              onClick={() => {
                void deleteSavedSearchAction(search.id);
              }}
            >
              Remove
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}
