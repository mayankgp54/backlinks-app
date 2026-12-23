"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { reviewTrustFlagAction } from "@/features/trust/actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function FlagReviewActions({ id }: { id: string }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function review(status: "under_review" | "cleared" | "upheld") {
    const result = await reviewTrustFlagAction({ id, status, reviewNote: note });
    if (result.error) setError(result.error);
    else router.refresh();
  }

  return (
    <div className="space-y-2">
      <Textarea
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder="Review note"
      />
      {error ? <p className="text-sm text-error">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={() => review("under_review")}>
          Under review
        </Button>
        <Button size="sm" onClick={() => review("cleared")}>
          Clear flag
        </Button>
        <Button size="sm" variant="danger" onClick={() => review("upheld")}>
          Uphold flag
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Upholding a flag does not suspend or ban the account. Use Users for that.
      </p>
    </div>
  );
}
