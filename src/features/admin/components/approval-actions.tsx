"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { reviewWebsiteAction } from "@/features/admin/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

export function ApprovalActions({
  websiteId,
  status = "pending",
}: {
  websiteId: string;
  status?: "pending" | "approved";
}) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function review(decision: "approved" | "rejected") {
    if (
      decision === "rejected" &&
      !window.confirm("Reject this website? The owner will see the reason.")
    ) {
      return;
    }
    setPending(true);
    setError(null);
    const result = await reviewWebsiteAction({
      websiteId,
      decision,
      rejectionReason: reason,
    });
    if (result.error) setError(result.error);
    setPending(false);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <Field
        id="rejectionReason"
        label="Rejection reason"
        hint="Required only when rejecting a listing."
      >
        <Textarea
          id="rejectionReason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </Field>
      <div className="flex flex-wrap gap-2">
        {status === "pending" ? (
          <Button type="button" disabled={pending} onClick={() => review("approved")}>
            Approve
          </Button>
        ) : null}
        <Button
          type="button"
          variant="danger"
          disabled={pending}
          onClick={() => review("rejected")}
        >
          Reject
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
