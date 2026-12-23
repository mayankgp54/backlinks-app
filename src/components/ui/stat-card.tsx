import Link from "next/link";

import { Card } from "@/components/ui/card";

export function StatCard({
  label,
  value,
  hint,
  href,
}: {
  label: string;
  value: string | number;
  hint?: string;
  href?: string;
}) {
  const content = (
    <Card className="h-full transition-colors hover:border-primary/40">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </Card>
  );

  if (!href) return content;
  return <Link href={href}>{content}</Link>;
}
