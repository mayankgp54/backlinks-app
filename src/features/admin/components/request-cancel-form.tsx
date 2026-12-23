"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { cancelRequestAdminAction } from "@/features/admin/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

export function RequestCancelForm({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="space-y-3"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!window.confirm("Cancel this request?")) return;
        setPending(true);
        setError(null);
        const result = await cancelRequestAdminAction({ requestId, reason });
        if (result.error) setError(result.error);
        setPending(false);
        router.refresh();
      }}
    >
      <Field id="cancelReason" label="Cancel reason">
        <Textarea
          id="cancelReason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </Field>
      <Button type="submit" variant="danger" disabled={pending}>
        Cancel request
      </Button>
      {error ? (
        <p className="text-sm text-error" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
