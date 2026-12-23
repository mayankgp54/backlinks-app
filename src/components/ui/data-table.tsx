"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Columns3 } from "lucide-react";

import { saveTableColumnsAction } from "@/features/preferences/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/cn";

export type DataTableColumn<T> = {
  id: string;
  header: string;
  sortable?: boolean;
  className?: string;
  value: (row: T) => string | number | null | undefined;
  cell: (row: T) => React.ReactNode;
};

export function DataTable<T extends { id: string }>({
  tableId,
  rows,
  columns,
  initialVisible,
  searchPlaceholder = "Filter rows",
}: {
  tableId: string;
  rows: T[];
  columns: DataTableColumn<T>[];
  initialVisible?: string[];
  searchPlaceholder?: string;
}) {
  const defaultVisible =
    initialVisible && initialVisible.length > 0
      ? initialVisible
      : columns.map((column) => column.id);
  const [visible, setVisible] = useState(defaultVisible);
  const [query, setQuery] = useState("");
  const [sortId, setSortId] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [chooserOpen, setChooserOpen] = useState(false);

  const visibleColumns = columns.filter(
    (column) => column.id === "actions" || visible.includes(column.id),
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const next = needle
      ? rows.filter((row) =>
          columns.some((column) =>
            String(column.value(row) ?? "")
              .toLowerCase()
              .includes(needle),
          ),
        )
      : rows;

    if (!sortId) return next;
    const column = columns.find((item) => item.id === sortId);
    if (!column) return next;

    return [...next].sort((a, b) => {
      const left = column.value(a);
      const right = column.value(b);
      if (left == null && right == null) return 0;
      if (left == null) return 1;
      if (right == null) return -1;
      if (typeof left === "number" && typeof right === "number") {
        return sortDir === "asc" ? left - right : right - left;
      }
      return sortDir === "asc"
        ? String(left).localeCompare(String(right))
        : String(right).localeCompare(String(left));
    });
  }, [columns, query, rows, sortDir, sortId]);

  function toggleColumn(id: string) {
    setVisible((current) => {
      const next = current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id];
      const safe = next.length > 0 ? next : current;
      void saveTableColumnsAction(tableId, safe);
      return safe;
    });
  }

  function toggleSort(column: DataTableColumn<T>) {
    if (!column.sortable) return;
    if (sortId === column.id) {
      setSortDir((current) => (current === "asc" ? "desc" : "asc"));
      return;
    }
    setSortId(column.id);
    setSortDir("asc");
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
        />
        <div className="relative">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setChooserOpen((open) => !open)}
            aria-expanded={chooserOpen}
          >
            <Columns3 className="h-4 w-4" aria-hidden="true" />
            Columns
          </Button>
          {chooserOpen ? (
            <div className="absolute right-0 z-20 mt-2 w-52 rounded-xl border border-border bg-card p-3 shadow-lg">
              {columns
                .filter((column) => column.id !== "actions")
                .map((column) => (
                <label
                  key={column.id}
                  className="flex items-center gap-2 py-1 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={visible.includes(column.id)}
                    onChange={() => toggleColumn(column.id)}
                  />
                  {column.header}
                </label>
              ))}
            </div>
          ) : null}
        </div>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-border bg-background">
            <tr>
              {visibleColumns.map((column) => (
                <th key={column.id} className={cn("px-4 py-3 font-medium", column.className)}>
                  {column.sortable ? (
                    <button
                      type="button"
                      className="inline-flex items-center gap-1"
                      onClick={() => toggleSort(column)}
                    >
                      {column.header}
                      {sortId === column.id ? (
                        sortDir === "asc" ? (
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        )
                      ) : null}
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td
                  className="px-4 py-6 text-muted-foreground"
                  colSpan={Math.max(visibleColumns.length, 1)}
                >
                  No matching rows.
                </td>
              </tr>
            ) : (
              filtered.map((row) => (
                <tr key={row.id} className="border-t border-border">
                  {visibleColumns.map((column) => (
                    <td key={column.id} className={cn("px-4 py-3 align-top", column.className)}>
                      {column.cell(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
