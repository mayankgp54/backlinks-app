"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { verifyWebsiteAction } from "@/features/websites/actions";
import { dnsTxtSnippet, metaTagSnippet } from "@/lib/websites/verify-copy";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function VerifyPanel({
  websiteId,
  token,
  verified,
  status,
}: {
  websiteId: string;
  token: string;
  verified: boolean;
  status: "unverified" | "pending" | "approved" | "rejected";
}) {
  const [method, setMethod] = useState<"meta" | "dns">("meta");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const router = useRouter();

  if (verified) {
    return (
      <Card>
        <h2 className="text-lg font-semibold">Ownership verified</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {status === "approved"
            ? "This website is approved and can appear in the marketplace."
            : status === "rejected"
              ? "This website was rejected. Update the listing if you plan to submit it again."
              : "This website is waiting for editor review before it can appear in the marketplace."}
        </p>
      </Card>
    );
  }

  return (
    <Card className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Verify ownership</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Prove you control this domain with a homepage meta tag or a DNS TXT
          record, then run the check.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant={method === "meta" ? "primary" : "secondary"}
          onClick={() => setMethod("meta")}
        >
          Meta tag
        </Button>
        <Button
          type="button"
          variant={method === "dns" ? "primary" : "secondary"}
          onClick={() => setMethod("dns")}
        >
          DNS TXT
        </Button>
      </div>
      {method === "meta" ? (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            Add this tag to the homepage <code>&lt;head&gt;</code>:
          </p>
          <pre className="overflow-x-auto rounded-lg bg-muted p-3 text-xs">
            {metaTagSnippet(token)}
          </pre>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            Add this TXT record on the domain:
          </p>
          <pre className="overflow-x-auto rounded-lg bg-muted p-3 text-xs">
            {dnsTxtSnippet(token)}
          </pre>
        </div>
      )}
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
      <Button
        type="button"
        disabled={pending}
        onClick={async () => {
          setPending(true);
          setError(null);
          setSuccess(null);
          const result = await verifyWebsiteAction({ websiteId, method });
          if (result.error) setError(result.error);
          if (result.success) {
            setSuccess(result.success);
            router.refresh();
          }
          setPending(false);
        }}
      >
        Check now
      </Button>
    </Card>
  );
}
