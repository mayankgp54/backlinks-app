"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { resolveDisputeAction } from "@/features/admin/actions";
import { Button } from "@/components/ui/button";

export function DisputeActions({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  async function resolve(decision: "completed" | "cancelled" | "restore") {
    if (
      decision === "cancelled" &&
      !window.confirm("Cancel this disputed request?")
    ) {
      return;
    }
    setPending(decision);
    setError(null);
    const result = await resolveDisputeAction({ requestId, decision });
    if (result.error) setError(result.error);
    setPending(null);
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          disabled={pending !== null}
          onClick={() => resolve("completed")}
        >
          Mark completed
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={pending !== null}
          onClick={() => resolve("restore")}
        >
          Restore request
        </Button>
        <Button
          type="button"
          variant="danger"
          disabled={pending !== null}
          onClick={() => resolve("cancelled")}
        >
          Cancel request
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
