import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { AdminListFilters } from "@/features/admin/types";

export function AdminFilters({
  action,
  filters,
  searchLabel,
  statuses,
}: {
  action: string;
  filters: AdminListFilters;
  searchLabel?: string;
  statuses?: Array<{ value: string; label: string }>;
}) {
  return (
    <form action={action} className="mb-6 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
      {searchLabel ? (
        <Input
          name="q"
          defaultValue={filters.q}
          placeholder={searchLabel}
          aria-label={searchLabel}
        />
      ) : (
        <span />
      )}
      {statuses ? (
        <Select name="status" defaultValue={filters.status} aria-label="Status">
          <option value="">All statuses</option>
          {statuses.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </Select>
      ) : null}
      <Button type="submit">Filter</Button>
    </form>
  );
}
