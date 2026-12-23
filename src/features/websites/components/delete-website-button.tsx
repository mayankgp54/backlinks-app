"use client";

import { Trash2 } from "lucide-react";

import { deleteWebsiteAction } from "@/features/websites/actions";
import { Button } from "@/components/ui/button";

export function DeleteWebsiteButton({
  websiteId,
  websiteName,
  compact = false,
}: {
  websiteId: string;
  websiteName?: string;
  compact?: boolean;
}) {
  return (
    <form
      action={deleteWebsiteAction.bind(null, websiteId)}
      onSubmit={(event) => {
        if (!window.confirm("Delete this website? This cannot be undone.")) {
          event.preventDefault();
        }
      }}
    >
      {compact ? (
        <button
          type="submit"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-error hover:bg-error/10"
          aria-label={websiteName ? `Remove ${websiteName}` : "Remove website"}
          title="Remove"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : (
        <Button type="submit" variant="danger">
          Delete website
        </Button>
      )}
    </form>
  );
}
