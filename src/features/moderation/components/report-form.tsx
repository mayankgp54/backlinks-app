"use client";

import { useState } from "react";

import { createReportAction } from "@/features/moderation/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export function ReportForm({
  reportedUserId,
  reportedWebsiteId,
}: {
  reportedUserId?: string;
  reportedWebsiteId?: string;
}) {
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        setError(null);
        setSuccess(null);
        const result = await createReportAction({
          reportedUserId: reportedUserId ?? "",
          reportedWebsiteId: reportedWebsiteId ?? "",
          reason,
          description,
        });
        if (result.error) setError(result.error);
        if (result.success) {
          setSuccess(result.success);
          setReason("");
          setDescription("");
        }
        setPending(false);
      }}
    >
      <Field id="reportReason" label="Reason">
        <Input
          id="reportReason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </Field>
      <Field id="reportDescription" label="Details">
        <Textarea
          id="reportDescription"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </Field>
      <Button type="submit" variant="secondary" disabled={pending}>
        Submit report
      </Button>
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
    </form>
  );
}
