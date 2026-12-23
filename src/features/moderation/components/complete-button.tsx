"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { completeRequestAction } from "@/features/moderation/actions";
import { Button } from "@/components/ui/button";

export function CompleteRequestButton({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <div className="space-y-2">
      <Button
        type="button"
        disabled={pending}
        onClick={async () => {
          setPending(true);
          setError(null);
          const result = await completeRequestAction({ requestId });
          if (result.error) setError(result.error);
          setPending(false);
          router.refresh();
        }}
      >
        Complete exchange
      </Button>
      {error ? (
        <p className="text-sm text-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
