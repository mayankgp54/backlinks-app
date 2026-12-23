import Link from "next/link";

import { countries, languages } from "@/config/locales";
import type { Category } from "@/features/websites/types";
import type { MarketplaceFilters } from "@/features/marketplace/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

export function MarketplaceFilterForm({
  categories,
  filters,
}: {
  categories: Category[];
  filters: MarketplaceFilters;
}) {
  return (
    <form
      method="get"
      action="/marketplace"
      className="space-y-4 rounded-2xl border border-border bg-card p-4"
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="space-y-2 xl:col-span-2">
          <Label htmlFor="q">Search</Label>
          <Input
            id="q"
            name="q"
            defaultValue={filters.q}
            placeholder="Name, domain, niche, or description"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="category">Category</Label>
          <Select id="category" name="category" defaultValue={filters.category}>
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="sort">Sort</Label>
          <Select id="sort" name="sort" defaultValue={filters.sort}>
            <option value="newest">Newest</option>
            <option value="traffic">Monthly traffic</option>
            <option value="rating">Domain rating</option>
            <option value="name">Name</option>
          </Select>
        </div>
      </div>
      <details className="rounded-xl border border-border bg-background p-4" open={Boolean(filters.language || filters.country || filters.minTraffic || filters.minRating || filters.placement || filters.preferredRel || filters.hideOwn)}>
        <summary className="cursor-pointer text-sm font-medium">
          Advanced filters
        </summary>
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="space-y-2">
            <Label htmlFor="language">Language</Label>
            <Select id="language" name="language" defaultValue={filters.language}>
              <option value="">All languages</option>
              {languages.map((language) => (
                <option key={language.code} value={language.code}>
                  {language.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="country">Country</Label>
            <Select id="country" name="country" defaultValue={filters.country}>
              <option value="">All countries</option>
              {countries.map((country) => (
                <option key={country.code} value={country.code}>
                  {country.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="minTraffic">Min. monthly traffic</Label>
            <Input
              id="minTraffic"
              name="minTraffic"
              inputMode="numeric"
              defaultValue={filters.minTraffic}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="minRating">Min. domain rating</Label>
            <Input
              id="minRating"
              name="minRating"
              inputMode="numeric"
              defaultValue={filters.minRating}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="placement">Placement type</Label>
            <Select id="placement" name="placement" defaultValue={filters.placement}>
              <option value="">Any placement</option>
              <option value="guest_post">Guest post</option>
              <option value="link_insert">Link insert</option>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="preferredRel">Preferred rel</Label>
            <Select
              id="preferredRel"
              name="preferredRel"
              defaultValue={filters.preferredRel}
            >
              <option value="">Any rel</option>
              <option value="sponsored">sponsored</option>
              <option value="nofollow">nofollow</option>
            </Select>
          </div>
          <label className="flex items-center gap-2 self-end text-sm">
            <input
              type="checkbox"
              name="hideOwn"
              value="1"
              defaultChecked={filters.hideOwn}
              className="h-4 w-4 rounded border-border"
            />
            Hide my websites
          </label>
        </div>
      </details>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit">Apply filters</Button>
        <Link
          href="/marketplace"
          className="inline-flex h-11 items-center rounded-lg border border-border px-4 text-sm font-medium"
        >
          Clear
        </Link>
      </div>
    </form>
  );
}
