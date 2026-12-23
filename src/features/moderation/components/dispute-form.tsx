"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { openDisputeAction } from "@/features/moderation/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

export function DisputeForm({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="space-y-3"
      onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        setError(null);
        const result = await openDisputeAction({ requestId, reason });
        if (result.error) setError(result.error);
        setPending(false);
        router.refresh();
      }}
    >
      <Field
        id="disputeReason"
        label="Open a dispute"
        hint="Explain what went wrong. An editor will review it."
      >
        <Textarea
          id="disputeReason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </Field>
      <Button type="submit" variant="danger" disabled={pending}>
        Open dispute
      </Button>
      {error ? (
        <p className="text-sm text-error" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
