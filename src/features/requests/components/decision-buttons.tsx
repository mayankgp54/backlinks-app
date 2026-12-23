"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { decideRequestAction } from "@/features/requests/actions";
import type { RequestStatus } from "@/features/requests/types";
import { Button } from "@/components/ui/button";

export function RequestDecisionButtons({
  requestId,
  status,
  isRequester,
  isRecipient,
}: {
  requestId: string;
  status: RequestStatus;
  isRequester: boolean;
  isRecipient: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  async function decide(decision: "accepted" | "rejected" | "cancelled") {
    setPending(decision);
    setError(null);
    const result = await decideRequestAction({ requestId, decision });
    if (result.error) {
      setError(result.error);
      setPending(null);
      return;
    }
    router.refresh();
    setPending(null);
  }

  const showRecipientActions = isRecipient && status === "pending";
  const showCancel =
    isRequester && (status === "pending" || status === "accepted");

  if (!showRecipientActions && !showCancel) {
    return null;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {showRecipientActions ? (
          <>
            <Button
              type="button"
              disabled={pending !== null}
              onClick={() => decide("accepted")}
            >
              Accept
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={pending !== null}
              onClick={() => decide("rejected")}
            >
              Reject
            </Button>
          </>
        ) : null}
        {showCancel ? (
          <Button
            type="button"
            variant="secondary"
            disabled={pending !== null}
            onClick={() => decide("cancelled")}
          >
            Cancel request
          </Button>
        ) : null}
      </div>
      {error ? (
        <p className="text-sm text-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
