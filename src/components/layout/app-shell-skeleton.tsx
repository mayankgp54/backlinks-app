import { Skeleton } from "@/components/ui/skeleton";

export function AppShellSkeleton({
  label = "Loading workspace",
}: {
  label?: string;
}) {
  return (
    <div className="min-h-full bg-background" role="status" aria-live="polite" aria-label={label}>
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-border bg-sidebar md:flex md:flex-col">
        <div className="flex h-16 items-center border-b border-border px-4">
          <Skeleton className="h-8 w-36" />
        </div>
        <div className="flex flex-1 flex-col gap-3 p-4">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="mt-3 h-3 w-16" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="mt-3 h-3 w-20" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
      </aside>
      <div className="md:pl-64">
        <header className="flex h-16 items-center justify-end gap-2 border-b border-border bg-card px-4 md:px-6">
          <Skeleton className="h-10 w-28" />
          <Skeleton className="h-10 w-10" />
          <Skeleton className="hidden h-10 w-32 md:block" />
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
          <div className="space-y-4">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-full max-w-xl" />
            <Skeleton className="h-11 w-full" />
            <div className="overflow-hidden rounded-2xl border border-border bg-card">
              <Skeleton className="h-12 w-full rounded-none" />
              <Skeleton className="h-14 w-full rounded-none" />
              <Skeleton className="h-14 w-full rounded-none" />
              <Skeleton className="h-14 w-full rounded-none" />
            </div>
          </div>
        </main>
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}
