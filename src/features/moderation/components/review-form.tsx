"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { createReviewAction } from "@/features/moderation/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export function ReviewForm({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="space-y-3"
      onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        setError(null);
        setSuccess(null);
        const result = await createReviewAction({
          requestId,
          rating,
          comment,
        });
        if (result.error) setError(result.error);
        if (result.success) setSuccess(result.success);
        setPending(false);
        router.refresh();
      }}
    >
      <Field id="reviewRating" label="Rating">
        <Select
          id="reviewRating"
          value={rating}
          onChange={(event) => setRating(event.target.value)}
        >
          <option value="5">5</option>
          <option value="4">4</option>
          <option value="3">3</option>
          <option value="2">2</option>
          <option value="1">1</option>
        </Select>
      </Field>
      <Field id="reviewComment" label="Comment">
        <Textarea
          id="reviewComment"
          value={comment}
          onChange={(event) => setComment(event.target.value)}
        />
      </Field>
      <Button type="submit" disabled={pending}>
        Save review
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
