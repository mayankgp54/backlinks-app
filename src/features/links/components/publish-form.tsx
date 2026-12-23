"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { publishLinkAction, recheckLinkAction } from "@/features/links/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function PublishLinkForm({
  requestId,
  defaultUrl,
  linkId,
  side = "outbound",
  label = "Published page URL",
}: {
  requestId: string;
  defaultUrl: string;
  linkId?: string;
  side?: "outbound" | "return";
  label?: string;
}) {
  const router = useRouter();
  const [pageUrl, setPageUrl] = useState(defaultUrl);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <div className="space-y-4">
      <form
        className="space-y-4"
        onSubmit={async (event) => {
          event.preventDefault();
          setPending(true);
          setError(null);
          setSuccess(null);
          const result = await publishLinkAction({ requestId, pageUrl, side });
          if (result.error) setError(result.error);
          if (result.success) setSuccess(result.success);
          setPending(false);
          router.refresh();
        }}
      >
        <Field
          id={`publishedPageUrl-${side}`}
          label={label}
          hint="The page where the agreed link is now live."
        >
          <Input
            id={`publishedPageUrl-${side}`}
            value={pageUrl}
            onChange={(event) => setPageUrl(event.target.value)}
            placeholder="https://example.com/page"
          />
        </Field>
        <Button type="submit" disabled={pending}>
          Check published link
        </Button>
      </form>
      {linkId ? (
        <Button
          type="button"
          variant="secondary"
          disabled={pending}
          onClick={async () => {
            setPending(true);
            setError(null);
            setSuccess(null);
            const result = await recheckLinkAction(linkId);
            if (result.error) setError(result.error);
            if (result.success) setSuccess(result.success);
            setPending(false);
            router.refresh();
          }}
        >
          Recheck link
        </Button>
      ) : null}
      {error ? (
        <p className="text-sm text-error" role="alert">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="text-sm text-success" role="status">
          {success}
        </p>
      ) : null}
    </div>
  );
}
