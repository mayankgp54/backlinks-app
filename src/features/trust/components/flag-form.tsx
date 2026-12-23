"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { createTrustFlagAction } from "@/features/trust/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export function FlagForm({
  userId,
  websiteId,
}: {
  userId?: string;
  websiteId?: string;
}) {
  const router = useRouter();
  const [kind, setKind] = useState<"spam" | "link_farm" | "quality" | "other">("quality");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  return (
    <form
      className="space-y-3"
      onSubmit={async (event) => {
        event.preventDefault();
        const result = await createTrustFlagAction({
          userId,
          websiteId,
          kind,
          reason,
        });
        if (result.error) setError(result.error);
        else {
          setSuccess(result.success ?? "Flag created.");
          setReason("");
          router.refresh();
        }
      }}
    >
      <Field id="flag-kind" label="Flag type">
        <Select
          id="flag-kind"
          value={kind}
          onChange={(event) =>
            setKind(event.target.value as "spam" | "link_farm" | "quality" | "other")
          }
        >
          <option value="spam">Spam</option>
          <option value="link_farm">Link farm</option>
          <option value="quality">Quality</option>
          <option value="other">Other</option>
        </Select>
      </Field>
      <Field id="flag-reason" label="Reason">
        <Textarea
          id="flag-reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </Field>
      {error ? <p className="text-sm text-error">{error}</p> : null}
      {success ? <p className="text-sm text-success">{success}</p> : null}
      <Button type="submit">Send to quality queue</Button>
    </form>
  );
}
