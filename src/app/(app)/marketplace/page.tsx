import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Store } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { LoadingState } from "@/components/states/loading-state";
import { MarketplaceVisitTracker } from "@/features/dashboard/components/marketplace-visit";
import { MarketplaceFilterForm } from "@/features/marketplace/components/filters";
import { MarketplacePagination } from "@/features/marketplace/components/pagination";
import { MarketplaceResults } from "@/features/marketplace/components/results";
import { parseMarketplaceFilters } from "@/features/marketplace/params";
import { searchMarketplace } from "@/features/marketplace/queries";
import { SavedSearches } from "@/features/matching/components/saved-searches";
import {
  attachMatchScores,
  getOwnMatchSite,
  listFavoriteIds,
  listSavedSearches,
} from "@/features/matching/queries";
import { getUserPreferences } from "@/features/preferences/queries";
import { getTrustResults } from "@/features/trust/queries";
import { listCategories } from "@/features/websites/queries";
import { requireProfile } from "@/lib/auth/dal";

export const metadata: Metadata = {
  title: "Marketplace",
};

async function MarketplaceContent({
  searchParams,
}: {
  searchParams: PageProps<"/marketplace">["searchParams"];
}) {
  const { user } = await requireProfile();
  const filters = parseMarketplaceFilters(await searchParams);
  const [categories, result, preferences, ownSite, favoriteIds, searches] =
    await Promise.all([
      listCategories(),
      searchMarketplace(filters),
      getUserPreferences(),
      getOwnMatchSite(),
      listFavoriteIds(),
      listSavedSearches(),
    ]);
  const scored = attachMatchScores(result.websites, ownSite);
  const matches = Object.fromEntries(
    scored.map((item) => [item.website.id, item.match]),
  );
  const trustMap = await getTrustResults(
    result.websites.map((website) => website.owner_id),
  );
  const trusts = Object.fromEntries(trustMap);

  const hasFilters = Boolean(
    filters.q ||
      filters.category ||
      filters.language ||
      filters.country ||
      filters.minTraffic ||
      filters.minRating ||
      filters.placement ||
      filters.preferredRel ||
      filters.hideOwn,
  );

  return (
    <>
      <MarketplaceVisitTracker />
      <PageHeader
        title="Marketplace"
        description="Approved websites available for collaboration requests."
        actions={
          <>
            <Link
              href="/marketplace/favorites"
              className="inline-flex h-11 items-center rounded-lg border border-border px-4 text-sm font-medium"
            >
              Favorites
            </Link>
            <Link
              href="/marketplace/alerts"
              className="inline-flex h-11 items-center rounded-lg border border-border px-4 text-sm font-medium"
            >
              Match alerts
            </Link>
          </>
        }
      />
      <MarketplaceFilterForm categories={categories} filters={filters} />
      <div className="mt-4">
        <SavedSearches
          filters={filters}
          searches={searches.map((search) => ({
            id: search.id,
            name: search.name,
            filters: search.filters as typeof filters,
          }))}
        />
      </div>
      <div className="mt-6">
        {result.websites.length === 0 ? (
          <EmptyState
            icon={<Store className="h-6 w-6" aria-hidden="true" />}
            title={hasFilters ? "No matching websites" : "No approved websites yet"}
            description={
              hasFilters
                ? "Try a broader search or clear the filters."
                : "Approved listings will appear here after an editor reviews them."
            }
          />
        ) : (
          <>
            <p className="mb-4 text-sm text-muted-foreground">
              {result.total} approved {result.total === 1 ? "website" : "websites"}
            </p>
            <MarketplaceResults
              websites={result.websites}
              userId={user.id}
              initialView={preferences.marketplace_view}
              matches={matches}
              favoriteIds={favoriteIds}
              trusts={trusts}
            />
            <MarketplacePagination
              filters={filters}
              pageCount={result.pageCount}
            />
          </>
        )}
      </div>
    </>
  );
}

export default function MarketplacePage({
  searchParams,
}: PageProps<"/marketplace">) {
  return (
    <Suspense fallback={<LoadingState label="Loading marketplace" />}>
      <MarketplaceContent searchParams={searchParams} />
    </Suspense>
  );
}
