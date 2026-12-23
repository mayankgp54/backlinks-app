"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { reviewArticleAdminAction } from "@/features/admin/actions";
import { Button } from "@/components/ui/button";

export function ArticleReviewActions({ articleId }: { articleId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function review(decision: "approved" | "draft") {
    if (
      decision === "draft" &&
      !window.confirm("Return this article to draft?")
    ) {
      return;
    }
    setPending(true);
    setError(null);
    const result = await reviewArticleAdminAction({ articleId, decision });
    if (result.error) setError(result.error);
    setPending(false);
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={pending} onClick={() => review("approved")}>
          Approve
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={pending}
          onClick={() => review("draft")}
        >
          Return to draft
        </Button>
      </div>
      {error ? (
        <p className="text-sm text-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
