"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { recheckLinkAction } from "@/features/links/actions";
import { Button } from "@/components/ui/button";

export function LinkRecheckButton({ linkId }: { linkId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <div className="space-y-2">
      <Button
        type="button"
        size="sm"
        variant="secondary"
        disabled={pending}
        onClick={async () => {
          setPending(true);
          setError(null);
          const result = await recheckLinkAction(linkId);
          if (result.error) setError(result.error);
          setPending(false);
          router.refresh();
        }}
      >
        Recheck
      </Button>
      {error ? (
        <p className="text-sm text-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
