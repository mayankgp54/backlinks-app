"use client";

import Link from "next/link";
import { CheckCircle2, Circle } from "lucide-react";

import { saveOnboardingAction } from "@/features/preferences/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function OnboardingChecklist({
  items,
  dismissed,
}: {
  items: Array<{ id: string; label: string; done: boolean; href: string }>;
  dismissed: boolean;
}) {
  if (dismissed || items.every((item) => item.done)) return null;

  return (
    <Card className="mb-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold">Getting started</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Finish these steps to list a site and send the first request.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => {
            void saveOnboardingAction({ dismissed: true });
          }}
        >
          Dismiss
        </Button>
      </div>
      <ul className="mt-4 space-y-2">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              href={item.href}
              className="flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-sm hover:bg-muted"
            >
              {item.done ? (
                <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
              ) : (
                <Circle className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              )}
              <span className={item.done ? "text-muted-foreground line-through" : ""}>
                {item.label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
